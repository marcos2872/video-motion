FROM node:22-bookworm-slim

WORKDIR /workspace
RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg chromium ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY package.json ./
COPY apps/remotion/package.json apps/remotion/package.json
COPY apps/remotion/package-lock.json apps/remotion/package-lock.json
RUN npm --prefix apps/remotion ci --no-audit --no-fund

COPY . .
ENV CHROME_BIN=/usr/bin/chromium
ENV PORT=8787
ENV HOST=0.0.0.0
EXPOSE 8787
CMD ["node", "apps/api/server.mjs"]
