// End-to-end check of every interaction in Dev Town, plus a throttled load
// measurement. Run against the production build:
//   npm run build && npm run preview   (in one terminal)
//   npm test                           (in another)
// URL defaults to the preview port; override with URL=... npm test
import { chromium, devices } from "playwright";

const URL = process.env.URL || "http://localhost:4174/";
const SHOTS = process.env.SHOTS || null;
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};
const shot = (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });

const browser = await chromium.launch();

// Helpers that work in any context
const pos = (page) => page.evaluate(() => ({ x: __devtown.player.x, y: __devtown.player.y, dir: __devtown.player.dir }));
const settle = (page) => page.waitForFunction(() => __devtown.player.t >= 1 && __devtown.route.length === 0);
const place = (page, x, y, dir = 0) => page.evaluate(([x, y, dir]) => __devtown.teleport(x, y, dir), [x, y, dir]);
const press = async (page, key, n = 1) => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.down(key);
    await page.waitForTimeout(60);
    await page.keyboard.up(key);
    await settle(page);
  }
};
const talkText = (page) => page.locator("#talk-text").innerText();
const talkOpen = (page) => page.locator("#talk").isVisible();
const panelTitle = (page) => page.locator("#panel-title").innerText();
const panelOpen = (page) => page.evaluate(() => document.getElementById("panel").open);
async function finishTalk(page, key = "Space") {
  for (let i = 0; i < 12 && (await talkOpen(page)); i++) {
    await page.keyboard.press(key);
    await page.waitForTimeout(120);
  }
}
// screen position (CSS px) of the centre of a world tile
const tileToScreen = (page, x, y) =>
  page.evaluate(([x, y]) => {
    const c = document.getElementById("game");
    const r = c.getBoundingClientRect();
    const dpr = c.width / r.width;
    const { scale, camX, camY } = __devtown.view;
    return { x: r.left + ((x * 16 + 8 - camX) * scale) / dpr, y: r.top + ((y * 16 + 8 - camY) * scale) / dpr };
  }, [x, y]);

