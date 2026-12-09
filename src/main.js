import "./style.css";
import { T, buildCharacterSheet, buildCritterSheet, PALETTES } from "./art.js";
import {
  W, H, BUILDINGS, NPCS, SPAWN, renderWorld, isBlocked, findPath,
  doorAt, signAt, isTall, zoneAt, buildingAt, inBounds, CRITTERS, CRITTER_INFO,
  NIGHT, renderNightMask, lightPool,
} from "./world.js";
import { isNight, onTheme, toggleTheme } from "./theme.js";
import { profile } from "./content.js";
import {
  openPanel, panelOpen, say, advance, talking, showToast, openMap, mapOpen, SECTIONS,
} from "./ui.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d", { alpha: false });
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelector(".who-name").textContent = profile.name;
document.querySelector(".who-title").textContent = profile.title;

// ------------------------------------------------------------------ state --

const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0]]; // down up right left
const KEY_DIR = {
  ArrowDown: 0, s: 0, S: 0, ArrowUp: 1, w: 1, W: 1,
  ArrowRight: 2, d: 2, D: 2, ArrowLeft: 3, a: 3, A: 3,
};
const STEP_MS = 150;
const RUN_MS = 95;

const worldFrames = { day: [renderWorld(0), renderWorld(1)], night: null };
let waterFrame = 0;

// ------------------------------------------------------------ day / night --

// 0 = full day, 1 = full night. Eases towards the theme over NIGHT_MS, so
// pressing the button feels like dusk falling rather than a light switch.
const NIGHT_MS = 700;
let nightT = isNight() ? 1 : 0;
let nightMask = null; // the darkness with the fixed lights cut out
let nightLayer = null; // per-frame copy with the player's glow added

function ensureNight() {
  worldFrames.night ??= [renderWorld(0, true), renderWorld(1, true)];
  nightMask ??= renderNightMask();
  if (!nightLayer) {
    nightLayer = document.createElement("canvas");
    nightLayer.width = nightMask.width;
    nightLayer.height = nightMask.height;
  }
}
if (nightT) ensureNight();

const player = {
  x: SPAWN.x, y: SPAWN.y, dir: SPAWN.dir,
  fromX: SPAWN.x, fromY: SPAWN.y, t: 1, stepMs: STEP_MS, foot: 0,
  sheet: buildCharacterSheet(PALETTES.player),
};
const npcs = NPCS.map((n) => ({ ...n, sheet: buildCharacterSheet(PALETTES[n.palette]), home: n.dir }));

// ---------------------------------------------------------------- critters --

const critterSheets = {};
const critters = CRITTERS.map((c) => {
  critterSheets[c.kind] ??= buildCritterSheet(c.kind);
  return {
    ...c, fromX: c.x, fromY: c.y, t: 1, stepMs: 140, face: Math.random() < 0.5 ? 0 : 1,
    dx: 0, dy: 0, run: 0, pause: 300 + Math.random() * 1500, hop: 0,
  };
});
const critterAt = (x, y) => critters.find((c) => c.x === x && c.y === y);
const near = (c, d) => Math.abs(c.x - player.x) + Math.abs(c.y - player.y) <= d;

function critterFree(c, x, y) {
  const a = c.area;
  if (x < a.x || y < a.y || x >= a.x + a.w || y >= a.y + a.h) return false;
  if (isBlocked(x, y, npcs) || doorAt(x, y)) return false;
  if ((x === player.x && y === player.y) || critters.some((o) => o !== c && o.x === x && o.y === y)) return false;
  return true;
}

function planCritter(c) {
  if (near(c, 2)) {
    // too close: bolt away from the player
    const away = DIRS.filter(([dx, dy]) => Math.abs(c.x + dx - player.x) + Math.abs(c.y + dy - player.y) > Math.abs(c.x - player.x) + Math.abs(c.y - player.y));
    const [dx, dy] = away[Math.floor(Math.random() * away.length)] || [0, 0];
    Object.assign(c, { dx, dy, run: 3, stepMs: 85 });
    return;
  }
  if (Math.random() < 0.35) {
    c.pause = 500 + Math.random() * 1800;
    if (Math.random() < 0.5) c.hop = 1; // a little idle hop
    return;
  }
  const [dx, dy] = DIRS[Math.floor(Math.random() * 4)];
  Object.assign(c, { dx, dy, run: 1 + Math.floor(Math.random() * 5), stepMs: 110 + Math.random() * 60 });
}

