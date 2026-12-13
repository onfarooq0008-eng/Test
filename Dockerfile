# syntax=docker/dockerfile:1

# The OmniDL engine needs Node 22+, Python (yt-dlp, gallery-dl) and FFmpeg.
FROM node:22-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates ffmpeg python3 python3-venv \
    && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/venv

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    PATH="/opt/venv/bin:${PATH}" \
    PYTHON_PATH=/opt/venv/bin/python

WORKDIR /app

# Copy only what the server needs at runtime.
# tools/ (the bundled Windows Node runtime) is excluded via .dockerignore.
COPY omnidl/requirements.txt ./omnidl/requirements.txt
RUN pip install --no-cache-dir -r omnidl/requirements.txt
COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY server.js omnidl-bridge.js ./
COPY omnidl ./omnidl
COPY public ./public

# Run as the unprivileged user that ships with the official Node image.
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
