import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "dev-html",
      apply: "serve",
      transformIndexHtml(html) {
        return html.replace(/<meta http-equiv=[^>]+>/, "");
      },
    },
    react(),
    VitePWA({
      registerType: "prompt",
      workbox: {
        globPatterns: ["**/*.{js,html,css,woff2,webp,png,svg}"],
        navigateFallback: "index.html",
      },
      manifest: {
        name: "MotorOS • Garagem pessoal",
        short_name: "MotorOS",
        lang: "pt-BR",
        theme_color: "#0b0d10",
        background_color: "#0b0d10",
        display: "standalone",
        scope: "./",
        start_url: "./",
        icons: [192, 512].map((n) => ({
          src: n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
});
