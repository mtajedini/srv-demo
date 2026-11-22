import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The frontend calls /api/*, which the dev server proxies to the FastAPI backend
// and rewrites to the backend's real paths (/api/requests -> /requests).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
