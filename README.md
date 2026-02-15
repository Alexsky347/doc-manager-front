# Document Manager Frontend

A modern file manager application built with React, TypeScript, and gRPC-web. Features file upload, download, deletion, and listing with Keycloak authentication.

## Tech Stack

- **React 19** with TypeScript
- **Vite** - Build tool and dev server
- **TanStack Query** - Data fetching and caching
- **Shadcn UI** - Component library
- **gRPC-web** - Communication with backend via @connectrpc/connect-web
- **Keycloak** - Authentication
- **Envoy Proxy** - gRPC-web to native gRPC translation

- **Keycloak** - Authentication
- **Envoy Proxy** - gRPC-web to native gRPC translation

## Prerequisites

- Node.js 18+ and pnpm
- Docker (for Envoy proxy)
- Keycloak server running on `localhost:8090`
- Quarkus gRPC backend running on `localhost:8080`

## Setup

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Start Envoy Proxy

The Envoy proxy translates gRPC-web requests from the browser to native gRPC for the backend:

```bash
docker run -d \
  --name envoy-grpc-web \
  -p 8081:8081 \
  -p 9901:9901 \
  -v "$(pwd)/envoy.yaml:/etc/envoy/envoy.yaml:ro" \
  --add-host host.docker.internal:host-gateway \
  envoyproxy/envoy:v1.28-latest
```

To stop/remove the container:

```bash
docker stop envoy-grpc-web
docker rm envoy-grpc-web
```

### 3. Generate Proto Code (if proto files change)

```bash
buf generate
```

### 4. Start Development Server

```bash
pnpm dev
```

The app will be available at `http://localhost:5173`

## Architecture

### Request Flow

```
Browser → Vite Dev Server (5173) → Envoy Proxy (8081) → Quarkus Backend (8080)
                    ↓
              gRPC-web → Native gRPC
```

### Key Configuration Files

- **envoy.yaml** - Envoy proxy configuration for gRPC-web translation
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
/com.drive.backend.grpc.file_info.FileService/MethodName
```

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

- Check container is running: `docker ps | grep envoy`
- View logs: `docker logs envoy-grpc-web`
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