function updateCritters(dt) {
  let moving = false;
  for (const c of critters) {
    if (c.t < 1) {
      c.t = Math.min(1, c.t + dt / c.stepMs);
      moving = true;
      continue;
    }
    if (c.hop > 0) { c.hop = Math.max(0, c.hop - dt / 260); moving = true; }
    if (c.pause > 0) {
      c.pause -= dt;
      // stay put while being talked to; otherwise startle if the player walks right up
      if (talking() || !near(c, 1)) continue;
      c.pause = 0;
    }
    if (c.run <= 0) { planCritter(c); continue; }
    const nx = c.x + c.dx, ny = c.y + c.dy;
    if (!critterFree(c, nx, ny)) { c.run = 0; c.pause = 200 + Math.random() * 600; continue; }
    if (c.dx) c.face = c.dx > 0 ? 0 : 1;
    Object.assign(c, { fromX: c.x, fromY: c.y, x: nx, y: ny, t: 0, run: c.run - 1 });
    moving = true;
  }
  return moving;
}

function talkToCritter(c) {
  const info = CRITTER_INFO[c.kind];
  c.run = 0;
  c.pause = 4000;
  c.hop = 1;
  say(info.name, info.lines);
}

const held = []; // direction stack, most recent last
let route = []; // auto-walk queue
let routeDone = null;
let dirty = true;
let lastZone = null;
let grassSteps = 0;

const busy = () => talking() || panelOpen() || mapOpen();

// --------------------------------------------------------------- movement --

function tryStep(dir, stepMs = STEP_MS) {
  player.dir = dir;
  const [dx, dy] = DIRS[dir];
  const nx = player.x + dx, ny = player.y + dy;
  dirty = true;
  if (isBlocked(nx, ny, npcs)) return false;
  player.fromX = player.x; player.fromY = player.y;
  player.x = nx; player.y = ny;
  player.t = 0;
  player.stepMs = stepMs;
  player.foot ^= 1;
  return true;
}

function arrived() {
  const door = doorAt(player.x, player.y);
  if (door) return enterBuilding(door);

  const zone = zoneAt(player.x, player.y);
  if (zone !== lastZone) {
    if (zone) showToast(zone.name);
    lastZone = zone;
  }

  if (isTall(player.x, player.y) && !route.length) {
    // odds rise with every step, so an encounter always comes within ~12
    grassSteps++;
    if (grassSteps > 2 && Math.random() < 0.1 * (grassSteps - 2)) {
      grassSteps = 0;
      held.length = 0;
      return wildBug();
    }
  }

  if (route.length) {
    const next = route.shift();
    const dir = DIRS.findIndex(([dx, dy]) => player.x + dx === next.x && player.y + dy === next.y);
    if (dir < 0 || !tryStep(dir, RUN_MS)) cancelRoute();
    return;
  }
  if (routeDone) {
    const cb = routeDone;
    routeDone = null;
    cb();
  }
}

function cancelRoute() {
  route = [];
  routeDone = null;
}

function enterBuilding(b) {
  cancelRoute();
  held.length = 0;
  history.replaceState(null, "", `#${b.id}`);
  openPanel(b.id, () => {
    history.replaceState(null, "", location.pathname);
    // step back out of the doorway, facing the street
    player.y = b.door.y + 1;
    player.fromX = player.x; player.fromY = player.y;
    player.dir = 0;
    player.t = 1;
    dirty = true;
    canvas.focus({ preventScroll: true });
  });
}

const BUGS = ["Undefined Is Not A Function", "CORS Error", "Hydration Mismatch", "Infinite Re-render",
  "Off-By-One", "Memory Leak", "Flaky Test", "z-index: 9999", "Merge Conflict"];
