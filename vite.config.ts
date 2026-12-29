import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The website and the backend share one address, so the browser needs no cross-site rules.
  server: { proxy: { "/api": `http://127.0.0.1:${process.env.LOOMIS_PORT ?? 8000}` } },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
