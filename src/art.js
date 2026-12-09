// All artwork is drawn in code at 16x16 px per tile and scaled up with
// smoothing off. No image files are downloaded for the world, which is most
// of why the game paints in well under a second.

export const T = 16; // tile size in world pixels

// Deterministic per-tile noise, so the grass looks the same on every visit.
export const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

const C = {
  grass: "#6cbf4a",
  grassDark: "#4f9a34",
  grassLight: "#8fd666",
  tall: "#3f8a2a",
  tallTip: "#9ae06e",
  path: "#dcbc85",
  pathDark: "#c49f63",
  pathLight: "#ecd3a4",
  plaza: "#e4d6b4",
  plazaLine: "#cbb88f",
  water: "#3d8fd6",
  waterDark: "#2f73b3",
  waterLight: "#9ad3ff",
  leaf: "#2f8a3e",
  leafDark: "#1f6230",
  leafLight: "#4fb35a",
  trunk: "#7a4a26",
  wood: "#a8692f",
  woodDark: "#7d4a1f",
  stone: "#9aa6b4",
  stoneDark: "#6f7b8a",
  ink: "#1d2033",
};

const px = (ctx, x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

// ---------------------------------------------------------------- tiles ----

export function drawGrass(ctx, ox, oy, tx, ty) {
  px(ctx, ox, oy, T, T, C.grass);
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(hash(tx, ty, i) * 15);
    const y = Math.floor(hash(tx, ty, i + 9) * 14);
    px(ctx, ox + x, oy + y, 1, 2, i % 2 ? C.grassDark : C.grassLight);
  }
}

export function drawTallGrass(ctx, ox, oy) {
  px(ctx, ox, oy, T, T, C.grassDark);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = ox + col * 4 + (row % 2) * 2;
      const y = oy + row * 4;
      px(ctx, x, y + 1, 1, 3, C.tall);
      px(ctx, x + 2, y + 1, 1, 3, C.tall);
      px(ctx, x + 1, y, 1, 3, C.tallTip);
    }
  }
}

export function drawPath(ctx, ox, oy, tx, ty) {
  px(ctx, ox, oy, T, T, C.path);
  for (let i = 0; i < 4; i++) {
    const x = Math.floor(hash(tx, ty, i + 20) * 14);
    const y = Math.floor(hash(tx, ty, i + 40) * 14);
    px(ctx, ox + x, oy + y, 2, 1, i % 2 ? C.pathDark : C.pathLight);
  }
}

export function drawPlaza(ctx, ox, oy, tx, ty) {
  px(ctx, ox, oy, T, T, C.plaza);
  px(ctx, ox, oy + 7, T, 1, C.plazaLine);
  px(ctx, ox, oy + 15, T, 1, C.plazaLine);
  const off = ty % 2 ? 4 : 12;
  px(ctx, ox + off, oy, 1, 7, C.plazaLine);
  px(ctx, ox + ((off + 8) % 16), oy + 8, 1, 7, C.plazaLine);
  if (hash(tx, ty, 3) > 0.7) px(ctx, ox + 3, oy + 3, 2, 1, C.pathLight);
}

export function drawWater(ctx, ox, oy, tx, ty, frame) {
  px(ctx, ox, oy, T, T, C.water);
  const shift = frame ? 4 : 0;
  for (let i = 0; i < 2; i++) {
    const y = (Math.floor(hash(tx, ty, i + 60) * 12) + 2) | 0;
    const x = (Math.floor(hash(tx, ty, i + 70) * 8) + shift) % 12;
    px(ctx, ox + x, oy + y, 4, 1, C.waterLight);
    px(ctx, ox + x + 1, oy + y + 1, 3, 1, C.waterDark);
  }
}

