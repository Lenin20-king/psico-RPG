# ==============================================================================
# Imagen única (All-in-One) para nube: Frontend PWA + Backend NestJS
# Host/URL 100% dinámico (same-origin, sin localhost hardcodeado)
# ==============================================================================

# 1) Compilar Frontend PWA apuntando a SAME_ORIGIN ("")
FROM node:22-alpine AS web-builder
WORKDIR /web
ENV DEV_LAB_API_URL=SAME_ORIGIN
ENV DEV_LAB_MODULE_NAME=mfe-routine-rpg
COPY frontend/package.json ./
RUN npm install
COPY frontend/webpack.config.js ./
COPY frontend/public ./public
COPY frontend/src ./src
RUN npm run build && cp public/manifest.json dist/manifest.json && cp public/sw.js dist/sw.js

# 2) Compilar Backend NestJS
FROM node:22-alpine AS api-builder
WORKDIR /api
COPY backend/package.json ./
RUN npm install
COPY backend/tsconfig.json backend/nest-cli.json ./
COPY backend/src ./src
RUN npm run build

# 3) Imagen final ligera (1 solo contenedor sirve Frontend + API + Swagger + Uploads)
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8090
ENV STATIC_DIR=/app/public
ENV UPLOADS_DIR=/app/uploads

COPY backend/package.json ./
RUN npm install --omit=dev
COPY --from=api-builder /api/dist ./dist
COPY --from=web-builder /web/dist ./public
RUN mkdir -p /app/uploads

EXPOSE 8090
CMD ["node", "dist/main.js"]
