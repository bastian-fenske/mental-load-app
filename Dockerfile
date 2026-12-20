# One image with the backend and the built frontend. Build from the repository root:
#   docker build -t mental-load-app .
#   docker run --rm -p 8080:8080 -v mental-load-data:/app/data mental-load-app

FROM node:24-slim AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:24-slim AS backend
WORKDIR /build
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build && npm prune --omit=dev

FROM node:24-slim
ENV NODE_ENV=production \
    PORT=8080 \
    STATIC_DIR=/app/public \
    DATA_FILE=/app/data/project.json
WORKDIR /app
COPY backend/package.json ./
COPY --from=backend /build/node_modules ./node_modules
COPY --from=backend /build/dist ./dist
COPY --from=frontend /build/dist ./public
RUN mkdir data && chown node:node data
USER node
EXPOSE 8080
CMD ["node", "dist/main.js"]