export function drawTree(ctx, ox, oy, tx, ty) {
  drawGrass(ctx, ox, oy, tx, ty);
  px(ctx, ox + 3, oy + 14, 10, 2, "rgba(0,0,0,0.18)");
  px(ctx, ox + 6, oy + 11, 4, 4, C.trunk);
  // canopy: a chunky circle
  px(ctx, ox + 4, oy + 1, 8, 1, C.leafDark);
  px(ctx, ox + 2, oy + 2, 12, 1, C.leafDark);
  px(ctx, ox + 1, oy + 3, 14, 7, C.leaf);
  px(ctx, ox + 2, oy + 10, 12, 1, C.leafDark);
  px(ctx, ox + 4, oy + 11, 2, 1, C.leafDark);
  px(ctx, ox + 10, oy + 11, 2, 1, C.leafDark);
  px(ctx, ox + 3, oy + 2, 9, 1, C.leaf);
  px(ctx, ox + 1, oy + 3, 1, 7, C.leafDark);
  px(ctx, ox + 14, oy + 3, 1, 7, C.leafDark);
  px(ctx, ox + 4, oy + 3, 4, 2, C.leafLight);
  px(ctx, ox + 3, oy + 5, 2, 2, C.leafLight);
  px(ctx, ox + 9, oy + 7, 3, 1, C.leafDark);
}

const FLOWER_COLORS = ["#ff6b8a", "#ffd23f", "#ffffff", "#b388ff"];

export function drawFlowers(ctx, ox, oy, tx, ty) {
  drawGrass(ctx, ox, oy, tx, ty);
  for (let i = 0; i < 3; i++) {
    const x = 2 + Math.floor(hash(tx, ty, i + 80) * 11);
    const y = 2 + Math.floor(hash(tx, ty, i + 90) * 11);
    const c = FLOWER_COLORS[Math.floor(hash(tx, ty, i + 99) * FLOWER_COLORS.length)];
    px(ctx, ox + x - 1, oy + y, 3, 1, c);
    px(ctx, ox + x, oy + y - 1, 1, 3, c);
    px(ctx, ox + x, oy + y, 1, 1, "#f5a623");
  }
}

export function drawFence(ctx, ox, oy, tx, ty) {
  drawGrass(ctx, ox, oy, tx, ty);
  px(ctx, ox, oy + 5, T, 2, C.wood);
  px(ctx, ox, oy + 10, T, 2, C.wood);
  px(ctx, ox, oy + 7, T, 1, C.woodDark);
  px(ctx, ox, oy + 12, T, 1, C.woodDark);
  px(ctx, ox + 2, oy + 2, 3, 12, C.wood);
  px(ctx, ox + 11, oy + 2, 3, 12, C.wood);
  px(ctx, ox + 4, oy + 2, 1, 12, C.woodDark);
  px(ctx, ox + 13, oy + 2, 1, 12, C.woodDark);
}

export function drawSign(ctx, ox, oy) {
  px(ctx, ox + 3, oy + 14, 10, 2, "rgba(0,0,0,0.18)");
  px(ctx, ox + 7, oy + 9, 2, 6, C.woodDark);
  px(ctx, ox + 2, oy + 2, 12, 8, C.woodDark);
  px(ctx, ox + 3, oy + 3, 10, 6, C.wood);
  px(ctx, ox + 4, oy + 4, 8, 1, C.pathLight);
  px(ctx, ox + 4, oy + 6, 6, 1, C.pathLight);
}

export function drawFountain(ctx, ox, oy, frame) {
  // 2x2 tiles
  px(ctx, ox, oy + 2, 32, 28, C.stoneDark);
  px(ctx, ox + 1, oy + 1, 30, 28, C.stone);
  px(ctx, ox + 4, oy + 4, 24, 22, C.water);
  for (let i = 0; i < 4; i++) {
    const x = ox + 6 + ((i * 6 + (frame ? 3 : 0)) % 18);
    px(ctx, x, oy + 8 + i * 4, 4, 1, C.waterLight);
  }
  px(ctx, ox + 13, oy + 11, 6, 8, C.stone);
  px(ctx, ox + 14, oy + 6, 4, 6, "#d6f0ff");
  px(ctx, ox + 15, oy + 3, 2, 4, "#ffffff");
  px(ctx, ox + 1, oy + 29, 30, 2, "rgba(0,0,0,0.18)");
}

// ------------------------------------------------------------- buildings ---

function buildingLayout(b, ox, oy) {
  const W = b.w * T;
  const H = b.h * T;
  const roofH = Math.round(H * (b.h >= 5 ? 0.34 : 0.46));
  return { W, H, roofH, wallY: oy + roofH, wallH: H - roofH, doorX: ox + (b.door.x - b.x) * T };
}

