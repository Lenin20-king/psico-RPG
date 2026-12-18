FROM node:22-alpine AS builder
WORKDIR /app
ARG DEV_LAB_API_URL=http://127.0.0.1:8090
ARG DEV_LAB_MODULE_NAME=mfe-routine-rpg
ENV DEV_LAB_API_URL=${DEV_LAB_API_URL}
ENV DEV_LAB_MODULE_NAME=${DEV_LAB_MODULE_NAME}
COPY package.json ./
RUN npm install
COPY webpack.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build
RUN cp public/manifest.json dist/manifest.json && cp public/sw.js dist/sw.js

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
