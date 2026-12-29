import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The website and the backend share one address, so the browser needs no cross-site rules.
  server: {
    proxy: {
      "/api": {
        target: `http://127.0.0.1:${process.env.LOOMIS_PORT ?? 8000}`,
        // Vite answers 500 when nothing is behind it, which looks like a bug in the backend. Say 502 instead.
        configure: (proxy) => proxy.on("error", (_error, _request, response) => {
          if ("writeHead" in response && !response.headersSent) response.writeHead(502).end();
        }),
      },
    },
  },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
