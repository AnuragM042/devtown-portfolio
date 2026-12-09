import {
  T, hash, EMBLEMS,
  drawGrass, drawTallGrass, drawPath, drawPlaza, drawWater, drawTree,
  drawFlowers, drawFence, drawSign, drawFountain, drawBuilding, buildingWindows,
} from "./art.js";
import { lines } from "./content.js";

export const W = 40;
export const H = 30;

// Tile codes
const GRASS = ".", TALL = ",", PATH = "=", PLAZA = "_", WATER = "~",
  TREE = "T", FLOWER = "*", FENCE = "#";

// Every building opens one panel. `door` is the walkable tile you step onto.
export const BUILDINGS = [
  { id: "about", name: "Home", sub: "About me", x: 4, y: 3, w: 6, h: 4,
    roof: "#d9534f", wall: "#fbe9d0", emblem: EMBLEMS.heart },
  { id: "experience", name: "Career Tower", sub: "Experience & résumé", x: 27, y: 1, w: 8, h: 6,
    roof: "#3557a7", wall: "#e8ecf5", emblem: EMBLEMS.bars, glass: "#ffe9a8" },
  { id: "projects", name: "Project Lab", sub: "Things I built", x: 4, y: 13, w: 7, h: 4,
    roof: "#1f8a8a", wall: "#eef7f2", emblem: EMBLEMS.code },
  { id: "skills", name: "Skill Dojo", sub: "Tools I use", x: 28, y: 13, w: 7, h: 4,
    roof: "#e07a3f", wall: "#fdf1dc", emblem: EMBLEMS.star },
  { id: "contact", name: "Post Office", sub: "Get in touch", x: 16, y: 22, w: 7, h: 4,
    roof: "#7d3c98", wall: "#f5ecf8", emblem: EMBLEMS.mail },
].map((b) => ({ ...b, door: { x: b.x + Math.floor(b.w / 2), y: b.y + b.h - 1 } }));

export const SIGNS = [
  { x: 17, y: 10, text: ["DEV TOWN", "Home of Anurag Mishra. Every building is a page of the portfolio."] },
  { x: 9, y: 7, text: ["HOME  →  About me", "Walk into the door to go inside."] },
  { x: 33, y: 7, text: ["CAREER TOWER", "Work experience, and a résumé you can download."] },
  { x: 9, y: 17, text: ["PROJECT LAB", "Things that got built and shipped."] },
  { x: 33, y: 17, text: ["SKILL DOJO", "The tools of the trade."] },
  { x: 21, y: 26, text: ["POST OFFICE", "Email, LinkedIn and GitHub. Drop a line!"] },
  { x: 26, y: 19, text: ["BUG MEADOW", "Wild bugs live in the tall grass. Bring a debugger."] },
  { x: 7, y: 19, text: ["MEMORY GARDEN", "Where the 2024 portfolio retired to."] },
];

export const NPCS = [
  { id: "guide", x: 22, y: 14, dir: 0, palette: "guide", name: "Guide", lines: lines.welcome },
  { id: "past", x: 6, y: 23, dir: 0, palette: "past", name: "Anurag (2024)", lines: lines.pastSelf },
  { id: "scientist", x: 11, y: 17, dir: 3, palette: "scientist", name: "Lab tech", lines: lines.labScientist },
];

export const FOUNTAIN = { x: 19, y: 12 };
export const SPAWN = { x: 19, y: 15, dir: 0 };

// Named regions for the "you are here" toast.
export const ZONES = [
  { name: "Town Square", x: 15, y: 11, w: 10, h: 5 },
  { name: "Bug Meadow", x: 25, y: 20, w: 13, h: 7 },
  { name: "Memory Garden", x: 3, y: 21, w: 7, h: 5 },
];

// ------------------------------------------------------------ build map ----

export const tiles = Array.from({ length: H }, () => Array(W).fill(GRASS));
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) tiles[y][x] = c; };
const rect = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c); };

// tall grass, then the pond inside it
rect(25, 20, 13, 7, TALL);
rect(30, 21, 6, 4, WATER);
// plaza
rect(15, 11, 10, 5, PLAZA);
// roads
rect(2, 8, 36, 1, PATH);
rect(2, 18, 36, 1, PATH);
rect(2, 27, 36, 1, PATH);
rect(19, 8, 2, 3, PATH);
rect(19, 16, 2, 2, PATH);
rect(12, 18, 1, 9, PATH);
rect(27, 18, 1, 9, PATH);
for (const b of BUILDINGS) set(b.door.x, b.door.y + 1, PATH);
// memory garden
rect(3, 20, 8, 1, FENCE);
set(6, 20, PATH);
for (let y = 21; y <= 25; y++)
  for (let x = 3; x <= 9; x++) if (hash(x, y, 7) > 0.55) set(x, y, FLOWER);
