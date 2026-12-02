# Document Manager Frontend

A modern file manager application built with React, TypeScript, and gRPC-web. Features file upload, download, deletion, listing and server-side search with Keycloak authentication

## Features

- **Server-side search & filtering** — search by filename (backend applies the filter).
- **Debounced search (300ms)** — reduces unnecessary requests while typing.
- **Cursor-based pagination / Infinite scroll** — frontend passes the last file UUID (cursor) + limit; backend returns the next page and `has_more`.
- **Accurate totals** — `GetFileCounts` RPC returns counts for `total`, `images`, and `documents` (supports search).
- **Responsive UI** — mobile-first infinite scroll + "Load more" fallback for accessibility.
- **Optimistic cache updates & cache invalidation** — counts and lists refresh after upload/delete/rename.

## Tech Stack

- **React 19** with TypeScript
- **Vite** - Build tool and dev server
- **TanStack Query** - Data fetching and caching
- **Shadcn UI** - Component library
- **gRPC-web** - Communication with backend via @connectrpc/connect-web
- **Keycloak** - Authentication
- **Envoy Proxy** - gRPC-web to native gRPC translation

## Prerequisites

- Node.js 26 (LTS) and pnpm 10 (version in `packageManager`, `package.json`)
- The local environment of [doc-manager-back](https://github.com/Alexsky347/doc-manager-back): its `compose.yaml` starts Keycloak, RustFS, PostgreSQL and Envoy
- Quarkus gRPC backend running on `localhost:8080`

## Setup

### 1. Install Dependencies

```bash
pnpm install
cp .env.example .env
```

`VITE_*` values are embedded in the JavaScript bundle: they are public, never put a secret there. The Keycloak client `doc-manager-front` is a public client.

### 2. Start the backend environment

In `doc-manager-back`:

```bash
./dev.sh init && ./dev.sh up
./gradlew quarkusDev
```

Log in with the `demo` user (password: `DEMO_USER_PASSWORD` in the backend `.env`).

### 3. Generate Proto Code (if proto files change)

```bash
buf generate
```

### 4. Start Development Server

```bash
pnpm dev
```

The app will be available at `http://localhost:5173`

### Container image

`docker/Dockerfile` builds the app and serves it with nginx, which also proxies `/auth` (Keycloak), `/backend` (Envoy) and `/file-uploads` (RustFS). Upstreams are set at runtime with `KEYCLOAK_UPSTREAM`, `ENVOY_UPSTREAM` and `STORAGE_UPSTREAM`. The whole stack runs with `./dev.sh full` in `doc-manager-back`.

## Architecture

### Request Flow

```
Browser → Vite Dev Server (5173) → Envoy Proxy (8081) → Quarkus Backend (8080)
                    ↓
              gRPC-web → Native gRPC
```

### Key Configuration Files

- **doc-manager-back/src/main/docker/envoy/** - Envoy proxy configuration for gRPC-web translation
- **vite.config.ts** - Vite proxy routes `/backend` to Envoy on port 8081
- **proto/file_service.proto** - gRPC service definitions
- **buf.yaml** & **buf.gen.yaml** - Protocol buffer generation config

### Authentication

Uses Keycloak with Bearer token authentication. Tokens are stored in localStorage:

- `auth_access_token`
- `auth_refresh_token`

## Backend Requirements

Your Quarkus backend must be configured with:

```properties
quarkus.grpc.server.use-separate-server=false
quarkus.http.port=8080
quarkus.http.cors.enabled=true
quarkus.grpc.server.enable-reflection-service=true
```

**Important:** gRPC endpoints are at root path (not under `/api`). The service path will be:

```
/com.com.document.manager.backend.grpc.file_info.FileService/MethodName
```

### API contract / server expectations (new)

- ListUserFiles(request): should accept the following fields and return files + pagination info:
  - `search` (string) — optional filename filter
  - `filter` (string) — `all` | `images` | `documents`
  - `last_uuid` (string) — cursor (UUID of the last file on previous page)
  - `limit` (int32) — page size (frontend defaults to 20)
  - Response must include `files` and `has_more` (bool).
- GetFileCounts(request): accepts optional `search` and returns `{ total, images, documents }` counts.
- Behavior: ListUserFiles must implement cursor-based pagination (return next results after `last_uuid`) and correctly set `has_more`.

After you update or add proto definitions, regenerate client code used by the frontend:

```bash
buf generate
```

(Frontend expects the above RPCs and fields — add them if missing on the server.)

## Development Commands

```bash
# Install dependencies
pnpm install

# Start dev server
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview

# Regenerate proto code
buf generate

# Lint code
pnpm lint
```

## Troubleshooting

### Envoy proxy not working

- Check container is running: `./dev.sh status` (in doc-manager-back)
- View logs: `./dev.sh logs envoy`
- Verify backend is on port 8080

### 404 errors

- Ensure Envoy is running (browser → Envoy → backend)
- Check backend gRPC service is exposed on port 8080

### Authentication issues

- Verify Keycloak is running on port 8090
- Check token in localStorage
- Ensure backend CORS is enabled

## License

MIT