// Top-left corner of every 10x9 window: one row per ~2 tiles of wall,
// skipping the door column. Shared by the drawing and the night lighting.
export function buildingWindows(b, ox = b.x * T, oy = b.y * T) {
  const { W, H, wallY, wallH, doorX } = buildingLayout(b, ox, oy);
  const rows = Math.max(1, Math.floor((wallH - 6) / 16));
  const out = [];
  for (let r = 0; r < rows; r++) {
    const wy = wallY + 4 + r * 14;
    if (r === rows - 1 && wy + 10 > oy + H - 4) break;
    for (let cx = ox + 4; cx + 10 <= ox + W - 3; cx += 16) {
      const onDoor = cx + 10 > doorX - 1 && cx < doorX + T + 1;
      if (onDoor && r === rows - 1) continue;
      if (onDoor && wy + 10 > oy + H - 16) continue;
      out.push({ x: cx, y: wy });
    }
  }
  return out;
}

// At night the windows are lit: warm glass instead of sky reflection.
export function drawBuilding(ctx, ox, oy, b, night = false) {
  const { W, H, roofH, wallY, wallH, doorX } = buildingLayout(b, ox, oy);

  // shadow
  px(ctx, ox + 2, oy + H - 1, W - 2, 2, "rgba(0,0,0,0.2)");

  // walls
  px(ctx, ox + 1, wallY, W - 2, wallH - 1, b.wall);
  px(ctx, ox + 1, wallY, W - 2, 2, "rgba(0,0,0,0.12)");
  px(ctx, ox + 1, oy + H - 3, W - 2, 2, "rgba(0,0,0,0.15)");
  px(ctx, ox + 1, wallY, 1, wallH - 1, "rgba(0,0,0,0.15)");
  px(ctx, ox + W - 2, wallY, 1, wallH - 1, "rgba(0,0,0,0.2)");

  // roof with shingle rows
  px(ctx, ox, oy, W, roofH, b.roof);
  for (let y = 3; y < roofH - 1; y += 4) {
    px(ctx, ox, oy + y, W, 1, "rgba(0,0,0,0.18)");
    for (let x = (y / 4) % 2 ? 2 : 6; x < W; x += 8) px(ctx, ox + x, oy + y - 3, 1, 3, "rgba(0,0,0,0.1)");
  }
  px(ctx, ox, oy, W, 2, "rgba(255,255,255,0.25)");
  px(ctx, ox, oy + roofH - 2, W, 2, "rgba(0,0,0,0.3)");

  for (const { x: cx, y: wy } of buildingWindows(b, ox, oy)) {
    px(ctx, cx, wy, 10, 9, C.ink);
    px(ctx, cx + 1, wy + 1, 8, 7, night ? "#ffcf5c" : b.glass || "#a8dcff");
    px(ctx, cx + 1, wy + 1, 3, 2, night ? "#fff0b8" : "#e8f7ff");
    if (night) px(ctx, cx + 1, wy + 6, 8, 2, "#f0a83a"); // lamplight pools low
    px(ctx, cx + 5, wy + 1, 1, 7, C.ink);
  }

  // door
  px(ctx, doorX + 2, oy + H - 15, 12, 14, C.ink);
  px(ctx, doorX + 3, oy + H - 14, 10, 13, b.doorColor || "#6b3f1f");
  px(ctx, doorX + 10, oy + H - 8, 2, 2, "#f4d35e");
  px(ctx, doorX + 1, oy + H - 2, 14, 2, C.stone);

  // emblem plate above the door
  if (b.emblem) {
    px(ctx, doorX + 1, wallY + 1, 14, 7, C.ink);
    px(ctx, doorX + 2, wallY + 2, 12, 5, "#fff8e1");
    b.emblem(ctx, doorX + 2, wallY + 2);
  }
}