const FIXES = ["console.log", "git bisect", "a unit test", "React DevTools", "a code review",
  "the Network tab", "rubber-duck debugging", "a good night's sleep"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function wildBug() {
  const bug = pick(BUGS);
  say("", [`A wild ${bug} appeared!`, `${profile.name.split(" ")[0]} used ${pick(FIXES)}!`, `Critical fix! The ${bug} was squashed.`]);
}

// --------------------------------------------------------------- interact --

function facingTile() {
  const [dx, dy] = DIRS[player.dir];
  return { x: player.x + dx, y: player.y + dy };
}

function interact() {
  if (talking()) return advance();
  if (busy() || player.t < 1) return;
  const { x, y } = facingTile();
  const npc = npcs.find((n) => n.x === x && n.y === y);
  if (npc) {
    npc.dir = [1, 0, 3, 2][player.dir];
    dirty = true;
    return say(npc.name, npc.lines, () => { npc.dir = npc.home; dirty = true; });
  }
  const sign = signAt(x, y);
  if (sign) return say("", sign.text);
  const critter = critterAt(x, y);
  if (critter) return talkToCritter(critter);
  const b = inBounds(x, y) && buildingAt[y][x];
  if (b) return say("", [`${b.name}: ${b.sub}.`, "The door is at the front."]);
}

// Walk to a building door, a person, a sign or a plain tile.
function goTo(tx, ty) {
  if (busy()) return;
  held.length = 0;
  let goal = { x: tx, y: ty };
  let then = null;
  const b = inBounds(tx, ty) && buildingAt[ty][tx];
  const npc = npcs.find((n) => n.x === tx && n.y === ty);
  const sign = signAt(tx, ty);
  if (b) {
    goal = { x: b.door.x, y: b.door.y };
  } else if (npc || sign) {
    // stand next to it, then face it and talk
    let best = null;
    DIRS.forEach(([dx, dy], i) => {
      const p = findPath(player.x, player.y, tx - dx, ty - dy, npcs);
      if (p && (!best || p.length < best.p.length)) best = { p, face: i };
    });
    if (!best) return;
    route = best.p;
    then = () => { player.dir = best.face; dirty = true; interact(); };
    routeDone = then;
    if (player.t >= 1) startRoute();
    return;
  }
  if (goal.x === player.x && goal.y === player.y) return;
  const p = findPath(player.x, player.y, goal.x, goal.y, npcs);
  if (!p) return;
  route = p;
  routeDone = null;
  if (player.t >= 1) startRoute();
}

function startRoute() {
  if (!route.length) {
    if (routeDone) { const cb = routeDone; routeDone = null; cb(); }
    return;
  }
  const next = route.shift();
  const dir = DIRS.findIndex(([dx, dy]) => player.x + dx === next.x && player.y + dy === next.y);
  if (dir < 0 || !tryStep(dir, RUN_MS)) cancelRoute();
}

// ------------------------------------------------------------------ input --

addEventListener("keydown", (e) => {
  if (mapOpen() || panelOpen()) return; // native <dialog> handles its own keys
  if (e.target instanceof HTMLElement && e.target.closest("header, .pad") && (e.key === "Enter" || e.key === " ")) return;
  const dir = KEY_DIR[e.key];
  if (dir !== undefined) {
    e.preventDefault();
    if (talking()) return;
    cancelRoute();
    if (!held.includes(dir)) held.push(dir);
    return;
  }
  if (e.key === " " || e.key === "Enter" || e.key === "e" || e.key === "E" || e.key === "z" || e.key === "Z") {
    e.preventDefault();
    if (!e.repeat) interact();
  } else if (e.key === "m" || e.key === "M") {
    showMap();
  } else if (e.key === "q" || e.key === "Q") {
    openPanel("all");
  } else if (e.key === "t" || e.key === "T") {
    switchTheme();
  }
});
addEventListener("keyup", (e) => {
  const dir = KEY_DIR[e.key];
  const i = held.indexOf(dir);
  if (dir !== undefined && i >= 0) held.splice(i, 1);
});
addEventListener("blur", () => (held.length = 0));

// Tap / click on the world to walk there.
canvas.addEventListener("pointerdown", (e) => {
  canvas.focus({ preventScroll: true });
  if (talking()) return advance();
  const r = canvas.getBoundingClientRect();
  const dpr = canvas.width / r.width;
  const wx = (e.clientX - r.left) * dpr / view.scale + view.camX;
  const wy = (e.clientY - r.top) * dpr / view.scale + view.camY;
  // tap a critter to see what it is (it is too quick to walk up to)
  const tapped = !busy() && critters.find((c) => {
    const cx = (c.fromX + (c.x - c.fromX) * c.t) * T, cy = (c.fromY + (c.y - c.fromY) * c.t) * T;
    return wx >= cx && wx < cx + T && wy >= cy && wy < cy + T;
  });
  if (tapped) return talkToCritter(tapped);
  goTo(Math.floor(wx / T), Math.floor(wy / T));
});

// On-screen pad for touch screens.
document.querySelectorAll(".pad [data-dir]").forEach((btn) => {
  const dir = Number(btn.dataset.dir);
  const release = () => { const i = held.indexOf(dir); if (i >= 0) held.splice(i, 1); };
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    if (talking()) return;
    cancelRoute();
    if (!held.includes(dir)) held.push(dir);
  });
  btn.addEventListener("pointerup", release);
  btn.addEventListener("pointercancel", release);
  btn.addEventListener("lostpointercapture", release);
});
document.getElementById("btn-a").addEventListener("click", interact);

