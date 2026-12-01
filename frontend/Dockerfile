# 1) Compilar la app
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# Caché de descargas y reintentos: tolera redes lentas o inestables
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund --fetch-retries=6 --fetch-retry-mintimeout=20000 --fetch-timeout=300000
COPY . .
RUN npm run build

# 2) Servir los archivos estáticos con nginx; /api se reenvía al backend
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
