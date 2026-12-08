import { defineConfig } from "vite";

// GitHub Pages serves the site from /<repo>/, so the deploy workflow sets
// BASE_PATH. Locally it stays "/".
export default defineConfig({
  base: process.env.BASE_PATH || "/",
  build: { target: "es2020", assetsInlineLimit: 0 },
});
