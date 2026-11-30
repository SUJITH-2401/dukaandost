# Multi-stage Dockerfile for DukaanDost (Vite + React + TypeScript)

FROM node:22-alpine AS builder
WORKDIR /app

# Enable pnpm matching packageManager in package.json
RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

FROM nginx:alpine AS runner
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
