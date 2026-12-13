'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { toTokgrab, preferClean } = require('../omnidl-bridge.js');

const load = () => import('../omnidl/src/normalize.js');
const mp4 = (extra) => ({ ext: 'mp4', url: 'https://cdn.example/v.mp4', acodec: 'aac', ...extra });

test('a single video maps to preview, download and audio links', async () => {
  const { normalize } = await load();
  const raw = {
    title: 'Clip',
    uploader: 'sam',
    like_count: 5,
    formats: [mp4({ height: 360, vcodec: 'h264' }), mp4({ height: 1080, vcodec: 'h264' })],
  };
  const media = normalize(raw, 'TikTok', 'https://www.tiktok.com/@sam/video/1');
  const data = toTokgrab(media, raw, 'tiktok');
  const [best] = media.items[0].formats;
  assert.equal(data.type, 'video');
  assert.equal(data.stats.likes, 5);
  assert.ok(data.video.download.includes(`f=${best.id}&dl=1`));
  assert.ok(!data.video.url.includes(best.id), 'preview uses the smallest format');
  assert.ok(data.audio.download);
});

test('a mixed carousel keeps every item', async () => {
  const { normalize } = await load();
  const raw = {
    entries: [
      { ext: 'jpg', url: 'https://cdn.example/a.jpg' },
      mp4({ formats: [mp4({ vcodec: 'h264' })], thumbnail: 'https://cdn.example/t.jpg' }),
    ],
  };
  const media = normalize(raw, 'Instagram', 'https://www.instagram.com/p/a/');
  const data = toTokgrab(media, raw, 'instagram');
  assert.deepEqual(data.images.map((i) => i.kind), ['image', 'video']);
  assert.equal(data.video, null);
});

test('watermarked and HEVC formats are dropped when a clean H.264 exists', () => {
  const clean = mp4({ format_id: 'h264', vcodec: 'h264' });
  const entry = preferClean({
    formats: [
      mp4({ format_id: 'download', vcodec: 'h264' }),
      mp4({ format_id: 'hevc', vcodec: 'h265' }),
      clean,
    ],
  });
  assert.deepEqual(entry.formats, [clean]);
});
