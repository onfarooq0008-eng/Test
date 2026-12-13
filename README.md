# TokGrab

A small, self-hosted media downloader built with plain Node.js and vanilla
HTML/CSS/JS — no frameworks, no npm dependencies, no build step.

- **TikTok** (`/`) — watermark-free MP4s, audio, photo/slideshow posts.
- **Pinterest** (`/pinterest`) — pin videos, original images, story pins, and
  carousel ZIP downloads.
- **Facebook** (`/facebook`) — public videos and reels without a login. Public
  photo posts work when Facebook exposes an Open Graph image; many photo
  permalinks now require a login and cannot be fetched.
- **Threads** (`/threads`) — public videos, photos and carousel posts without a
  login, using the media embedded in the public post page.
- **Instagram** (`/instagram`) — public reels, videos, photos and carousels
  without cookies or a login, using Instagram's public embed data.
- **VK** (`/vk`) — public VK and VK Video links as MP4, using the public video
  player parameters.
- **Vimeo** (`/vimeo`) — public and unlisted Vimeo videos as progressive MP4s,
  up to the largest rendition the upload exposes.
- **Dailymotion** (`/dailymotion`) — public Dailymotion and dai.ly videos,
  assembled server-side from the HLS stream into one MP4 with audio.

![TokGrab](public/favicon.svg)

## Features

- Clean TikTok playback stream (`playAddr` / `bitrateInfo`), highest resolution
- Audio-only TikTok download
- Pinterest image, video, story, and carousel support
- Facebook watch/video/reel/fb.watch links via the public plugin player
- HD-first Facebook video with automatic SD fallback
- Threads video, photo and carousel posts via the embedded post JSON
- Instagram reels, videos, photos and carousels via the public embed payload
- VK and VK Video MP4s from the public player parameters, highest quality first
- Vimeo public and unlisted videos via the public API, with progressive MP4s
- Dailymotion HLS assembly into a single MP4, with audio, streamed on the fly
- No login, account, cookie, browser extension, or install required
- Responsive phone/tablet layouts, large tap targets, and in-flow media previews
- Range requests pass through, so video previews can seek
- In-memory rate limiting, strict security headers, and a host allow-listed
  media proxy (not an open proxy)
- SEO-ready pages: unique titles and descriptions, keywords, canonical URLs,
  hreflang, Open Graph/Twitter cards, JSON-LD (Organization, WebSite,
  WebApplication, FAQPage, BreadcrumbList), an image sitemap, robots.txt and
  ADS.txt