// Tiny 12x5 emblems so each building reads at a glance.
export const EMBLEMS = {
  heart: (ctx, x, y) => {
    px(ctx, x + 4, y + 1, 2, 1, "#e0465f");
    px(ctx, x + 7, y + 1, 2, 1, "#e0465f");
    px(ctx, x + 3, y + 2, 7, 1, "#e0465f");
    px(ctx, x + 4, y + 3, 5, 1, "#e0465f");
    px(ctx, x + 5, y + 4, 3, 1, "#e0465f");
  },
  code: (ctx, x, y) => {
    const c = "#1f8a8a";
    px(ctx, x + 2, y + 2, 1, 1, c); px(ctx, x + 3, y + 1, 1, 1, c); px(ctx, x + 3, y + 3, 1, 1, c);
    px(ctx, x + 7, y + 1, 1, 1, c); px(ctx, x + 6, y + 2, 1, 1, c); px(ctx, x + 5, y + 3, 1, 1, c);
    px(ctx, x + 9, y + 2, 1, 1, c); px(ctx, x + 8, y + 1, 1, 1, c); px(ctx, x + 8, y + 3, 1, 1, c);
  },
  star: (ctx, x, y) => {
    const c = "#e8a020";
    px(ctx, x + 5, y, 2, 5, c);
    px(ctx, x + 3, y + 1, 6, 2, c);
    px(ctx, x + 4, y + 3, 1, 2, c); px(ctx, x + 7, y + 3, 1, 2, c);
  },
  bars: (ctx, x, y) => {
    const c = "#3557a7";
    px(ctx, x + 3, y + 3, 2, 2, c); px(ctx, x + 6, y + 2, 2, 3, c); px(ctx, x + 9, y, 2, 5, c);
  },
  mail: (ctx, x, y) => {
    const c = "#7d3c98";
    px(ctx, x + 2, y, 8, 5, c);
    px(ctx, x + 3, y + 1, 6, 3, "#fff8e1");
    px(ctx, x + 3, y + 1, 1, 1, c); px(ctx, x + 4, y + 2, 1, 1, c); px(ctx, x + 5, y + 3, 2, 1, c);
    px(ctx, x + 8, y + 1, 1, 1, c); px(ctx, x + 7, y + 2, 1, 1, c);
  },
};

// ------------------------------------------------------------ characters ---

// One 16x16 cell per (direction, frame). Directions: 0 down, 1 up, 2 right, 3 left.
// Frames: 0 standing, 1 left foot forward, 2 right foot forward.
function drawCharacter(ctx, ox, oy, dir, frame, p) {
  const shadow = "rgba(0,0,0,0.22)";
  px(ctx, ox + 4, oy + 15, 8, 1, shadow);
  const lift = (leg) => (frame === 1 && leg === 0) || (frame === 2 && leg === 1) ? 1 : 0;

  if (dir === 0 || dir === 1) {
    // legs + shoes
    for (const leg of [0, 1]) {
      const lx = ox + (leg ? 8 : 5);
      const l = lift(leg);
      px(ctx, lx, oy + 12, 3, 3 - l, p.pants);
      px(ctx, lx, oy + 14 - l, 3, 1, p.shoes);
    }
    // body
    px(ctx, ox + 4, oy + 8, 8, 5, p.top);
    px(ctx, ox + 4, oy + 12, 8, 1, "rgba(0,0,0,0.15)");
    // arms swing opposite to legs
    const swing = frame === 0 ? 0 : frame === 1 ? 1 : -1;
    px(ctx, ox + 3, oy + 8 + Math.max(0, swing), 1, 4, p.top);
    px(ctx, ox + 12, oy + 8 + Math.max(0, -swing), 1, 4, p.top);
    px(ctx, ox + 3, oy + 12 + Math.max(0, swing), 1, 1, p.skin);
    px(ctx, ox + 12, oy + 12 + Math.max(0, -swing), 1, 1, p.skin);
    // head
    px(ctx, ox + 4, oy + 2, 8, 7, p.skin);
    px(ctx, ox + 4, oy + 1, 8, 3, p.hair);
    px(ctx, ox + 3, oy + 2, 1, 4, p.hair);
    px(ctx, ox + 12, oy + 2, 1, 4, p.hair);
    if (dir === 0) {
      px(ctx, ox + 6, oy + 5, 1, 2, p.ink);
      px(ctx, ox + 9, oy + 5, 1, 2, p.ink);
      px(ctx, ox + 5, oy + 7, 1, 1, p.cheek);
      px(ctx, ox + 10, oy + 7, 1, 1, p.cheek);
      if (p.accent) {
        px(ctx, ox + 6, oy + 9, 1, 2, p.accent);
        px(ctx, ox + 9, oy + 9, 1, 2, p.accent);
      }
      if (p.glasses) {
        px(ctx, ox + 5, oy + 5, 3, 1, p.ink);
        px(ctx, ox + 8, oy + 5, 3, 1, p.ink);
      }
    } else {
      px(ctx, ox + 4, oy + 1, 8, 7, p.hair);
      if (p.hood) px(ctx, ox + 5, oy + 8, 6, 2, p.hood);
    }
    if (p.headphones) {
      px(ctx, ox + 3, oy + 1, 10, 1, p.headphones);
      px(ctx, ox + 2, oy + 4, 2, 3, p.headphones);
      px(ctx, ox + 12, oy + 4, 2, 3, p.headphones);
    }
  } else {
    // side view, drawn facing right; left is mirrored when the sheet is built
    const step = frame === 0 ? 0 : 1;
    const back = frame === 1 ? -1 : 1;
    px(ctx, ox + 6, oy + 12, 3, 2, p.pants);
    px(ctx, ox + 6 + (step ? back * 2 : 0), oy + 13, 3, 1, p.pants);
    px(ctx, ox + 6 + (step ? back * 2 : 0), oy + 14, 4, 1, p.shoes);
    if (step) px(ctx, ox + 6 - back * 2, oy + 14, 4, 1, p.shoes);
    else px(ctx, ox + 6, oy + 14, 4, 1, p.shoes);
    px(ctx, ox + 5, oy + 8, 6, 5, p.top);
    px(ctx, ox + 5, oy + 12, 6, 1, "rgba(0,0,0,0.15)");
    px(ctx, ox + 7 + (step ? back : 0), oy + 9, 2, 3, "rgba(0,0,0,0.18)");
    px(ctx, ox + 7 + (step ? back : 0), oy + 12, 2, 1, p.skin);
    px(ctx, ox + 5, oy + 2, 7, 7, p.skin);
    px(ctx, ox + 4, oy + 1, 7, 3, p.hair);
    px(ctx, ox + 4, oy + 2, 3, 6, p.hair);
    px(ctx, ox + 10, oy + 5, 1, 2, p.ink);
    px(ctx, ox + 11, oy + 7, 1, 1, p.cheek);
    if (p.hood) px(ctx, ox + 4, oy + 8, 2, 3, p.hood);
    if (p.glasses) px(ctx, ox + 9, oy + 5, 3, 1, p.ink);
    if (p.headphones) {
      px(ctx, ox + 4, oy + 1, 6, 1, p.headphones);
      px(ctx, ox + 6, oy + 4, 2, 3, p.headphones);
    }
  }
}

