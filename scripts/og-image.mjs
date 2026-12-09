// Generates public/og.png, the 1200x630 card shown when the link is shared.
// Uses the real game, framed on the town square, with a title panel on top.
//   npm run build && npm run preview   (in one terminal)
//   node scripts/og-image.mjs          (in another)
import { chromium } from "playwright";
import { profile } from "../src/content.js";

const URL = process.env.URL || "http://localhost:4174/";
const OUT = new globalThis.URL("../public/og.png", import.meta.url).pathname;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.addInitScript(() => localStorage.setItem("devtown-visited", "1"));
await page.goto(URL);
await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
await page.evaluate(({ name, title }) => {
  // freeze a nice scene: player by the fountain, critters around the square
  const set = (c, x, y, face = 0) => Object.assign(c, { x, y, fromX: x, fromY: y, t: 1, run: 0, pause: 1e9, face, area: { x: 0, y: 0, w: 40, h: 30 } });
  const cs = __devtown.critters;
  // Near the map's right edge the camera clamps, so the player sits right of
  // the title card, between Career Tower and Skill Dojo.
  set(cs[0], 28, 11, 0); set(cs[1], 32, 9, 1); set(cs[2], 34, 11, 1); set(cs[4], 29, 12, 0);
  __devtown.teleport(31, 11, 0);
  for (const sel of [".hud", ".hint", "#toast", ".talk", ".pad"]) document.querySelectorAll(sel).forEach((e) => (e.style.display = "none"));
  const card = document.createElement("div");
  card.innerHTML = `
    <div style="font:700 15px var(--mono);letter-spacing:.12em;color:#f4d35e">DEV TOWN · PORTFOLIO</div>
    <div style="font:800 64px/1.05 var(--mono);margin:14px 0 10px">${name}</div>
    <div style="font:700 30px var(--mono);color:#9ad3ff">${title}</div>
    <div style="font:600 21px/1.45 var(--sans);margin-top:22px;opacity:.92">React · Next.js · Node.js<br>Walk into a building to open a page.</div>`;
  Object.assign(card.style, {
    position: "fixed", left: "48px", top: "50%", transform: "translateY(-50%)", zIndex: 50,
    padding: "34px 40px", width: "560px", color: "#fff8e1", background: "rgba(29,32,51,0.92)",
    border: "4px solid #fff8e1", borderRadius: "18px", boxShadow: "0 10px 0 rgba(0,0,0,.3)",
  });
  document.body.append(card);
}, { name: profile.name, title: profile.title });
await page.waitForTimeout(400);
await page.screenshot({ path: OUT });
await browser.close();
console.log("wrote", OUT);
