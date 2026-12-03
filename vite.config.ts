/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";

// Also used in index.html (CSP): same default as src/config/keycloak.ts
process.env.VITE_KEYCLOAK_URL ??= "http://localhost:8090";

// The dev server injects inline scripts (React Fast Refresh): the CSP of index.html allows
// them there only. Built pages have none.
const allowInlineScriptsInDev: Plugin = {
  name: "allow-inline-scripts-in-dev",
  apply: "serve",
  transformIndexHtml: (html) => html.replace("script-src 'self';", "script-src 'self' 'unsafe-inline';"),
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), allowInlineScriptsInDev],
  test: {
    environment: "jsdom",
  },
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