// ======================================================================
// DESKTOP
// ======================================================================
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  const external = [];
  await ctx.route((u) => !u.href.startsWith(URL) && !u.href.startsWith("http://localhost"), (r) => { external.push(r.request().url()); r.abort(); });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.goto(URL);
  await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
  check("Game boots", true);

  // First-visit welcome
  await page.locator("#talk").waitFor({ state: "visible", timeout: 3000 });
  check("Welcome dialog on first visit", (await page.locator("#talk-name").innerText()) === "Guide");
  await shot(page, "game-desktop-welcome");
  await page.keyboard.press("Space"); // completes typewriter
  await page.waitForTimeout(80);
  const firstPage = await talkText(page);
  await page.keyboard.press("Space");
  await page.waitForTimeout(80);
  check("Space advances dialog", (await talkText(page)) !== firstPage);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(80);
  await page.locator("#talk").click(); // mouse click also advances
  await finishTalk(page);
  check("Dialog closes after last page", !(await talkOpen(page)));
  const before = await pos(page);
  await press(page, "ArrowDown");
  check("Movement locked while talking, then free after", (await pos(page)).y === before.y + 1);

  // Movement
  await place(page, 19, 15);
  await press(page, "ArrowRight"); await press(page, "ArrowLeft");
  check("Arrow keys move (right then left)", (await pos(page)).x === 19);
  await press(page, "d"); await press(page, "a"); await press(page, "s"); await press(page, "w");
  const p1 = await pos(page);
  check("WASD moves", p1.x === 19 && p1.y === 15, JSON.stringify(p1));
  await press(page, "ArrowUp"); await press(page, "ArrowUp");
  const p2 = await pos(page);
  check("Fountain blocks movement (collision)", p2.y === 14 && p2.dir === 1, JSON.stringify(p2));
  // hold a key: continuous walk
  await place(page, 3, 18);
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(700);
  await page.keyboard.up("ArrowRight");
  await settle(page);
  const held = (await pos(page)).x - 3;
  check("Holding a key walks continuously", held >= 3, `${held} tiles in 0.7s`);
  // border trees
  await place(page, 2, 18);
  await press(page, "ArrowLeft", 2);
  check("Map edge is solid", (await pos(page)).x === 2);

  // NPC: guide at (22,14), stand at (21,14) facing right
  await place(page, 21, 14, 2);
  await page.waitForTimeout(50);
  await page.keyboard.press("Space");
  await page.waitForTimeout(100);
  check("Talk to NPC (Guide)", (await talkOpen(page)) && (await page.locator("#talk-name").innerText()) === "Guide");
  const guideDir = await page.evaluate(() => __devtown.npcs[0].dir);
  check("NPC turns to face the player", guideDir === 3, `dir=${guideDir}`);
  await finishTalk(page);

  // NPC: past self
  await place(page, 6, 22, 0);
  await page.keyboard.press("e");
  await page.waitForTimeout(100);
  check("Talk to 'Anurag (2024)' with E key", (await page.locator("#talk-name").innerText()).includes("2024"));
  await finishTalk(page);

  // Sign at (17,10): stand on (17,11) facing up
  await place(page, 17, 11, 1);
  await page.keyboard.press("Space");
  await page.waitForTimeout(60);
  await page.keyboard.press("Space");
  check("Read a sign", (await talkText(page)).includes("DEV TOWN"), await talkText(page));
  await finishTalk(page);

  // Walk into a door by keyboard: Home door (7,6), stand at (7,7)
  await place(page, 7, 7, 1);
  await press(page, "ArrowUp");
  await page.waitForTimeout(150);
  check("Walking into Home door opens About", (await panelOpen(page)) && (await panelTitle(page)).includes("About"));
  check("URL hash follows the open page", page.url().endsWith("#about"), page.url());
  const focusIn = await page.evaluate(() => !!document.activeElement?.closest("dialog"));
  check("Focus moves into the panel", focusIn);
  await shot(page, "game-desktop-about");
  // resume download
  const resumeLink = page.locator("#panel").getByRole("link", { name: "Download résumé" });
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 5000 }).catch(() => null), resumeLink.click()]);
  check("Résumé downloads as Anurag_Mishra_Resume.pdf", !!dl && dl.suggestedFilename() === "Anurag_Mishra_Resume.pdf", dl ? dl.suggestedFilename() : "");
  const img = await page.locator(".avatar").evaluate((i) => i.complete && i.naturalWidth > 0);
  check("Profile photo loads (lazy, only when About opens)", img);
  // "Contact me" button jumps panels
  await page.getByRole("button", { name: "Contact me" }).click();
  check("'Contact me' switches to the Contact page", (await panelTitle(page)).includes("Contact"));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  const out = await pos(page);
  check("Escape closes panel and player steps out of the door", !(await panelOpen(page)) && out.y === 7 && out.dir === 0, JSON.stringify(out));
  check("URL hash cleared on close", !page.url().includes("#"));
  check("Focus returns to the game", await page.evaluate(() => document.activeElement?.id === "game"));

  // Map fast-travel to each building
  const expectTitles = { "Home": "About", "Career Tower": "Experience", "Project Lab": "Project Lab", "Skill Dojo": "Skill Dojo", "Post Office": "Contact" };
  let closeMode = 0;
  for (const [placeName, title] of Object.entries(expectTitles)) {
    await place(page, 19, 15);
    await page.keyboard.press("m");
    const mapOk = await page.evaluate(() => document.getElementById("map").open);
    await page.getByRole("button", { name: new RegExp(placeName) }).click();
    await page.waitForFunction(() => document.getElementById("panel").open, null, { timeout: 8000 }).catch(() => {});
    const ok = mapOk && (await panelOpen(page)) && (await panelTitle(page)).includes(title);
    check(`Map → ${placeName}: walks there and opens "${title}"`, ok, ok ? "" : await panelTitle(page).catch(() => "no panel"));
    await shot(page, `game-desktop-${placeName.toLowerCase().replace(/ /g, "-")}`);

    if (placeName === "Project Lab") {
      const links = await page.locator("#panel-body a").evaluateAll((as) => as.map((a) => ({ href: a.href, target: a.target, rel: a.rel })));
      check("Projects: links are real <a> with target=_blank rel=noopener", links.length >= 1 && links.every((l) => l.target === "_blank" && l.rel.includes("noopener")), `${links.length} links`);
      const popup = page.waitForEvent("popup", { timeout: 3000 }).catch(() => null);
      await page.locator("#panel-body a").first().click();
      check("Projects: Live demo opens a new tab", !!(await popup));
    }
    if (placeName === "Post Office") {
      const hrefs = await page.locator("#panel-body a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      check("Contact: email, LinkedIn, GitHub present", hrefs.some((h) => h.startsWith("mailto:")) && hrefs.some((h) => h.includes("linkedin")) && hrefs.some((h) => h.includes("github")));
      check("Contact: WhatsApp link has a country code", hrefs.some((h) => /wa\.me\/91\d{10}$/.test(h)));
      await page.getByRole("button", { name: "Copy email" }).click();
      await page.waitForTimeout(100);
      check("Contact: Copy email works", (await page.getByRole("button", { name: /Copied/ }).count()) === 1);
    }
    // rotate through the three ways of closing
    if (closeMode % 3 === 0) await page.keyboard.press("Escape");
    else if (closeMode % 3 === 1) await page.locator("#panel .panel-close").click();
    else await page.mouse.click(8, 450); // outside the dialog box = backdrop
    await page.waitForTimeout(150);
    check(`  closes via ${["Escape", "✕ button", "backdrop click"][closeMode % 3]}`, !(await panelOpen(page)));
    closeMode++;
  }

  // Map closes with Escape without travelling
  await place(page, 19, 15);
  await page.getByRole("button", { name: "Map" }).click();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  check("Map closes with Escape", !(await page.evaluate(() => document.getElementById("map").open)) && (await pos(page)).y === 15);

  // Click on the world to walk: click the Skill Dojo roof
  await place(page, 19, 15);
  await page.waitForTimeout(50);
  const dojo = await tileToScreen(page, 29, 14);
  await page.mouse.click(dojo.x, dojo.y);
  await page.waitForFunction(() => document.getElementById("panel").open, null, { timeout: 8000 }).catch(() => {});
  check("Click a building → walk to its door → open it", (await panelTitle(page)).includes("Skill Dojo"));
  await page.keyboard.press("Escape");
  // Click a grass tile
  await place(page, 19, 15);
  await page.waitForTimeout(50);
  const target = await tileToScreen(page, 16, 17);
  await page.mouse.click(target.x, target.y);
  await settle(page);
  const pc = await pos(page);
  check("Click a tile → walk to it (pathfinding)", pc.x === 16 && pc.y === 17, JSON.stringify(pc));
  // Click an NPC → walk next to them and talk
  const guide = await tileToScreen(page, 22, 14);
  await page.mouse.click(guide.x, guide.y);
  await page.waitForFunction(() => !document.getElementById("talk").hidden, null, { timeout: 8000 }).catch(() => {});
  check("Click an NPC → walk up and talk", (await talkOpen(page)) && (await page.locator("#talk-name").innerText()) === "Guide");
  await finishTalk(page);

  // Bug Meadow random encounter
  await place(page, 26, 22);
  let met = false;
  for (let i = 0; i < 40 && !met; i++) {
    await press(page, i % 2 ? "ArrowLeft" : "ArrowRight");
    met = await talkOpen(page);
  }
  await page.waitForTimeout(150); // let the typewriter print
  check("Tall grass: wild bug encounter", met && (await talkText(page)).length > 0, met ? "" : JSON.stringify(await pos(page)));
  await page.keyboard.press("Space"); await page.waitForTimeout(80);
  await shot(page, "game-desktop-bug");
  await finishTalk(page);

  // Critters: they run around on their own
  const c0 = await page.evaluate(() => __devtown.critters.map((c) => `${c.x},${c.y}`).join(" "));
  await page.waitForTimeout(3000);
  const c1 = await page.evaluate(() => __devtown.critters.map((c) => `${c.x},${c.y}`).join(" "));
  const movedCount = c0.split(" ").filter((p, i) => p !== c1.split(" ")[i]).length;
  check("Critters run around by themselves", movedCount >= 2, `${movedCount}/6 moved in 3s`);
  const inBounds = await page.evaluate(() => __devtown.critters.every((c) => c.x >= c.area.x && c.y >= c.area.y && c.x < c.area.x + c.area.w && c.y < c.area.y + c.area.h));
  check("Critters stay inside their own area", inBounds);
  // freeze one, stand two tiles away and click it
  const ct = await page.evaluate(() => {
    const c = __devtown.critters[4]; // sproutle in the garden
    Object.assign(c, { x: 6, y: 24, fromX: 6, fromY: 24, t: 1, run: 0, pause: 1e9 });
    __devtown.teleport(8, 24);
    return { x: c.x, y: c.y };
  });
  const cs = await tileToScreen(page, ct.x, ct.y);
  await page.mouse.click(cs.x, cs.y);
  await page.waitForTimeout(150);
  check("Click a critter → it introduces itself", (await talkOpen(page)) && (await page.locator("#talk-name").innerText()) === "Sproutle");
  await finishTalk(page);
  // Space while facing one
  await page.evaluate(() => {
    const c = __devtown.critters[4];
    Object.assign(c, { x: 6, y: 24, fromX: 6, fromY: 24, t: 1, run: 0, pause: 1e9 });
    __devtown.teleport(7, 24, 3);
  });
  await page.keyboard.press("Space");
  await page.waitForTimeout(150);
  check("Face a critter + Space → talk", (await page.locator("#talk-name").innerText()) === "Sproutle");
  await shot(page, "game-desktop-critter");
  await finishTalk(page);
  // walking up to one makes it bolt
  await page.evaluate(() => {
    const c = __devtown.critters[0];
    Object.assign(c, { x: 17, y: 16, fromX: 17, fromY: 16, t: 1, run: 0, pause: 0 });
    __devtown.teleport(16, 16, 2);
  });
  await page.waitForTimeout(700);
  const fled = await page.evaluate(() => { const c = __devtown.critters[0]; return Math.abs(c.x - 16) + Math.abs(c.y - 16); });
  check("Critters run away when you get close", fled >= 2, `distance now ${fled}`);

  // Quick view: button, Q key, skip link
  await page.getByRole("button", { name: "Quick view" }).click();
  const secs = await page.locator("#panel-body section").count();
  check("Quick view shows all 5 sections", secs === 5, `${secs}`);
  const resumeBtns = await page.locator("#panel-body a[download]").count();
  check("Quick view has exactly one Download résumé button", resumeBtns === 1, `${resumeBtns}`);
  const projNames = await page.locator("#sec-projects h3").allInnerTexts();
  check("Projects list no longer has Star Mercs or Movie-Dex", !projNames.some((n) => /Star Mercs|Movie-Dex/.test(n)), projNames.join(", "));
  await shot(page, "game-desktop-quick");
  await page.keyboard.press("Escape");
  await page.keyboard.press("q");
  check("Q key opens Quick view", (await panelTitle(page)) === "Quick view");
  await page.keyboard.press("Escape");
  await page.locator("#game").focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  const skipFocused = await page.evaluate(() => document.activeElement?.id);
  await page.locator("#skip").focus();
  await page.keyboard.press("Enter");
  check("Keyboard 'Skip the game' link opens Quick view", (await panelTitle(page)) === "Quick view", `focused ${skipFocused}`);
  await page.keyboard.press("Escape");

  // TODO placeholders are visibly flagged
  await page.keyboard.press("q");
  const todos = await page.locator("#panel-body .todo").count();
  check("No unfilled TODO placeholders left", todos === 0, `${todos} placeholders still to fill in content.js`);
  const qv = await page.locator("#panel-body").innerText();
  check("Site text names no Vernost clients (confidentiality)", !/axis|cura[cç]ao|disney/i.test(qv));
  await page.keyboard.press("Escape");

  check("No console / page errors (desktop)", errors.length === 0, errors.join(" | "));
  // the only external traffic allowed is the project link the test itself clicked
  const stray = external.filter((u) => !u.startsWith("https://chromewebstore.google.com") && !u.startsWith(URL));
  check("No external requests during play (no fonts, trackers or CDNs)", stray.length === 0, stray.join(", "));
  await ctx.close();
}

