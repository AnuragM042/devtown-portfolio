import { defineConfig } from "vite";
import * as content from "./src/content.js";
import { renderHead, renderBody } from "./src/render-static.js";

// Writes the portfolio's text and the link-preview tags into index.html at
// build time, from the same content.js the game reads.
const staticContent = {
  name: "static-content",
  transformIndexHtml: (html) =>
    html.replace("<!--head-->", renderHead(content)).replace("<!--static-->", renderBody(content)),
};

// GitHub Pages serves the site from /<repo>/, so the deploy workflow sets
// BASE_PATH. Locally it stays "/".
export default defineConfig({
  base: process.env.BASE_PATH || "/",
  plugins: [staticContent],
  build: { target: "es2020", assetsInlineLimit: 0 },
});