const PLACES = BUILDINGS.map((b) => ({ name: b.name, sub: b.sub, b }));
function showMap() {
  if (busy()) return;
  openMap(PLACES, (p) => goTo(p.b.door.x, p.b.door.y));
}
document.getElementById("btn-map").addEventListener("click", showMap);
document.getElementById("btn-quick").addEventListener("click", () => openPanel("all"));

// Day / night button. Its label names what it switches TO.
const themeBtn = document.getElementById("btn-theme");
function switchTheme() {
  toggleTheme();
  showToast(isNight() ? "Night falls on Dev Town" : "Morning in Dev Town");
}
themeBtn.addEventListener("click", switchTheme);
onTheme((theme) => {
  const label = theme === "dark" ? "Switch to day" : "Switch to night";
  themeBtn.setAttribute("aria-label", label);
  themeBtn.title = `${label} (T)`;
  if (theme === "dark") ensureNight();
  dirty = true;
});
document.getElementById("skip").addEventListener("click", (e) => { e.preventDefault(); openPanel("all"); });

// --------------------------------------------------------------- rendering --

const view = { scale: 4, camX: 0, camY: 0 };

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 3);
  const cssW = innerWidth, cssH = innerHeight;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  // Show at least ~9 tiles across and ~14 down, in whole CSS pixels per
  // art pixel, so phones get big sprites and laptops see a whole block.
  const cssScale = Math.min(5, Math.max(2, Math.round(Math.min(cssW / (T * 9), cssH / (T * 14)))));
  view.scale = Math.max(1, Math.round(cssScale * dpr));
  ctx.imageSmoothingEnabled = false;
  dirty = true;
}
addEventListener("resize", resize);
resize();

function draw(px, py) {
  const S = view.scale;
  const vw = canvas.width / S, vh = canvas.height / S;
  const mw = W * T, mh = H * T;
  const cx = mw <= vw ? (mw - vw) / 2 : Math.min(Math.max(px + T / 2 - vw / 2, 0), mw - vw);
  const cy = mh <= vh ? (mh - vh) / 2 : Math.min(Math.max(py + T / 2 - vh / 2, 0), mh - vh);
  view.camX = Math.round(cx * S) / S;
  view.camY = Math.round(cy * S) / S;

  // Past the map edges: the day ground colour under the same darkness the
  // night mask lays over the map, so the seam never shows.
  const na = NIGHT.a * nightT;
  const mix = (day, night) => Math.round(day * (1 - na) + night * na);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = `rgb(${mix(0x2f, NIGHT.r)},${mix(0x6b, NIGHT.g)},${mix(0x2a, NIGHT.b)})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(S, 0, 0, S, -view.camX * S, -view.camY * S);
  // windows light up halfway through dusk
  ctx.drawImage((nightT >= 0.5 ? worldFrames.night : worldFrames.day)[waterFrame], 0, 0);

  // people, back to front
  const people = [
    ...npcs.map((n) => ({ s: n.sheet, x: n.x * T, y: n.y * T, dir: n.dir, f: 0 })),
    ...critters.map((c) => {
      const moving = c.t < 1;
      const lift = moving ? 0 : Math.round(Math.sin(c.hop * Math.PI) * 3);
      return {
        s: critterSheets[c.kind], critter: true,
        x: (c.fromX + (c.x - c.fromX) * c.t) * T,
        y: (c.fromY + (c.y - c.fromY) * c.t) * T - lift,
        dir: c.face, f: moving && c.t > 0.25 && c.t < 0.8 ? 1 : 0,
      };
    }),
    { s: player.sheet, x: px, y: py, dir: player.dir, f: player.t < 1 && player.t > 0.15 ? 1 + player.foot : 0 },
  ].sort((a, b) => a.y - b.y);
  for (const p of people) {
    ctx.drawImage(p.s, p.f * T, p.dir * T, T, T, Math.round(p.x * S) / S, Math.round(p.y * S) / S - 2, T, T);
    // tall grass hides the feet
    if (isTall(Math.round(p.x / T), Math.round(p.y / T)) && (p.s === player.sheet || p.critter)) {
      ctx.fillStyle = "#3f8a2a";
      ctx.fillRect(p.x + 2, p.y + 11, 12, 1);
      ctx.fillStyle = "#4f9a34";
      ctx.fillRect(p.x + 1, p.y + 12, 14, 4);
    }
  }

  // night: darkness over town and people, with a little glow around the player
  if (nightT > 0) {
    const l = nightLayer.getContext("2d");
    l.globalCompositeOperation = "copy";
    l.drawImage(nightMask, 0, 0);
    lightPool(l, px + T / 2, py + T / 2, 26, 0.6);
    ctx.globalAlpha = nightT;
    ctx.drawImage(nightLayer, 0, 0);
    ctx.globalAlpha = 1;
  }

  // building name plates, in screen space so text stays crisp
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const fs = Math.max(12 * (canvas.width / innerWidth), Math.round(S * 3.2));
  ctx.font = `700 ${fs}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const b of BUILDINGS) {
    const sx = ((b.x + b.w / 2) * T - view.camX) * S;
    const sy = (b.y * T - view.camY) * S - fs * 0.2;
    if (sx < -200 || sx > canvas.width + 200 || sy < -50 || sy > canvas.height + 50) continue;
    const tw = ctx.measureText(b.name).width + fs;
    const bh = fs * 1.5;
    // keep the plate on screen while any part of the building is
    const left = (b.x * T - view.camX) * S, right = ((b.x + b.w) * T - view.camX) * S;
    if (right < 0 || left > canvas.width) continue;
    const x = Math.min(Math.max(sx, tw / 2 + 6), canvas.width - tw / 2 - 6);
    const top = Math.max(bh / 2 + 4, sy);
    ctx.fillStyle = "rgba(29,32,51,0.88)";
    roundRect(x - tw / 2, top - bh / 2, tw, bh, bh / 2);
    ctx.fillStyle = "#fff8e1";
    ctx.fillText(b.name, x, top + 1);
  }
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
  ctx.fill();
}

