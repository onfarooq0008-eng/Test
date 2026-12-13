'use strict';

/**
 * Connects the OmniDL engine (./omnidl) to the TokGrab pages: turns an OmniDL
 * analysis into the JSON the front end already reads, and serves the files.
 * Needs yt-dlp, gallery-dl, ffmpeg and the npm packages ipaddr.js + archiver.
 */

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');

const DISABLED = process.env.DOWNLOAD_ENGINE === 'legacy';
const CACHE_BYTES = (Number(process.env.OMNI_CACHE_MB) || 600) * 1024 * 1024;

const TYPES = {
  mp4: 'video/mp4',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

let enginePromise = null;
function engine() {
  enginePromise ||= (async () => {
    const load = (name) => import(`./omnidl/src/${name}.js`);
    const [config, security, extractors, normalize, store, download, slots] =
      await Promise.all(
        ['config', 'security', 'extractors/index', 'normalize', 'store', 'download', 'slots'].map(load)
      );
    return {
      ...config,
      ...security,
      ...extractors,
      ...normalize,
      ...store,
      ...download,
      slot: slots.createSlots(config.config.jobs),
    };
  })();
  return enginePromise;
}

// yt-dlp can list TikTok's watermarked "download" file and HEVC streams that
// many browsers cannot play. Drop them when a better choice exists.
function preferClean(entry) {
  let formats = entry.formats || [];
  const narrow = (keep) => {
    const next = formats.filter(keep);
    if (next.some((f) => f.vcodec !== 'none')) formats = next;
  };
  narrow((f) => f.format_id !== 'download' && !/watermark(?!.*no)/i.test(f.format_note || ''));
  if (formats.some((f) => /^(h264|avc)/i.test(f.vcodec || ''))) {
    narrow((f) => !/^(h265|hevc|hev1|hvc1|bytevc)/i.test(f.vcodec || ''));
  }
  return entry.formats ? { ...entry, formats } : entry;
}

function safeName(value) {
  return String(value || '').replace(/[^\p{L}\p{N}_.-]+/gu, '-').replace(/^[-.]+|-+$/g, '').slice(0, 60);
}

function toTokgrab(media, raw, source) {
  // Instagram and X pages can play videos inside a gallery; the others show stills.
  const playsInGallery = source === 'instagram' || source === 'x';
  const link = (item, format, download) =>
    `/api/omni/file?m=${media.id}&i=${item.id}&f=${format.id}${download ? '&dl=1' : ''}`;
  const thumb = (item) => (item.thumbnail ? `/api/omni/thumb?m=${media.id}&i=${item.id}` : null);
  const pick = (item, kind, extension) =>
    item.formats.find((f) => f.kind === kind && (!extension || f.extension === extension));

  const single = media.items.length === 1 ? media.items[0] : null;
  let video = null;
  let audio = null;
  if (single && single.type === 'video') {
    const videos = single.formats.filter((f) => f.kind === 'video');
    if (videos.length) {
      // Formats are sorted best first: preview the smallest, download the best.
      video = {
        url: link(single, videos[videos.length - 1]),
        download: link(single, videos[0], true),
      };
    }
    const sound = pick(single, 'audio', 'mp3');
    if (sound) audio = { url: link(single, sound), download: link(single, sound, true), title: '' };
  }

  const images = video
    ? []
    : media.items.map((item) => {
        const format = item.type === 'image' ? pick(item, 'image', 'jpg') : pick(item, 'video');
        if (!format) return null;
        const isVideo = item.type === 'video';
        return {
          kind: item.type,
          url: isVideo && !playsInGallery ? thumb(item) : link(item, format),
          poster: isVideo ? thumb(item) : null,
          download: link(item, format, true),
          ...(isVideo ? {} : { source: format.sources[0] }),
        };
      }).filter(Boolean);

  if (!video && !images.length) return null;

  const first = raw.entries?.[0] || raw;
  const count = (key) => Number(raw[key] ?? first[key]) || 0;
  const username = media.username || safeName(media.creator) || source;

  return {
    ok: true,
    source,
    engine: 'omnidl',
    id: media.id,
    type: video ? 'video' : 'photos',
    title: media.title === 'Untitled post' ? '' : String(media.title || ''),
    createdAt: count('timestamp') || null,
    duration: Math.round(Number(media.items[0].duration) || 0) || null,
    author: {
      username,
      nickname: media.creator || username,
      avatar: null,
      verified: false,
    },
    stats: {
      plays: count('view_count'),
      likes: count('like_count'),
      comments: count('comment_count'),
      shares: count('repost_count'),
    },
    cover: thumb(media.items[0]),
    video,
    audio,
    images,
  };
}

/** Analyze a post link with OmniDL. Throws when OmniDL cannot handle it. */
async function resolve(inputUrl, source) {
  if (DISABLED) throw new Error('OmniDL is turned off (DOWNLOAD_ENGINE=legacy).');
  const omni = await engine();
  const signal = AbortSignal.timeout(omni.config.timeout);
  const platform = omni.validatePostURL(inputUrl);
  let target = omni.parseURL(inputUrl);

  if (
    ['pin.it', 'fb.watch'].includes(target.hostname) ||
    (platform === 'Facebook' && target.pathname.startsWith('/share/'))
  ) {
    const response = await omni.safeGet(target.href, signal);
    response.destroy();
    if (omni.validatePostURL(response.finalUrl) !== platform) {
      throw new omni.AppError('The short link redirects to an unsupported post.');
    }
    target = omni.parseURL(response.finalUrl);
  }
  await omni.resolvePublic(target.hostname);

  const release = await omni.slot(signal);
  let proxy;
  try {
    proxy = await omni.createEgressProxy();
    const found = await omni.extractors[platform](target.href, proxy.url, signal);
    const raw = found.entries
      ? { ...found, entries: found.entries.map((e) => e && preferClean(e)) }
      : preferClean(found);
    const media = omni.save(omni.normalize(raw, platform, target.href));
    const data = toTokgrab(media, raw, source);
    if (!data) throw new omni.AppError('No downloadable media found.', 422);
    return data;
  } finally {
    proxy?.close();
    release();
  }
}

/* Prepared files are kept briefly so preview, seeking and download reuse them. */
const cache = new Map();

function drop(key) {
  const entry = cache.get(key);
  if (!entry) return;
  cache.delete(key);
  clearTimeout(entry.timer);
  fsp.rm(entry.dir, { recursive: true, force: true }).catch(() => {});
}

process.on('exit', () => {
  for (const { dir } of cache.values()) fs.rmSync(dir, { recursive: true, force: true });
});

function trim(keep) {
  let total = 0;
  for (const entry of cache.values()) total += entry.size;
  for (const [key, entry] of cache) {
    if (total <= CACHE_BYTES) break;
    if (key === keep || !entry.size) continue;
    total -= entry.size;
    drop(key);
  }
}

async function prepared(omni, key, format) {
  let entry = cache.get(key);
  if (!entry) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omnidl-'));
    entry = { dir, size: 0 };
    cache.set(key, entry);
    entry.promise = (async () => {
      const signal = AbortSignal.timeout(omni.config.timeout);
      const release = await omni.slot(signal);
      try {
        const file = await omni.prepare(format, dir, 0, signal, {
          bytes: 0,
          max: omni.config.maxBytes,
        });
        for (const name of await fsp.readdir(dir)) {
          if (name.includes('-source-')) await fsp.rm(path.join(dir, name));
        }
        entry.size = (await fsp.stat(file)).size;
        entry.timer = setTimeout(() => drop(key), omni.config.ttl);
        entry.timer.unref();
        trim(key);
        return file;
      } finally {
        release();
      }
    })();
    entry.promise.catch(() => drop(key));
  }
  return entry.promise;
}

