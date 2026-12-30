import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  server: { proxy: { "/v1": "http://localhost:9000" } },
  preview: { proxy: { "/v1": "http://localhost:9000" } },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Cortes Programados",
        short_name: "Cortes",
        description: "Cortes de luz programados en la República Dominicana",
        lang: "es-DO",
        display: "standalone",
        start_url: "/",
        theme_color: "#022734",
        background_color: "#f6f7f8",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Keep the last schedule readable without internet, which is common
        // during the outage itself.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/v1/"),
            handler: "NetworkFirst",
            options: { cacheName: "api", networkTimeoutSeconds: 8, expiration: { maxEntries: 20 } },
          },
        ],
      },
    }),
  ],
});
