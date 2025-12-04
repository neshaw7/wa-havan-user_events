FROM node:22.13.0-slim AS builder

WORKDIR /app

COPY package*.json ./

RUN npm ci && \
    npm cache clean --force

COPY . .

RUN npm run build && \
    rm -rf node_modules 

FROM node:22.13.0-alpine AS runner

RUN addgroup -g 1001 -S nodejs && \
    adduser -S wanode -u 1001

WORKDIR /app

RUN apk add --no-cache \
    libc6-compat \
    dumb-init \
    ca-certificates \
    && rm -rf /var/cache/apk/* \
    && rm -rf /tmp/*

COPY --from=builder --chown=wanode:nodejs /app/dist /app/dist
COPY --from=builder --chown=wanode:nodejs /app/package*.json /app/

RUN cd /app && npm ci --omit dev && \
    npm cache clean --force && \
    rm -rf /app/node_modules/.cache && \
    rm -rf /tmp/* /var/tmp/* /root/.npm

RUN apk upgrade --no-cache

USER wanode

EXPOSE 3000

ENTRYPOINT ["dumb-init", "--"]

# Performance alinhada com K8s deployment
CMD ["node", "/app/dist/main/server.js"]