// ======================================================================
// SEARCH ENGINES, LINK PREVIEWS, NO-JAVASCRIPT
// ======================================================================
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const raw = await (await page.request.get(URL)).text(); // what a crawler downloads
  check("Raw HTML (before JS) contains the real content", ["Anurag Mishra", "Software Engineer", "Vernost Tech Ventures", "Apply Assistant", "Special Recognition Award", "Bhavans College"].every((t) => raw.includes(t)));
  check("Raw HTML names no clients", !/axis|cura[cç]ao|disney/i.test(raw));
  const og = raw.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  check("og:image is an absolute URL", /^https:\/\//.test(og || ""), og);
  const ogLocal = await page.request.get(new globalThis.URL("og.png", URL).href);
  check("Preview image og.png is served (1200x630 PNG)", ogLocal.ok() && ogLocal.headers()["content-type"].includes("image/png"));
  check("Twitter/LinkedIn large-card tags present", raw.includes('name="twitter:card" content="summary_large_image"') && raw.includes('property="og:title"') && raw.includes('rel="canonical"'));
  const ld = JSON.parse(raw.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1] || "{}");
  check("Structured data: schema.org Person", ld["@type"] === "Person" && ld.name === "Anurag Mishra" && ld.sameAs?.length === 2, ld.jobTitle);

  // JS on: page version is present but visually hidden and out of the Tab order
  await page.goto(URL);
  await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
  const st = await page.evaluate(() => {
    const m = document.getElementById("static"), r = m.getBoundingClientRect();
    return { w: r.width, h: r.height, text: m.textContent.length, tabbable: [...m.querySelectorAll("a")].filter((a) => a.tabIndex >= 0).length };
  });
  check("With JS: page version hidden (1px) but in the DOM for screen readers", st.w <= 1 && st.h <= 1 && st.text > 1000, JSON.stringify(st));
  check("With JS: page-version links are out of the Tab order", st.tabbable === 0);
  await ctx.close();

  // JS off: page version IS the site
  const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const p2 = await nojs.newPage();
  await p2.goto(URL);
  const v = await p2.evaluate(() => ({
    h1: document.querySelector("#static h1")?.getBoundingClientRect().height || 0,
    canvas: getComputedStyle(document.getElementById("game")).display,
    scrolls: document.documentElement.scrollHeight > innerHeight,
    resume: document.querySelector('#static a[href$="resume.pdf"]')?.href,
  }));
  check("Without JS: readable page, game hidden, page scrolls", v.h1 > 0 && v.canvas === "none" && v.scrolls, JSON.stringify(v));
  const res = await p2.request.get(v.resume);
  check("Without JS: résumé link works", res.ok() && res.headers()["content-type"].includes("pdf"));
  await shot(p2, "nojs");
  await nojs.close();
}

