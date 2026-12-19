import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default {
  plugins: [
    react(),
    VitePWA({
      workbox: {
        importScripts: ["/notification-click.js"],
        globPatterns: ["**/*.{html,css,js,svg,png,woff2}"],
      },
      registerType: "autoUpdate",
      manifest: {
        name: "Orvi",
        short_name: "Orvi",
        theme_color: "#faf9f6",
        background_color: "#faf9f6",
        display: "standalone",
        icons: [192, 512].map((n) => ({
          src: "/icon-" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
};