// flower beds by the houses and plaza corners
for (const [x, y] of [[4, 7], [5, 7], [10, 7], [28, 7], [29, 7], [34, 7], [15, 11], [24, 11], [15, 15], [24, 15], [5, 17], [29, 17], [17, 26], [23, 26]])
  set(x, y, FLOWER);
// trees
const TREES = [
  [12, 2], [13, 3], [14, 2], [22, 2], [23, 3], [24, 2], [11, 5], [25, 5], [36, 2], [37, 3], [36, 5], [2, 2], [2, 5],
  [3, 11], [3, 15], [12, 12], [13, 14], [26, 11], [36, 11], [37, 14], [36, 16], [14, 23], [14, 25], [24, 23],
  [24, 25], [16, 3], [18, 2], [20, 4], [21, 2], [8, 10], [30, 10], [33, 10], [10, 25], [25, 9],
];
for (const [x, y] of TREES) if (tiles[y][x] === GRASS) set(x, y, TREE);
// border
rect(0, 0, W, 1, TREE); rect(0, H - 1, W, 1, TREE);
rect(0, 0, 1, H, TREE); rect(W - 1, 0, 1, H, TREE);
// open the road ends visually into the border trees
for (const y of [8, 18, 27]) { set(1, y, TREE); set(38, y, TREE); }

// ----------------------------------------------------------- collisions ----

const solid = Array.from({ length: H }, () => Array(W).fill(false));
export const buildingAt = Array.from({ length: H }, () => Array(W).fill(null));
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) solid[y][x] = [TREE, WATER, FENCE].includes(tiles[y][x]);
for (const b of BUILDINGS)
  for (let y = b.y; y < b.y + b.h; y++)
    for (let x = b.x; x < b.x + b.w; x++) {
      buildingAt[y][x] = b;
      solid[y][x] = !(x === b.door.x && y === b.door.y);
    }
for (const s of SIGNS) solid[s.y][s.x] = true;
for (let y = FOUNTAIN.y; y < FOUNTAIN.y + 2; y++)
  for (let x = FOUNTAIN.x; x < FOUNTAIN.x + 2; x++) solid[y][x] = true;

export const inBounds = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const isTall = (x, y) => inBounds(x, y) && tiles[y][x] === TALL;
export const doorAt = (x, y) => BUILDINGS.find((b) => b.door.x === x && b.door.y === y) || null;
export const signAt = (x, y) => SIGNS.find((s) => s.x === x && s.y === y) || null;
export const zoneAt = (x, y) =>
  ZONES.find((z) => x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h) || null;

export function isBlocked(x, y, npcs) {
  if (!inBounds(x, y) || solid[y][x]) return true;
  return npcs.some((n) => n.x === x && n.y === y);
}

// Breadth-first search on the tile grid. Returns the list of tiles to step
// through (excluding the start), or null if the goal cannot be reached.
export function findPath(sx, sy, gx, gy, npcs) {
  if (isBlocked(gx, gy, npcs)) return null;
  const key = (x, y) => y * W + x;
  const prev = new Map([[key(sx, sy), null]]);
  const queue = [[sx, sy]];
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === gx && y === gy) {
      const path = [];
      let k = key(x, y);
      while (k !== key(sx, sy)) {
        path.unshift({ x: k % W, y: Math.floor(k / W) });
        k = prev.get(k);
      }
      return path;
    }
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      const k = key(nx, ny);
      if (prev.has(k) || isBlocked(nx, ny, npcs)) continue;
      // doors are destinations only, never a shortcut through a building
      if (doorAt(nx, ny) && !(nx === gx && ny === gy)) continue;
      prev.set(k, key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}

// --------------------------------------------------------- render map -----

