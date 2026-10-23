# Stage 1: Type-check and build Vite + React PWA assets
FROM node:20-alpine AS build
WORKDIR /workspace/frontend

COPY package*.json ./
RUN npm ci

COPY . ./
RUN npm run build

# Stage 2: Serve static PWA & reverse-proxy /api to backend
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/frontend/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:80/ > /dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
