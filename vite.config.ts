import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

// Also used in index.html (CSP): same default as src/config/keycloak.ts
process.env.VITE_KEYCLOAK_URL ??= "http://localhost:8090";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      // Public share links (REST, no account)
    "/api/public": {
      target: process.env.VITE_BACKEND_SERVER || "http://localhost:8080",
      changeOrigin: true,
      secure: false,
    },
    "/backend": {
        target: process.env.VITE_ENVOY_PROXY || "http://localhost:8081",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/backend/, ""),
      },
      "/file-uploads": {
        target: process.env.VITE_FILE_SERVER || "http://localhost:9010",
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
