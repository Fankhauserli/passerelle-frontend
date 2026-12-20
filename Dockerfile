# Build stage
FROM oven/bun:1-alpine@sha256:7e147893b5d516a55e86dddb9e2613c9ff255533f43d88ae870f5fc86e897645 AS builder

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

ARG ADAPTER=node
ENV ADAPTER=${ADAPTER}
RUN bun run build

# Runtime stage (non-root node UID 1000)
FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

COPY package.json ./
COPY --from=builder /app/build ./build

USER node

EXPOSE 3000

CMD ["node", "build/index.js"]