export const PALETTES = {
  player: {
    hair: "#2b1d16", skin: "#d99a6c", top: "#1f8a8a", hood: "#17696a", accent: "#f4d35e",
    pants: "#2e3a59", shoes: "#f2f2f2", ink: "#1d2033", cheek: "#e88b7a", headphones: "#1d2033",
  },
  guide: {
    hair: "#6b3e26", skin: "#e8b48f", top: "#e07a3f", pants: "#3b4a6b", shoes: "#5a3a22",
    ink: "#1d2033", cheek: "#f0a08f",
  },
  past: {
    hair: "#2b1d16", skin: "#d99a6c", top: "#f2c14e", hood: "#d9a520", accent: "#1d2033",
    pants: "#1d2033", shoes: "#e05a3a", ink: "#1d2033", cheek: "#e88b7a",
  },
  scientist: {
    hair: "#c9ccd6", skin: "#e8b48f", top: "#f4f4f4", pants: "#4a5568", shoes: "#2d3748",
    ink: "#1d2033", cheek: "#f0a08f", glasses: true,
  },
};

// Builds a 3x4 sprite sheet (frames across, directions down) for a palette.
export function buildCharacterSheet(palette) {
  const c = document.createElement("canvas");
  c.width = T * 3;
  c.height = T * 4;
  const ctx = c.getContext("2d");
  for (let f = 0; f < 3; f++) {
    drawCharacter(ctx, f * T, 0, 0, f, palette);
    drawCharacter(ctx, f * T, T, 1, f, palette);
    drawCharacter(ctx, f * T, T * 2, 2, f, palette);
    ctx.save();
    ctx.translate(f * T + T, T * 3);
    ctx.scale(-1, 1);
    drawCharacter(ctx, 0, 0, 2, f, palette);
    ctx.restore();
  }
  return c;
}

// -------------------------------------------------------------- critters ---
// Original creatures (not from any existing game). Side view facing right,
// frame 0 = gathered, frame 1 = stretched mid-stride (and lifted 1px).

