# MyRoomza production image. Node 24+ is required for the built-in node:sqlite module.
#
# NEXT_PUBLIC_* values are compiled into the site at BUILD time, so pass them as build args, e.g.
#   docker build --build-arg NEXT_PUBLIC_SITE_URL=https://myroomza.co.za -t myroomza .
# Secrets (email, Google/Apple keys) are read at RUN time: pass them with -e or your host's secret settings.
# Mount a persistent volume at /data: it holds the SQLite database and uploaded photos.

FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && cp -R node_modules /prod_modules && npm ci

FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_CONTACT_EMAIL=""
ARG NEXT_PUBLIC_CONTACT_PHONE=""
ARG NEXT_PUBLIC_BUSINESS_ADDRESS=""
ARG NEXT_PUBLIC_LEGAL_ENTITY_NAME=""
ARG NEXT_PUBLIC_INFORMATION_OFFICER=""
ARG NEXT_PUBLIC_SOCIAL_FACEBOOK=""
ARG NEXT_PUBLIC_SOCIAL_INSTAGRAM=""
ARG NEXT_PUBLIC_SOCIAL_X=""
ARG NEXT_PUBLIC_SOCIAL_TIKTOK=""
ARG NEXT_PUBLIC_MAP_TILE_URL="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
ARG NEXT_PUBLIC_MAP_ATTRIBUTION="&copy; OpenStreetMap contributors"
RUN test -n "$NEXT_PUBLIC_SITE_URL" || (echo "Set --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain" && exit 1)
ENV NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production DATA_DIR=/tmp/build-data
RUN npm run build

FROM node:24-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 DATA_DIR=/data
COPY --from=deps /prod_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/package.json /app/next.config.ts ./
COPY --from=build /app/scripts ./scripts
RUN mkdir -p /data && chown -R node:node /data
USER node
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["npx", "next", "start", "-p", "3000"]