// ------------------------------------------------------------------- loop --

let last = performance.now();
function frame(now) {
  const dt = Math.min(64, now - last);
  last = now;

  if (player.t < 1) {
    player.t = Math.min(1, player.t + dt / player.stepMs);
    dirty = true;
    if (player.t >= 1) arrived();
  }
  if (player.t >= 1 && !busy() && held.length) {
    if (!tryStep(held[held.length - 1]) && route.length) cancelRoute();
  }
  // critters keep running while you read; they pause only when reduced motion is on
  if (!reduced && updateCritters(dt)) dirty = true;

  const nightGoal = isNight() ? 1 : 0;
  if (nightT !== nightGoal) {
    const step = reduced ? 1 : dt / NIGHT_MS;
    nightT = nightGoal > nightT ? Math.min(1, nightT + step) : Math.max(0, nightT - step);
    dirty = true;
  }

  if (dirty) {
    const k = player.t;
    const px = (player.fromX + (player.x - player.fromX) * k) * T;
    const py = (player.fromY + (player.y - player.fromY) * k) * T;
    draw(px, py);
    dirty = false;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (!reduced) {
  setInterval(() => { waterFrame ^= 1; dirty = true; }, 650);
  // NPCs glance around when nobody is talking to them
  setInterval(() => {
    if (talking()) return;
    const n = npcs[Math.floor(Math.random() * npcs.length)];
    n.dir = Math.random() < 0.5 ? n.home : Math.floor(Math.random() * 4);
    dirty = true;
  }, 1800);
}

// ------------------------------------------------------------------- boot --

document.documentElement.classList.add("ready");
// The build-time page version stays in the DOM for crawlers and screen
// readers, but its links should not catch Tab focus behind the canvas.
document.querySelectorAll("#static a").forEach((a) => (a.tabIndex = -1));
canvas.focus({ preventScroll: true });

// Deep links: /#projects, /#contact, /#all ... open that page directly, so a
// résumé or a recruiter message can point straight at what matters.
const hash = location.hash.slice(1);
if (SECTIONS[hash]) {
  const b = BUILDINGS.find((x) => x.id === hash);
  if (b) {
    player.x = player.fromX = b.door.x;
    player.y = player.fromY = b.door.y + 1;
    lastZone = zoneAt(player.x, player.y);
  }
  openPanel(hash, () => { history.replaceState(null, "", location.pathname); canvas.focus({ preventScroll: true }); });
} else if (!localStorage.getItem("devtown-visited")) {
  localStorage.setItem("devtown-visited", "1");
  setTimeout(() => say("Guide", NPCS[0].lines), 350);
} else {
  showToast("Dev Town");
}

// A link to /#contact (etc.) clicked while the game is already open.
addEventListener("hashchange", () => {
  const id = location.hash.slice(1);
  if (SECTIONS[id] && !busy()) openPanel(id, () => history.replaceState(null, "", location.pathname));
});

// test hook, used by tests/smoke.mjs only
window.__devtown = {
  player, npcs, critters, goTo, view,
  get nightT() { return nightT; },
  get route() { return route; },
  teleport(x, y, dir = 0) {
    cancelRoute();
    Object.assign(player, { x, y, fromX: x, fromY: y, t: 1, dir });
    draw(x * T, y * T); // update the camera now, not on the next frame
  },
};