// ======================================================================
// DEEP LINKS + RETURN VISIT
// ======================================================================
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await page.goto(URL + "#projects");
  await page.waitForFunction(() => document.getElementById("panel").open);
  check("Deep link /#projects opens Project Lab directly", (await panelTitle(page)).includes("Project Lab"));
  check("Deep link skips the welcome dialog", !(await talkOpen(page)));
  await page.keyboard.press("Escape");
  const p = await pos(page);
  check("…and closing leaves you outside the Lab", p.x === 7 && p.y === 17, JSON.stringify(p));
  await page.goto(URL + "#all"); // same document: only the hash changes
  await page.waitForFunction(() => document.getElementById("panel").open, null, { timeout: 3000 }).catch(() => {});
  check("Hash change while open (/#projects → /#all) opens Quick view", (await panelOpen(page)) && (await panelTitle(page)) === "Quick view");
  await page.keyboard.press("Escape");
  const fresh = await ctx.newPage();
  await fresh.goto("about:blank");
  await fresh.evaluate(() => 0);
  await page.goto(URL + "?first");
  await page.locator("#talk").waitFor({ state: "visible", timeout: 3000 }).catch(() => {});
  check("First plain visit: welcome shows", await talkOpen(page));
  await page.goto(URL + "?again");
  await page.waitForTimeout(800);
  check("Return visit: no repeat welcome", !(await talkOpen(page)));
  await ctx.close();
}

