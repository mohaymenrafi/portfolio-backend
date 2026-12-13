# syntax=docker/dockerfile:1

# ---- Stage 1: production dependencies + Prisma client ----
FROM node:26-slim AS deps
WORKDIR /app

# Node 25+ images do not ship corepack, so install pnpm with npm.
RUN npm install -g pnpm@12.6.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --prod --frozen-lockfile

# prisma is a production dependency, so the client can be generated here.
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN pnpm exec prisma generate

# ---- Stage 2: compile TypeScript ----
FROM node:26-slim AS build
WORKDIR /app
RUN npm install -g pnpm@12.6.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# ---- Stage 3: the image that runs ----
FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json prisma.config.ts ./
COPY --chown=node:node prisma ./prisma

# The node image ships a non-root user called "node".
USER node

EXPOSE 4000

HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]

# tsc puts main.js under dist/src because prisma.config.ts and scripts/ sit at the root.
# Run node directly (not pnpm) so SIGTERM reaches the app.
CMD ["node", "dist/src/main.js"]
