import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";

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
      "/auth": {
        target: process.env.VITE_KEYCLOAK_SERVER || "http://localhost:8090",
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/auth/, ""),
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
