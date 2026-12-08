// FaviconForge core library — pure functions, no DOM.
// A grid is size x size cells; each cell is a hex colour string ("#rrggbb")
// or null for a transparent pixel.

export type Cell = string | null;
export type Grid = Cell[][];

export function emptyGrid(size: number): Grid {
  return Array.from({ length: size }, () => Array<Cell>(size).fill(null));
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => [...row]);
}

export function gridsEqual(a: Grid, b: Grid): boolean {
  if (a.length !== b.length) return false;
  for (let y = 0; y < a.length; y++) {
    for (let x = 0; x < a[y].length; x++) {
      if (a[y][x] !== b[y][x]) return false;
    }
  }
  return true;
}

export function filledCount(grid: Grid): number {
  let n = 0;
  for (const row of grid) for (const c of row) if (c) n++;
  return n;
}

export function colorCounts(grid: Grid): { color: string; count: number }[] {
  const map = new Map<string, number>();
  for (const row of grid)
    for (const c of row) if (c) map.set(c, (map.get(c) ?? 0) + 1);
  return [...map.entries()]
    .map(([color, count]) => ({ color, count }))
    .sort((a, b) => b.count - a.count);
}

export function floodFill(grid: Grid, x: number, y: number, color: string): Grid {
  const size = grid.length;
  if (x < 0 || y < 0 || x >= size || y >= size) return grid;
  const target = grid[y][x];
  if (target === color) return grid;
  const out = cloneGrid(grid);
  const stack: [number, number][] = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    if (cx < 0 || cy < 0 || cx >= size || cy >= size) continue;
    if (out[cy][cx] !== target) continue;
    out[cy][cx] = color;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
  return out;
}

export function mirrorHorizontal(grid: Grid): Grid {
  return grid.map((row) => [...row].reverse());
}

export function rotate90(grid: Grid): Grid {
  const size = grid.length;
  const out = emptyGrid(size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) out[x][size - 1 - y] = grid[y][x];
  return out;
}

// ---------------------------------------------------------------------------
// 5x7 pixel font (A-Z, 0-9) — used by the "letter icon" generator.
// ---------------------------------------------------------------------------

export const FONT_5X7: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
};