const CRITTER_ART = {
  bytebun(ctx, f) {
    const body = "#7fb7ff", dark = "#4f87d6", white = "#f4f8ff", pink = "#ff9db5", ink = "#1d2033";
    const y = f ? -1 : 0;
    px(ctx, 4, 15, 9, 1, "rgba(0,0,0,0.2)");
    px(ctx, 2, 9 + y, 2, 2, white); // tail
    px(ctx, 4, 9 + y, 7, 4, body);
    px(ctx, 5, 8 + y, 5, 1, body);
    px(ctx, 6, 11 + y, 4, 2, white);
    px(ctx, 9, 5 + y, 5, 5, body);
    px(ctx, 9, 1 + y, 2, 4, body); px(ctx, 10, 2 + y, 1, 2, pink);
    px(ctx, 12, 2 + y, 2, 3, dark);
    px(ctx, 12, 7 + y, 1, 1, ink);
    px(ctx, 14, 8 + y, 1, 1, pink);
    if (f) { px(ctx, 3, 13, 2, 1, dark); px(ctx, 11, 12, 3, 1, dark); }
    else { px(ctx, 5, 13 + y, 2, 1, dark); px(ctx, 9, 13 + y, 2, 1, dark); }
  },
  pixfox(ctx, f) {
    const fur = "#f08a3c", dark = "#b85d1e", white = "#fff4e6", ink = "#1d2033";
    const y = f ? -1 : 0;
    px(ctx, 3, 15, 11, 1, "rgba(0,0,0,0.2)");
    px(ctx, 0, 7 + y, 4, 3, fur); px(ctx, 0, 7 + y, 2, 2, white); // tail
    px(ctx, 4, 9 + y, 7, 4, fur);
    px(ctx, 5, 12 + y, 5, 1, dark);
    px(ctx, 10, 6 + y, 4, 4, fur);
    px(ctx, 14, 8 + y, 1, 2, fur); px(ctx, 15, 8 + y, 1, 1, ink);
    px(ctx, 10, 4 + y, 2, 2, fur); px(ctx, 13, 4 + y, 1, 2, fur);
    px(ctx, 10, 4 + y, 1, 1, ink); px(ctx, 13, 4 + y, 1, 1, ink);
    px(ctx, 12, 9 + y, 3, 1, white);
    px(ctx, 12, 7 + y, 1, 1, ink);
    if (f) { px(ctx, 3, 13, 2, 2, ink); px(ctx, 11, 12, 2, 2, ink); }
    else { px(ctx, 5, 13 + y, 1, 2, ink); px(ctx, 9, 13 + y, 1, 2, ink); }
  },
  sproutle(ctx, f) {
    const g = "#7ed36b", gd = "#4f9a34", leaf = "#2f8a3e", ink = "#1d2033", blush = "#ff9db5";
    const y = f ? -1 : 0;
    px(ctx, 4, 15, 9, 1, "rgba(0,0,0,0.2)");
    px(ctx, 5, 7 + y, 7, 1, g);
    px(ctx, 4, 8 + y, 9, 5, g);
    px(ctx, 4, 12 + y, 9, 1, gd);
    px(ctx, 8, 4 + y, 1, 3, gd);
    px(ctx, 9, 3 + y, 3, 2, leaf); px(ctx, 6, 4 + y, 2, 1, leaf);
    px(ctx, 9, 9 + y, 1, 2, ink); px(ctx, 11, 9 + y, 1, 2, ink);
    px(ctx, 12, 11 + y, 1, 1, blush);
    if (f) { px(ctx, 4, 13, 2, 1, gd); px(ctx, 11, 13, 2, 1, gd); }
    else { px(ctx, 5, 13 + y, 2, 1, gd); px(ctx, 10, 13 + y, 2, 1, gd); }
  },
};

// 2 frames across, 2 rows: row 0 faces right, row 1 faces left.
export function buildCritterSheet(kind) {
  const c = document.createElement("canvas");
  c.width = T * 2;
  c.height = T * 2;
  const ctx = c.getContext("2d");
  for (let f = 0; f < 2; f++) {
    ctx.save(); ctx.translate(f * T, 0); CRITTER_ART[kind](ctx, f); ctx.restore();
    ctx.save(); ctx.translate(f * T + T, T); ctx.scale(-1, 1); CRITTER_ART[kind](ctx, f); ctx.restore();
  }
  return c;
}
