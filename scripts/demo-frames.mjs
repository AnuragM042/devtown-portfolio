// Records a short scripted tour of the game as PNG frames + timings, for the
// README GIF.  node scripts/demo-frames.mjs <out-dir>  then  python3 scripts/make-gif.py <out-dir> docs/demo.gif
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const URL = process.env.URL || "http://localhost:4174/";
const OUT = process.argv[2] || "frames";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
await page.addInitScript(() => localStorage.setItem("devtown-visited", "1"));
await page.goto(URL);
await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
await page.evaluate(() => { document.querySelector(".hint").style.display = "none"; __devtown.teleport(19, 15, 0); });
await page.waitForTimeout(300);

// capture loop
const frames = [];
let recording = true;
const capture = (async () => {
  while (recording) {
    const t = Date.now();
    const file = `${OUT}/f${String(frames.length).padStart(4, "0")}.png`;
    await page.screenshot({ path: file });
    frames.push({ file, t });
  }
})();
const wait = (ms) => page.waitForTimeout(ms);
const until = (fn) => page.waitForFunction(fn, null, { timeout: 15000 });

// the tour
await wait(600);
await page.keyboard.press("m"); await wait(900);                       // open the map
await page.getByRole("button", { name: /Project Lab/ }).click();       // fast travel
await until(() => document.getElementById("panel").open); await wait(2200);
await page.keyboard.press("Escape"); await wait(400);
await page.evaluate(() => __devtown.goTo(24, 21));                     // to the meadow
await until(() => __devtown.player.t >= 1 && __devtown.route.length === 0); await wait(300);
for (let i = 0; i < 30 && !(await page.locator("#talk").isVisible()); i++) {
  const k = i % 4 < 2 ? "ArrowRight" : "ArrowLeft";
  await page.keyboard.down(k); await wait(60); await page.keyboard.up(k);
  await until(() => __devtown.player.t >= 1);
}
await wait(1300); await page.keyboard.press("Space"); await wait(200); await page.keyboard.press("Space"); await wait(1200);
for (let i = 0; i < 8 && (await page.locator("#talk").isVisible()); i++) { await page.keyboard.press("Space"); await wait(120); }
await page.getByRole("button", { name: "Quick view" }).click(); await wait(1800);
recording = false;
await capture;
await browser.close();

const timing = frames.map((f, i) => ({ file: f.file, ms: (frames[i + 1]?.t ?? f.t + 1500) - f.t }));
writeFileSync(`${OUT}/timing.json`, JSON.stringify(timing));
console.log(`${frames.length} frames over ${((frames.at(-1).t - frames[0].t) / 1000).toFixed(1)} s`);
