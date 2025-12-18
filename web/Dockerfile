FROM docker.io/oven/bun:alpine AS builder

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

RUN bun run build

FROM docker.io/nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["sh", "-c", "echo '{\"ENV_LLM_CHAT_URL\":\"'${LLM_CHAT_URL:-http://localhost:8000}'\"}' > /usr/share/nginx/html/config.json && nginx -g 'daemon off;'"]