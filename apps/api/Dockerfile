# API image. Build from the repo root (the API needs the root lockfile and packages/shared):
#   docker build -f apps/api/Dockerfile -t booking-api .
# Migrations run from the `migrate` target before a new version starts:
#   docker build -f apps/api/Dockerfile --target migrate -t booking-api-migrate .
#   docker run --rm -e DATABASE_URL=... booking-api-migrate

ARG NODE_VERSION=24-alpine

# ---- deps: every API dependency (dev included — tsup + prisma CLI) --------------------------------------------
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
# Scripts off: postinstall `prisma generate` needs the schema, which isn't copied yet.
RUN npm ci --workspace @booking/api --ignore-scripts

# ---- build: generate the Prisma client and bundle src (incl. @booking/shared) into dist/ -----------------------
FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
WORKDIR /app/apps/api
# prisma.config.ts reads DATABASE_URL; generate never connects, so a placeholder is enough.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npx prisma generate \
 && npm run build

# ---- migrate: `prisma migrate deploy` against $DATABASE_URL, then exit ------------------------------------------
FROM build AS migrate
CMD ["npx", "prisma", "migrate", "deploy"]

# ---- runtime: the self-contained bundle only (tsup inlines every dependency), non-root ----------------------------
FROM node:${NODE_VERSION} AS runtime
ENV NODE_ENV=production
WORKDIR /app/apps/api
# package.json only for "type": "module" (dist/index.js is ESM); nothing is installed.
COPY apps/api/package.json ./
COPY --from=build /app/apps/api/dist dist

# UPLOAD_DIR defaults to ./uploads — mount a volume here (or switch to object storage, PLAN.md Phase 10).
RUN mkdir uploads && chown node:node uploads
USER node

ENV PORT=8000
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# Config comes from the container environment (no .env file in the image).
CMD ["node", "--enable-source-maps", "dist/index.js"]