function lookup(omni, params) {
  const media = omni.get(params.get('m'));
  const item = media.items.find((i) => i.id === params.get('i'));
  if (!item) throw new omni.AppError('Media not found.', 404);
  return { media, item };
}

async function sendFile(req, res, params) {
  const omni = await engine();
  const { media, item } = lookup(omni, params);
  const format = item.formats.find((f) => f.id === params.get('f'));
  if (!format) throw new omni.AppError('Media not found.', 404);

  const file = await prepared(omni, `${media.id}:${item.id}:${format.id}`, format);
  const { size } = await fsp.stat(file);

  res.setHeader('Content-Type', TYPES[format.extension]);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (params.get('dl') === '1') {
    const who = safeName(media.username || media.creator) || 'media';
    const name = `${who}-${media.items.indexOf(item) + 1}.${format.extension}`;
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${name.replace(/[^\w.-]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name)}`
    );
  }

  let start = 0;
  let end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(Number(range[2]), end);
    } else {
      start = Math.max(size - Number(range[2]), 0);
    }
    if (start > end || start >= size) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
  } else {
    res.statusCode = 200;
  }
  res.setHeader('Content-Length', String(end - start + 1));
  if (req.method === 'HEAD' || size === 0) return res.end();
  await pipeline(fs.createReadStream(file, { start, end }), res);
}

async function sendThumb(req, res, params) {
  const omni = await engine();
  const { item } = lookup(omni, params);
  if (!item.thumbnail) throw new omni.AppError('Preview unavailable.', 404);
  const signal = AbortSignal.timeout(30_000);
  const upstream = await omni.safeGet(item.thumbnail, signal);
  const type = String(upstream.headers['content-type'] || '').split(';')[0];
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(type)) {
    upstream.destroy();
    throw new omni.AppError('Preview unavailable.', 415);
  }
  res.writeHead(200, {
    'Content-Type': type,
    'Cache-Control': 'private, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') {
    upstream.destroy();
    return res.end();
  }
  await pipeline(upstream, omni.limiter({ bytes: 0, max: 8 * 1024 * 1024 }), res, { signal });
}

module.exports = { resolve, sendFile, sendThumb, toTokgrab, preferClean };
