# --- Build stage: compile TypeScript, then drop dev dependencies -------------
FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# --- Runtime stage: minimal image, non-root ----------------------------------
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
# Runtime assets read by the welcome feature.
COPY assets ./assets
COPY content ./content
# Writable runtime state (roles.json, welcome.md, settings.json). Mount a volume
# here in production to persist dashboard edits across container recreation.
RUN mkdir -p /app/data && chown node:node /app/data
USER node
VOLUME ["/app/data"]
CMD ["node", "dist/index.js"]
