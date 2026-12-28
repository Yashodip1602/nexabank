# ─────────────────────────────────────────
# Stage 1 – Install dependencies
# ─────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# ─────────────────────────────────────────
# Stage 2 – Final image
# ─────────────────────────────────────────
FROM node:20-alpine AS runner
LABEL maintainer="sufyanwithcode <https://github.com/sufyanwithcode>"
LABEL version="1.0.0"
LABEL description="NexaBank Core Banking API"

RUN apk add --no-cache curl dumb-init

WORKDIR /app

# Non-root user for security
RUN addgroup -g 1001 -S nodejs && adduser -S nodeuser -u 1001

COPY --from=deps /app/node_modules ./node_modules
COPY --chown=nodeuser:nodejs . .

RUN mkdir -p /app/logs && chown -R nodeuser:nodejs /app
USER nodeuser

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:5000/api/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "src/server.js"]