// ======================================================================
// DAY / NIGHT
// ======================================================================
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });
  await ctx.addInitScript(() => localStorage.setItem("devtown-visited", "1"));
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  const label = () => page.locator("#btn-theme").getAttribute("aria-label");
  const settled = (t) => page.waitForFunction((t) => __devtown.nightT === t, t, { timeout: 3000 }).then(() => true, () => false);
  // mean brightness of the middle of the canvas, 0–255
  const brightness = () => page.evaluate(() => {
    const c = document.getElementById("game");
    const d = c.getContext("2d").getImageData(c.width / 4, c.height / 4, c.width / 2, c.height / 2).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
    return sum / (d.length / 4);
  });

  await page.goto(URL);
  await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
  check("Dark browser: first visit is night", (await theme()) === "dark" && (await settled(1)));
  check("Night: button offers day", (await label()) === "Switch to day");
  const night = await brightness();
  await shot(page, "game-night");

  await page.emulateMedia({ colorScheme: "light" });
  const followed = await page.waitForFunction(() => document.documentElement.dataset.theme === "light", null, { timeout: 2000 }).then(() => true, () => false);
  check("Follows a live browser change while nothing is saved", followed && (await settled(0)));
  const day = await brightness();
  check("Night is visibly darker than day", night < day * 0.7, `night ${night.toFixed(0)} vs day ${day.toFixed(0)}`);

  await page.locator("#btn-theme").click();
  check("Button switches to night", (await theme()) === "dark" && (await label()) === "Switch to day" && (await settled(1)));
  check("Switching says so", (await page.locator("#toast").innerText()).includes("Night"));
  await page.locator("#game").focus();
  await page.keyboard.press("t");
  check("T key switches back to day", (await theme()) === "light" && (await settled(0)));

  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForTimeout(100);
  check("A saved choice beats the browser", (await theme()) === "light");
  await page.reload();
  await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
  check("Saved choice survives a reload", (await theme()) === "light" && (await settled(0)));

  await page.locator("#btn-theme").click();
  await page.keyboard.press("q");
  await page.locator("#panel").waitFor({ state: "visible" });
  await settled(1);
  await page.waitForTimeout(250); // let the panel's pop-in finish before the screenshot
  const colors = await page.locator("#panel").evaluate((d) => ({ bg: getComputedStyle(d).backgroundColor, fg: getComputedStyle(d).color }));
  check("Night panels are dark with light text", colors.bg === "rgb(35, 40, 66)" && colors.fg === "rgb(236, 230, 210)", JSON.stringify(colors));
  await shot(page, "panel-night");
  check("Day/night: no console / page errors", errors.length === 0, errors.join(" | "));
  await ctx.close();

  // Set before first paint by index.html, so it holds with no module JS at all.
  const bare = await browser.newContext({ colorScheme: "dark" });
  await bare.route(/\.js(\?|$)/, (r) => r.abort());
  const p2 = await bare.newPage();
  await p2.goto(URL);
  check("Theme is set before the game script loads (no flash)", (await p2.evaluate(() => document.documentElement.dataset.theme)) === "dark");
  await bare.close();
}