- Keyword-rich “about this tool” copy and internal links between all eight tools
- Cookie notice with Google Consent Mode v2 defaults
- One-click Ubuntu/Debian VPS installer (Node.js + Nginx + Let's Encrypt)
- Docker image (non-root, healthcheck, read-only friendly) and Compose file

## Run locally

### Windows (bundled Node.js)

Double-click **`start.cmd`**. It uses the portable Node.js in `tools\node`,
starts the server, and opens <http://localhost:3000>. The other tools are at
<http://localhost:3000/pinterest>, <http://localhost:3000/facebook>,
<http://localhost:3000/threads>, <http://localhost:3000/instagram>,
<http://localhost:3000/vk>, <http://localhost:3000/vimeo> and
<http://localhost:3000/dailymotion>.

### Any OS with Node 18+

```bash
npm start
# or
node server.js
```

Press `Ctrl+C` to stop the server. The default bind address is
`127.0.0.1:3000`.

### Tests

```bash
npm test
```

The suite uses the built-in `node:test` runner and fixtures — no network access
is required. It covers URL parsing, TikTok/Pinterest/Facebook/Threads/Instagram/
VK/Vimeo/Dailymotion resolvers, HLS parsing, media host allow-lists, ZIP creation,
discovery files, and the HTTP surface.

## Configuration

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `HOST` | `127.0.0.1` | Bind address. Use `0.0.0.0` inside Docker or on a VPS |
| `OPEN_BROWSER` | unset | Set to `1` to open the browser automatically |
| `TRUST_PROXY` | unset | Set to `1` only behind a reverse proxy so rate limiting uses `X-Forwarded-For` |
| `MEDIA_TIMEOUT_MS` | `600000` | Max time for a proxied media download (10 minutes) |
| `PUBLIC_ORIGIN` | request host | Canonical origin used in canonical links, Open Graph URLs, robots.txt, sitemap.xml, and consent config. Set this in production, e.g. `https://tokgrab.example.com` |
| `ADSENSE_CLIENT` | unset | Google AdSense client ID, e.g. `ca-pub-1234567890123456` or `pub-...`. Enables the AdSense script, meta tag, consent script, `ads.txt` line, and CSP entries |
| `GOOGLE_SITE_VERIFICATION` | unset | Search Console verification token(s), comma-separated. Injected as `<meta name="google-site-verification">` on every page |
| `CONTACT_EMAIL` | `support@tokgrab.example` | Address shown on the contact, privacy, terms, and DMCA pages. Set a real mailbox before submitting to AdSense |

Example:

```bash
PUBLIC_ORIGIN=https://tokgrab.example.com \
ADSENSE_CLIENT=ca-pub-1234567890123456 \
GOOGLE_SITE_VERIFICATION=your-search-console-token \
CONTACT_EMAIL=support@tokgrab.example.com \
HOST=0.0.0.0 \
TRUST_PROXY=1 \
npm start
```

The HTML is rendered per request, so these values are injected without a build
step. Static assets can stay cached; HTML responses are `no-cache` and vary on
`Host`.

## AdSense and Search Console checklist

The code is wired for both services, but the real publisher ID and verification
token cannot be invented. Before going live:

1. Point a real domain at the deployment and set `PUBLIC_ORIGIN` to its HTTPS
   origin.
2. Set `CONTACT_EMAIL` to a mailbox you actually monitor. AdSense reviewers look
   for a reachable contact method.
3. Set `ADSENSE_CLIENT` to the publisher ID from your AdSense account. Confirm
   the AdSense script appears in the page source and
   `https://your-domain/ads.txt` contains
   `google.com, pub-…, DIRECT, f08c47fec0942fa0`.
4. Set `GOOGLE_SITE_VERIFICATION` to the HTML-tag token from Search Console (or
   verify by DNS instead and leave it unset).
5. In Search Console, submit `https://your-domain/sitemap.xml` and inspect the
   home, Pinterest, Facebook, Threads, Instagram, VK, Vimeo and Dailymotion URLs.
6. Review the cookie banner wording and your privacy policy against the consent
   requirements for the countries you serve. The bundled banner sets Google
   Consent Mode v2 to denied until the visitor chooses Accept.
7. Make sure the site has original value beyond the tools themselves: the legal,
   about, and contact pages are included for that reason. AdSense approval is
   never guaranteed.

Current crawlable routes:

| Route | Page |
| --- | --- |
| `/` | TikTok downloader |
| `/pinterest` | Pinterest downloader |
| `/facebook` | Facebook downloader |
| `/threads` | Threads downloader |
| `/instagram` | Instagram downloader |
| `/vk` | VK video downloader |
| `/vimeo` | Vimeo video downloader |
| `/dailymotion` | Dailymotion video downloader |
| `/about` | About TokGrab |
| `/contact` | Contact |
| `/privacy` | Privacy Policy |
| `/terms` | Terms of Use |
| `/dmca` | DMCA/copyright policy |

`/robots.txt`, `/sitemap.xml`, and `/ads.txt` are generated by the server.
Legacy `.html` URLs (for example `/pinterest.html`) redirect permanently to the
clean routes.

## SEO and search appearance

The server injects a consistent SEO layer into every page at request time, so
the same source works on localhost, a staging host, and the production domain:

- **Unique metadata** — each page has its own title, meta description, robots
  directives and keyword set. Titles lead with the tool name and “Free HD”.
- **Canonical + hreflang** — canonical URLs and `en` / `x-default` alternates
  use `PUBLIC_ORIGIN` (or the forwarded host behind a proxy).
- **Social cards** — Open Graph and Twitter tags, a 1200×630 `og-image.png`,
  `og:image:type`, `og:image:secure_url` and image alt text.
- **Structured data** — `Organization` (with logo and contact point), `WebSite`,
  `WebApplication`, `FAQPage` and `BreadcrumbList` JSON-LD on the relevant pages.
- **Sitemaps** — `/sitemap.xml` lists all thirteen routes with priorities and
  image entries for the eight tool pages; `/robots.txt` points at it.
- **On-page keywords** — each tool page has a keyword-rich “about this tool”
  section, descriptive headings, FAQ answers and internal links to the other
  seven tools. This is what actually helps rankings; `meta keywords` are emitted
  for completeness but Google ignores them.
- **Fast, mobile-first pages** — gzip, responsive layouts, 16px inputs, 44px tap
  targets, lazy-loaded galleries and no third-party JavaScript.

After deploying:

1. Set `PUBLIC_ORIGIN` to the real HTTPS origin and `CONTACT_EMAIL` to a mailbox
   you monitor.
2. Verify the property in Google Search Console (HTML tag or DNS) and Bing
   Webmaster Tools.
3. Submit `https://your-domain/sitemap.xml`, then use **URL Inspection → Request
   indexing** for the home page and each tool page.
4. Check the Rich Results Test for the FAQ and breadcrumb markup, and the
   PageSpeed Insights report for Core Web Vitals.
5. Keep the content unique and useful — the legal, about, contact and
   “about this tool” pages exist to satisfy AdSense and search quality reviews.

## Endpoints

| Endpoint | What it does |
| --- | --- |
| `GET /api/resolve?url=<tiktok link>` | Resolve a TikTok link to metadata and proxied media links |
| `GET /api/pinterest/resolve?url=<pin link>` | Resolve a Pinterest pin |
| `GET /api/pinterest/zip?urls=[...]` | Bundle 1–50 Pinterest images into a ZIP |
| `GET /api/facebook/resolve?url=<facebook link>` | Resolve a public Facebook video or reel |
| `GET /api/threads/resolve?url=<threads link>` | Resolve a public Threads video, photo or carousel |
| `GET /api/instagram/resolve?url=<instagram link>` | Resolve a public Instagram reel, video, photo or carousel |
| `GET /api/vk/resolve?url=<vk link>` | Resolve a public VK or VK Video link |
| `GET /api/vimeo/resolve?url=<vimeo link>` | Resolve a public or unlisted Vimeo video |
| `GET /api/dailymotion/resolve?url=<dailymotion link>` | Resolve a public Dailymotion video |
| `GET /api/dailymotion/media?id=<id>` | Assemble and stream a Dailymotion HLS video as MP4 |
| `GET /api/media?u=<url>&dl=1&fn=<name>` | Stream allow-listed media, optionally as a download |
| `GET /api/health` | Health check |
| `GET /ads.txt` | Generated AdSense seller record |
| `GET /robots.txt` | Crawler rules plus sitemap URL |
| `GET /sitemap.xml` | XML sitemap for all public pages |

Only supported platform hosts are proxied. The Pinterest ZIP endpoint rejects
non-HTTPS URLs, non-Pinterest hosts, SVG/HTML responses, images over 20 MB, and
archives over 100 MB. Threads and Instagram media are served from Meta's CDN
(`fbcdn.net` / `cdninstagram.com`), which is also allow-listed. VK media uses
`okcdn.ru` and `userapi.com`; Vimeo uses `player.vimeo.com` and `vimeocdn.com`;
Dailymotion thumbnails and avatars use `dmcdn.net` while the video itself is
assembled by the dedicated media route. Resolvers are limited to 20 requests per
minute per IP.

## How it works

### TikTok

1. You paste a link (`tiktok.com`, `vm.tiktok.com`, `vt.tiktok.com`, or share
   text containing one).
2. The server follows redirects and reads the public video page.
3. It extracts the embedded item state and picks the clean playback stream
   (`playAddr` / `bitrateInfo`) instead of the watermarked `downloadAddr`.
4. Media is streamed through `/api/media` with the right `Referer`, so previews
   and downloads work without CORS or hotlink problems.
5. If TikTok blocks the page read, the public tikwm.com resolver is used as a
   fallback.

### Pinterest

The server reads the pin's Redux state, JSON-LD, and Open Graph tags, then picks
the original image or the best MP4. HLS-only pins are retried through Pinterest's
widget endpoint. Carousels are zipped locally with a minimal ZIP writer.

### Facebook

Facebook's normal post pages often return a login shell or an error for
logged-out visitors. TokGrab reads the public Open Graph metadata, then asks
Facebook's plugin video player (`/plugins/video.php`) for the MP4 renditions
(`hd_src` / `sd_src`). The legacy embed player is used as a second fallback.
HD is preferred; SD is used when HD is `null`. Links to media are allow-listed
to `fbcdn.net` and `fbsbx.com`, and the proxy sends a Facebook referer.

Public photo posts are best-effort: if the page exposes an `og:image`, it is
shown and downloadable. Many `/photo/?fbid=…` links now require a login, in
which case the resolver returns a clear error instead of guessing.

### Threads

Threads serves a login shell to ordinary anonymous requests, but link-preview
crawlers receive the full server-rendered post. TokGrab fetches the permalink
with a crawler user agent, parses the `data-sjs` JSON blobs in the page, and
finds the object whose `code` matches the request. It then reads
`video_versions` (highest resolution first), `image_versions2.candidates`
(largest image first), and `carousel_media` for multi-slide posts. Short
`/t/<code>` links resolve to the canonical post; `/share/<token>` links are
retried with a mobile user agent so the redirect exposes the real code.
Text-only posts, private posts, and posts that only link out to another
platform are reported clearly instead of returning an unrelated video.

### Instagram

Instagram's normal post page is a JavaScript shell for logged-out visitors.
TokGrab instead requests the public `/p|reel|tv/<code>/embed/captioned/` page
with a link-preview crawler user agent. That response contains a doubly encoded
`contextJSON` payload; the resolver decodes it twice, finds the
`shortcode_media` object whose shortcode matches the link, and reads the
progressive `video_url`, the largest `display_resources` image, and
`edge_sidecar_to_children` for carousel slides. No cookies, tokens or login are
used. Posts that only expose a streaming manifest without an MP4 return a clear
"not available without a login" error.

### VK

VK video pages expose their player data through an internal AJAX endpoint
(`vk.com/al_video.php?act=show&al=1&video=<oid>_<id>`). The response is a JSON
object wrapped in an HTML comment and encoded as windows-1251. TokGrab decodes
it, finds the object holding `player.params[0]`, and reads the direct MP4 URLs
(`url240` through `url1440`), title, description, duration, author, cover and
engagement counters. Media is proxied through `/api/media` with a VK referer;
the highest rendition is tried first and lower ones act as fallbacks. Private,
age-restricted, deleted, or region-locked videos return a clear error.

### Vimeo

Vimeo's public API requires an app token, so TokGrab requests a client-credentials
token with the same public Android app credentials Vimeo ships in its own client,
then calls `GET /videos/{id}` for metadata and progressive `files` / `download`
MP4s. Unlisted links keep their `h=` hash. The largest rendition is preferred;
if a signed CDN URL returns 403, the media proxy falls back to the next
rendition. Private, password-protected and domain-restricted videos cannot be
resolved without the owner's token.

### Dailymotion

Dailymotion exposes only HLS. TokGrab reads the public player metadata
(`/player/metadata/video/{id}`) to find the master manifest and video details.
The CDN intermittently rejects plain HTTP/1.1 manifest requests, so the resolver
uses HTTP/2 with a desktop referer and a few fresh retries. It then picks the
highest-resolution variant, fetches `init.mp4` plus the ordered `.m4s`
fragments, and streams them as one continuous `video/mp4` through
`/api/dailymotion/media`. Audio is included in the same fragments. Longer videos
take a moment to start because the fragments are fetched live.

## Docker

The image is based on `node:24-alpine`, runs as the unprivileged `node` user,
and sets `HOST=0.0.0.0` so the published port works. The bundled Windows runtime
in `tools/` is excluded via `.dockerignore`.

```bash
docker build -t tokgrab .
docker run -d --name tokgrab \
  -p 3000:3000 \
  -e PUBLIC_ORIGIN=https://tokgrab.example.com \
  -e TRUST_PROXY=1 \
  --restart unless-stopped \
  tokgrab
```

### Docker Compose

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f
```

Optional `.env` file next to `docker-compose.yml`:

```dotenv
APP_PORT=3000
BIND_ADDR=127.0.0.1
TRUST_PROXY=1
```

Set `BIND_ADDR=127.0.0.1` and `TRUST_PROXY=1` when Caddy or Nginx sits in front
of the app.

> `TRUST_PROXY=1` trusts `X-Forwarded-For`. Only enable it when the app is
> reachable exclusively through your proxy; otherwise clients can spoof the
> header to bypass the per-IP rate limit.

## One-click VPS install (Ubuntu / Debian)

The included `install-vps.sh` sets up the whole stack on a fresh VPS:

- Node.js 22 LTS
- Nginx as a streaming reverse proxy (`proxy_buffering off`)
- A hardened systemd service running as the unprivileged `tokgrab` user
- `/etc/tokgrab/tokgrab.env` with `HOST`, `PORT`, `TRUST_PROXY`,
  `PUBLIC_ORIGIN`, `CONTACT_EMAIL`, `ADSENSE_CLIENT` and
  `GOOGLE_SITE_VERIFICATION`
- UFW allowing SSH and Nginx
- A free Let's Encrypt certificate when you supply a domain

### Run it

Upload/clone the project to the server, then from the project root:

```bash
sudo bash install-vps.sh
```

The script asks for:

| Prompt | Notes |
| --- | --- |
| Domain | e.g. `tokgrab.example.com`. Blank serves HTTP on the server IP |
| Let's Encrypt email | Used for certificate expiry notices |
| Public contact email | Shown on the contact/privacy/legal pages |
| AdSense client ID | Optional; can be added later |
| Search Console token | Optional; can be added later |

Point the domain's `A`/`AAAA` record at the server **before** running it if you
want HTTPS on the first pass. Certbot will retry from the summary if DNS is not
ready yet.

### Non-interactive install

```bash
sudo DOMAIN=tokgrab.example.com \
  LETSENCRYPT_EMAIL=you@example.com \
  CONTACT_EMAIL=support@example.com \
  ADSENSE_CLIENT=ca-pub-1234567890123456 \
  GOOGLE_SITE_VERIFICATION=your-token \
  bash install-vps.sh
```

### Manage the service

```bash
systemctl status tokgrab
journalctl -u tokgrab -f
sudo nano /etc/tokgrab/tokgrab.env   # edit settings
sudo systemctl restart tokgrab
```

### Update the app

Upload the new files over the old project directory and re-run the installer.
It preserves the existing environment file and restarts the service:

```bash
sudo bash install-vps.sh
```

> The installer excludes `tools/node` (the bundled Windows runtime), `test/`
> and `.git/` when copying to `/opt/tokgrab`.

## Deploy on a VPS (Ubuntu + Docker + Caddy)

1. Install Docker and upload/clone the project to `/opt/tokgrab`.
2. Add a DNS `A`/`AAAA` record for your domain.
3. Create `/etc/caddy/Caddyfile`:

   ```caddyfile
   tokgrab.example.com {
       encode zstd gzip
       reverse_proxy 127.0.0.1:3000 {
           # Stream video instead of buffering whole files in memory.
           flush_interval -1
       }
   }
   ```

4. Set `.env`:

   ```dotenv
   APP_PORT=3000
   BIND_ADDR=127.0.0.1
   TRUST_PROXY=1
   PUBLIC_ORIGIN=https://tokgrab.example.com
   ADSENSE_CLIENT=ca-pub-1234567890123456
   GOOGLE_SITE_VERIFICATION=your-token
   CONTACT_EMAIL=support@tokgrab.example.com
   ```

5. Start with `docker compose up -d --build`, reload Caddy, and allow only SSH,
   HTTP, and HTTPS through the firewall.

Nginx works too: proxy to `127.0.0.1:3000`, set `Host` and
`X-Forwarded-Proto`, and disable buffering for streams (`proxy_buffering off`).
For a systemd install, run `node /opt/tokgrab/server.js` with
`HOST=127.0.0.1`, `TRUST_PROXY=1`, and the SEO/AdSense variables above.

## Project layout

```text
tiktok-downloader/
├── server.js              # HTTP server, resolvers, media proxy, SEO/ads routes
├── public/
│   ├── index.html         # TikTok UI
│   ├── pinterest.html     # Pinterest UI
│   ├── facebook.html      # Facebook UI
│   ├── threads.html       # Threads UI
│   ├── instagram.html     # Instagram UI
│   ├── vk.html            # VK UI
│   ├── vimeo.html         # Vimeo UI
│   ├── dailymotion.html   # Dailymotion UI
│   ├── about.html         # About page
│   ├── contact.html       # Contact page
│   ├── privacy.html       # Privacy policy
│   ├── terms.html         # Terms of use
│   ├── dmca.html          # Copyright policy
│   ├── styles.css         # Shared layout and legal/consent styles
│   ├── pinterest.css      # Pinterest theme overrides
│   ├── facebook.css       # Facebook theme overrides
│   ├── threads.css        # Threads theme overrides
│   ├── instagram.css      # Instagram theme overrides
│   ├── vk.css             # VK theme overrides
│   ├── vimeo.css          # Vimeo theme overrides
│   ├── dailymotion.css    # Dailymotion theme overrides
│   ├── app.js             # TikTok UI logic
│   ├── pinterest.js       # Pinterest UI logic
│   ├── facebook.js        # Facebook UI logic
│   ├── threads.js         # Threads UI logic
│   ├── instagram.js       # Instagram UI logic
│   ├── video-tool.js      # Shared VK/Vimeo/Dailymotion UI logic
│   ├── site.js            # Footer year and cookie choices
│   ├── consent.js         # Consent Mode defaults (loaded with AdSense)
│   ├── og-image.png       # 1200×630 social preview
│   ├── logo-512.png       # 512×512 Organization logo
│   ├── favicon.svg
│   └── site.webmanifest
├── test/server.test.js
├── install-vps.sh         # one-click Ubuntu/Debian installer
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── tools/node/            # portable Node.js (Windows x64, not in image)
├── start.cmd
├── package.json
└── README.md
```

## Troubleshooting

- **“Could not read this…”** — the post is private, deleted, age-restricted, or
  region-locked, or the platform is temporarily blocking the server. Try another
  public link.
- **A Facebook photo link fails** — Facebook often hides photo pages behind a
  login. Videos, reels, and watch links are the reliable path.
- **A Threads link fails** — only direct video, photo, and carousel posts are
  supported. Text posts that merely link to an Instagram reel or another post
  have no media on the Threads page itself; open the original post instead.
- **An Instagram link fails** — private, deleted, age-gated or region-locked posts
  cannot be read without cookies. Some public videos are only served as streaming
  manifests with no downloadable MP4; TokGrab reports that instead of guessing.
- **A VK link fails** — the video is private, friends-only, age-restricted,
  deleted or region-locked, or the upload disables playback outside VK. Public
  `vk.com/video…`, `vkvideo.ru/video…` and `video_ext.php` links work.
- **A Vimeo link fails** — the video may be private, password-protected,
  domain-restricted or configured to allow playback only inside Vimeo's player.
  Unlisted links need their full `h=` hash.
- **A Dailymotion link fails or preview is slow** — the video may be private,
  geo-blocked, or the CDN is rate-limiting. Dailymotion only serves HLS, so
  TokGrab fetches fragments live; longer videos take a few seconds to start.
- **429 Too many requests** — the resolver allows 20 requests per minute per IP;
  wait a minute. Behind a proxy, set `TRUST_PROXY=1`.
- **Paste button does nothing over plain HTTP** — the Clipboard API requires a
  secure context (HTTPS or localhost). `Ctrl+V` still works.
- **AdSense tags are missing** — set `ADSENSE_CLIENT` and restart. Check the page
  source for `google-adsense-account` and the `adsbygoogle.js` script.
- **Wrong canonical/OG URLs behind a proxy** — set `PUBLIC_ORIGIN` explicitly
  and forward `Host` (and `X-Forwarded-Proto` with `TRUST_PROXY=1`).
- **Port already in use** — set `PORT=3001` or another free port.

## Disclaimer

This tool is intended for personal, offline use. Media belongs to its creators.
Do not re-upload or monetise content you do not own, and respect the terms of
TikTok, Pinterest, Meta/Facebook, Threads, Instagram, VK, Vimeo, Dailymotion, and
any other platform. TokGrab is not affiliated with, endorsed by, or sponsored by
those platforms.

## Download engine (OmniDL)

TikTok, Instagram, Facebook, Pinterest, YouTube and X are resolved by the
engine in `omnidl/` (from [OmniDL](https://github.com/DzarelDeveloper/OmniDL)).
If it fails for TikTok, Instagram, Facebook or Pinterest, the previous built-in
resolver is tried. Threads, VK, Vimeo and Dailymotion use the built-in resolvers.

Setup (Node 22+, Python 3.10+, FFmpeg):

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r omnidl/requirements.txt
npm install
npm start
```

Docker: `docker compose up -d --build`

Settings: `MAX_MEDIA_MB` (200), `OMNI_CACHE_MB` (600), `MAX_CONCURRENT_JOBS` (3),
`DOWNLOAD_ENGINE=legacy` (turn OmniDL off).

Update the extractors when a site stops working:
`pip install -U 'yt-dlp[default]' gallery-dl`
