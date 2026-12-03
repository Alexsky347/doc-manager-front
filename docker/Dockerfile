FROM docker.io/library/node:26.14.0-alpine AS builder
WORKDIR /app
# Node 25+ no longer ships corepack: keep in sync with "packageManager" in package.json
RUN npm install -g pnpm@10.29.3
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Public build-time settings (embedded in the bundle)
ARG VITE_KEYCLOAK_URL=http://localhost:8090
ARG VITE_KEYCLOAK_REALM=doc-manager-realme
ARG VITE_KEYCLOAK_CLIENT_ID=doc-manager-front
ENV VITE_KEYCLOAK_URL=$VITE_KEYCLOAK_URL \
    VITE_KEYCLOAK_REALM=$VITE_KEYCLOAK_REALM \
    VITE_KEYCLOAK_CLIENT_ID=$VITE_KEYCLOAK_CLIENT_ID
RUN pnpm build

FROM docker.io/library/nginx:1.30.8-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY docker/nginx/default.conf.template /etc/nginx/templates/default.conf.template
ENV ENVOY_UPSTREAM=http://envoy:8081 \
    STORAGE_UPSTREAM=http://rustfs:9000 \
    BACKEND_UPSTREAM=http://backend:8080
EXPOSE 80