/** Render one letter/digit into a grid of `size` x `size` cells. */
export function letterGrid(
  ch: string,
  size: number,
  fg: string,
  bg: string | null,
): Grid {
  const glyph = FONT_5X7[ch.toUpperCase()] ?? FONT_5X7["?"] ?? FONT_5X7["A"];
  const out = emptyGrid(size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fx = Math.floor((x * 5) / size);
      const fy = Math.floor((y * 7) / size);
      const on = glyph[fy]?.[fx] === "#";
      out[y][x] = on ? fg : bg;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Preset icons — 16x16 string art. Legend: '.' transparent, other letters
// map to colours in PRESET_COLORS.
// ---------------------------------------------------------------------------

export const PRESET_COLORS: Record<string, string> = {
  R: "#ef4444",
  Y: "#facc15",
  O: "#f97316",
  B: "#3b82f6",
  W: "#f8fafc",
  K: "#0f172a",
  G: "#22c55e",
  P: "#a855f7",
  S: "#94a3b8",
};

export const PRESETS: { name: string; art: string[] }[] = [
  {
    name: "Heart",
    art: [
      "....RR....RR....",
      "...RRRR..RRRR...",
      "..RRRRRRRRRRRR..",
      ".RRRRRRRRRRRRRR.",
      ".RRRRRRRRRRRRRR.",
      ".RRRRRRRRRRRRRR.",
      ".RRRRRRRRRRRRRR.",
      "..RRRRRRRRRRRR..",
      "..RRRRRRRRRRRR..",
      "...RRRRRRRRRR...",
      "....RRRRRRRR....",
      ".....RRRRRR.....",
      "......RRRR......",
      ".......RR.......",
      "................",
      "................",
    ],
  },
  {
    name: "Star",
    art: [
      ".......YY.......",
      ".......YY.......",
      "......YYYY......",
      "......YYYY......",
      "..YYYYYYYYYYYY..",
      ".YYYYYYYYYYYYYY.",
      "..YYYYYYYYYYYY..",
      "...YYYYYYYYYY...",
      "....YYYYYYYY....",
      "....YYYYYYYY....",
      "...YYYY..YYYY...",
      "...YYY....YYY...",
      "..YY........YY..",
      "................",
      "................",
      "................",
    ],
  },
  {
    name: "Bolt",
    art: [
      ".......OOOOO....",
      "......OOOOOO....",
      ".....OOOOOOO....",
      "....OOOOOOOO....",
      "...OOOOOOOOO....",
      "....OOOOOOO.....",
      ".....OOOOOO.....",
      "....OOOOOOOOO...",
      "...OOOOOOOOOO...",
      "..OOOOOOOOOOO...",
      ".OOOOOOOOOOOO...",
      "..OOOOOOOOO.....",
      "...OOOOOOO......",
      "....OOOOO.......",
      "................",
      "................",
    ],
  },
  {
    name: "Rocket",
    art: [
      ".......WW.......",
      "......WWWW......",
      "......WWWW......",
      ".....WWWWWW.....",
      ".....WBBWWW.....",
      "....WWBBWWWW....",
      "....WWWWWWWW....",
      "...WWWWWWWWWW...",
      "...WWWWWWWWWW...",
      "..WWWWWWWWWWWW..",
      "..RRWWWWWWWRRR..",
      "..RRRWWWWWRRRR..",
      "......WWWW......",
      "......OOOO......",
      ".....OOOOOO.....",
      "....OOO..OOO....",
    ],
  },
  {
    name: "Smiley",
    art: [
      ".....YYYYYY.....",
      "...YYYYYYYYYY...",
      "..YYYYYYYYYYYY..",
      "..YYWWYYYYWWYY..",
      "..YYWWYYYYWWYY..",
      "..YYYYYYYYYYYY..",
      "..YYYYYYYYYYYY..",
      "..YYYYYYYYYYYY..",
      "..YYYKKYYKKYYY..",
      "..YYYYYYYYYYYY..",
      "..YYYYYYYYYYYY..",
      "...YYYKKKKYYY...",
      "....YYYYYYYY....",
      ".....YYYYYY.....",
      "................",
      "................",
    ],
  },
  {
    name: "Check",
    art: [
      "................",
      "................",
      "................",
      "................",
      "............GG..",
      "...........GGG..",
      "..........GGG...",
      ".........GGG....",
      "..GG....GGG.....",
      "...GG..GGG......",
      "....GGGGG.......",
      ".....GGG........",
      "......GG........",
      "................",
      "................",
      "................",
    ],
  },
];

/** Parse a 16x16 preset into a grid (scales to `size` by nearest neighbour). */
export function presetGrid(preset: { art: string[] }, size: number): Grid {
  const src = preset.art;
  const srcSize = src.length;
  const out = emptyGrid(size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sy = Math.floor((y * srcSize) / size);
      const sx = Math.floor((x * src[0].length) / size);
      const ch = src[sy]?.[sx] ?? ".";
      out[y][x] = ch === "." ? null : PRESET_COLORS[ch] ?? "#0f172a";
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// .ICO builder — a real multi-size ICO file embedding PNG images.
// ICO format: header (reserved=0, type=1, count), per-image 16-byte directory
// entries, then the PNG payloads concatenated.
// ---------------------------------------------------------------------------

export interface IcoImage {
  width: number; // 16..256 (256 stored as 0)
  height: number;
  png: Uint8Array;
}

export function buildIco(images: IcoImage[]): Uint8Array {
  const count = images.length;
  const headerSize = 6 + count * 16;
  let total = headerSize;
  for (const img of images) total += img.png.length;
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: icon
  view.setUint16(4, count, true);
  let offset = headerSize;
  images.forEach((img, i) => {
    const base = 6 + i * 16;
    out[base] = img.width >= 256 ? 0 : img.width;
    out[base + 1] = img.height >= 256 ? 0 : img.height;
    out[base + 2] = 0; // palette
    out[base + 3] = 0; // reserved
    view.setUint16(base + 4, 1, true); // planes
    view.setUint16(base + 6, 32, true); // bits per pixel
    view.setUint32(base + 8, img.png.length, true);
    view.setUint32(base + 12, offset, true);
    out.set(img.png, offset);
    offset += img.png.length;
  });
  return out;
}

/** Minimal ICO parser used by the tests (and to sanity-check a built file). */
export function parseIcoHeader(bytes: Uint8Array): {
  reserved: number;
  type: number;
  count: number;
  entries: { width: number; height: number; size: number; offset: number }[];
} {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint16(4, true);
  const entries = [];
  for (let i = 0; i < count; i++) {
    const base = 6 + i * 16;
    entries.push({
      width: bytes[base] === 0 ? 256 : bytes[base],
      height: bytes[base + 1] === 0 ? 256 : bytes[base + 1],
      size: view.getUint32(base + 8, true),
      offset: view.getUint32(base + 12, true),
    });
  }
  return { reserved: view.getUint16(0, true), type: view.getUint16(2, true), count, entries };
}

/** The HTML snippet a site pastes into <head> to use the favicon. */
export function faviconSnippet(fileName: string): string {
  return [
    `<!-- Favicon — generated with FaviconForge -->`,
    `<link rel="icon" type="image/x-icon" href="/${fileName}">`,
    `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">`,
    `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">`,
  ].join("\n");
}

export const EXPORT_SIZES = [16, 32, 48, 180, 512] as const;

export const DEFAULT_PALETTE = [
  "#000000", "#ffffff", "#ef4444", "#f97316", "#facc15", "#22c55e",
  "#3b82f6", "#a855f7", "#ec4899", "#14b8a6", "#78350f", "#64748b",
];