// ======================================================================
// MOBILE (touch)
// ======================================================================
for (const dev of ["iPhone 12", "Pixel 7", "iPhone 12 landscape"]) {
  const ctx = await browser.newContext({ ...devices[dev] });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(URL);
  await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
  await page.locator("#talk").waitFor({ state: "visible" });
  // A button advances dialog
  for (let i = 0; i < 12 && (await talkOpen(page)); i++) { await page.locator("#btn-a").tap(); await page.waitForTimeout(100); }
  check(`${dev}: A button advances and closes dialog`, !(await talkOpen(page)));
  check(`${dev}: touch pad shown, keyboard hint hidden`, (await page.locator(".dpad").isVisible()) && !(await page.locator(".hint").isVisible()));
  const truncated = await page.locator(".btn-hud").evaluateAll((bs) => bs.filter((b) => b.scrollWidth > b.clientWidth).length);
  check(`${dev}: HUD buttons not truncated`, truncated === 0);
  const who = await page.evaluate(() => {
    const n = document.querySelector(".who-name").getBoundingClientRect(), t = document.querySelector(".who-title").getBoundingClientRect();
    const cut = [".who-name", ".who-title"].some((s) => { const e = document.querySelector(s); return e.scrollWidth > e.clientWidth + 1; });
    return { below: t.top >= n.bottom - 1, cut, text: document.getElementById("who").innerText };
  });
  if (devices[dev].viewport.width <= 600) check(`${dev}: name on top, "Software Engineer" below, nothing cut off`, who.below && !who.cut && /Anurag Mishra\s+Software Engineer/.test(who.text), JSON.stringify(who));

  // hold d-pad
  await place(page, 3, 18);
  const cdp = await ctx.newCDPSession(page);
  const r = await page.locator(".dpad .right").boundingBox();
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }] });
  await page.waitForTimeout(600);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await settle(page);
  const moved = (await pos(page)).x - 3;
  check(`${dev}: holding the d-pad walks`, moved >= 2, `${moved} tiles`);
  const scrollY = await page.evaluate(() => scrollY);
  check(`${dev}: page does not scroll`, scrollY === 0);

  // tap a building (start close enough that it is on screen in landscape too)
  await place(page, 19, 20);
  await page.waitForTimeout(50);
  const t = await tileToScreen(page, 18, 23);
  await page.touchscreen.tap(t.x, t.y);
  await page.waitForFunction(() => document.getElementById("panel").open, null, { timeout: 8000 }).catch(() => {});
  check(`${dev}: tap Post Office → walk → Contact opens`, (await panelOpen(page)) && (await panelTitle(page)).includes("Contact"));
  const fits = await page.locator("#panel").evaluate((d) => { const b = d.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight; });
  check(`${dev}: panel fits the screen`, fits);
  await shot(page, `game-${dev.replace(/ /g, "-")}-contact`);
  await page.locator("#panel .panel-close").tap();
  await page.waitForTimeout(100);
  check(`${dev}: ✕ closes panel`, !(await panelOpen(page)));
  await shot(page, `game-${dev.replace(/ /g, "-")}-town`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  check(`${dev}: no horizontal overflow`, !overflow);
  check(`${dev}: no console / page errors`, errors.length === 0, errors.join(" | "));
  await ctx.close();
}

// ======================================================================
// LOAD PERFORMANCE — same throttling as the old-site audit
// ======================================================================
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  let bytes = 0, reqs = 0;
  cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; reqs++; });
  const t0 = Date.now();
  await page.goto(URL);
  await page.waitForFunction(() => document.documentElement.classList.contains("ready"), null, { timeout: 30000 });
  const ready = Date.now() - t0;
  const fcp = await page.evaluate(() => performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1);
  await page.waitForTimeout(500);
  console.log(`\nPERF (slow 4G + 4x CPU, mobile): FCP ${Math.round(fcp)} ms, playable at ${ready} ms, ${reqs} requests, ${(bytes / 1024).toFixed(0)} KB transferred`);
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