// The whole static world is painted once per water frame into an offscreen
// canvas (640x480 px). Each game frame is then a single drawImage. The night
// version differs only in lit windows, and is painted the first time night
// falls, so a daytime visit pays nothing for it.
export function renderWorld(frame, night = false) {
  const c = document.createElement("canvas");
  c.width = W * T;
  c.height = H * T;
  const ctx = c.getContext("2d");
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ox = x * T, oy = y * T;
      switch (tiles[y][x]) {
        case TALL: drawTallGrass(ctx, ox, oy); break;
        case PATH: drawPath(ctx, ox, oy, x, y); break;
        case PLAZA: drawPlaza(ctx, ox, oy, x, y); break;
        case WATER: drawWater(ctx, ox, oy, x, y, frame); break;
        case TREE: drawTree(ctx, ox, oy, x, y); break;
        case FLOWER: drawFlowers(ctx, ox, oy, x, y); break;
        case FENCE: drawFence(ctx, ox, oy, x, y); break;
        default: drawGrass(ctx, ox, oy, x, y);
      }
    }
  }
  for (const b of BUILDINGS) drawBuilding(ctx, b.x * T, b.y * T, b, night);
  for (const s of SIGNS) drawSign(ctx, s.x * T, s.y * T);
  drawFountain(ctx, FOUNTAIN.x * T, FOUNTAIN.y * T, frame);
  return c;
}

// ------------------------------------------------------------------ night --

// Moonlit blue, laid over the whole map at night.
export const NIGHT = { r: 8, g: 12, b: 44, a: 0.74 };

// Where light falls: every lit window, a lamp at every door, the fountain.
const LIGHTS = [
  ...BUILDINGS.flatMap((b) => buildingWindows(b).map((w) => ({ x: w.x + 5, y: w.y + 5, r: 14, a: 0.6 }))),
  ...BUILDINGS.map((b) => ({ x: b.door.x * T + 8, y: (b.door.y + 1) * T, r: 30, a: 0.9 })),
  { x: (FOUNTAIN.x + 1) * T, y: (FOUNTAIN.y + 1) * T, r: 24, a: 0.55 },
];

// A pool of light, in hard bands rather than a smooth fade so it reads as
// pixel art once scaled up: it clears the darkness, then adds a warm tint.
export function lightPool(ctx, x, y, r, a) {
  const bands = (alpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    [[0, 1], [0.45, 1], [0.45, 0.6], [0.72, 0.6], [0.72, 0.25], [1, 0.25]]
      .forEach(([at, k]) => g.addColorStop(at, alpha(k)));
    return g;
  };
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = bands((k) => `rgba(0,0,0,${a * k})`);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = bands((k) => `rgba(255,190,90,${0.16 * a * k})`);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

// The darkness with every fixed light already cut out. Drawn over the world
// and the characters; the player's own glow is added per frame on a copy.
export function renderNightMask() {
  const c = document.createElement("canvas");
  c.width = W * T;
  c.height = H * T;
  const ctx = c.getContext("2d");
  ctx.fillStyle = `rgba(${NIGHT.r},${NIGHT.g},${NIGHT.b},${NIGHT.a})`;
  ctx.fillRect(0, 0, c.width, c.height);
  for (const l of LIGHTS) lightPool(ctx, l.x, l.y, l.r, l.a);
  return c;
}

// Critters wander inside their own patch of town and run from the player.
export const CRITTER_INFO = {
  bytebun: { name: "Bytebun", lines: ["Bytebun hops between browser tabs faster than you can close them.", "It thumps its foot twice whenever a build goes green."] },
  pixfox: { name: "Pixfox", lines: ["Pixfox is chasing a pixel it swears is one off.", "It is very fast. It has never once used a loading spinner."] },
  sproutle: { name: "Sproutle", lines: ["Sproutle grows a new leaf every time a pull request is merged.", "This one looks very leafy."] },
};
export const CRITTERS = [
  { kind: "bytebun", x: 16, y: 16, area: { x: 13, y: 9, w: 13, h: 9 } },
  { kind: "bytebun", x: 23, y: 10, area: { x: 13, y: 9, w: 13, h: 9 } },
  { kind: "pixfox", x: 28, y: 20, area: { x: 25, y: 19, w: 13, h: 8 } },
  { kind: "pixfox", x: 36, y: 25, area: { x: 25, y: 19, w: 13, h: 8 } },
  { kind: "sproutle", x: 4, y: 22, area: { x: 3, y: 21, w: 8, h: 6 } },
  { kind: "sproutle", x: 12, y: 7, area: { x: 2, y: 7, w: 24, h: 3 } },
];
