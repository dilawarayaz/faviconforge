// Unit tests for lib/favicon.ts — run with: npx tsc test-lib.mts --module nodenext --target es2020 --outDir /tmp/ff-test && node /tmp/ff-test/test-lib.mjs
import {
  emptyGrid, cloneGrid, gridsEqual, filledCount, colorCounts,
  floodFill, mirrorHorizontal, rotate90,
  FONT_5X7, letterGrid, PRESETS, presetGrid,
  buildIco, parseIcoHeader, faviconSnippet, EXPORT_SIZES,
} from "./lib/favicon.js";

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, extra); }
}

// --- grid basics ---
const g16 = emptyGrid(16);
check("emptyGrid 16x16", g16.length === 16 && g16[0].length === 16 && filledCount(g16) === 0);
const g2 = emptyGrid(2); g2[0][0] = "#ff0000";
check("cloneGrid independent", (() => { const c = cloneGrid(g2); c[0][0] = "#00ff00"; return g2[0][0] === "#ff0000"; })());
check("gridsEqual", gridsEqual(g2, cloneGrid(g2)) && !gridsEqual(g2, emptyGrid(2)));

// --- flood fill ---
const ff = emptyGrid(4);
ff[0][0] = "#111111"; ff[0][1] = "#111111"; ff[1][0] = "#111111";
const filled = floodFill(ff, 0, 0, "#222222");
check("floodFill fills connected region", filled[0][0] === "#222222" && filled[0][1] === "#222222" && filled[1][0] === "#222222" && filled[1][1] === null);
check("floodFill same colour is no-op", gridsEqual(floodFill(ff, 0, 0, "#111111"), ff));

// --- mirror / rotate ---
const m = emptyGrid(2); m[0][0] = "#a"; m[1][1] = "#b";
check("mirrorHorizontal", mirrorHorizontal(m)[0][1] === "#a" && mirrorHorizontal(m)[1][0] === "#b");
check("rotate90", (() => { const r = rotate90(m); return r[0][1] === "#a" && r[1][0] === "#b"; })());

// --- font ---
check("font has A-Z + 0-9", Object.keys(FONT_5X7).length === 36);
check("font rows are 5 wide x 7 tall", Object.values(FONT_5X7).every((rows) => rows.length === 7 && rows.every((r) => r.length === 5)));
const letterA = letterGrid("A", 16, "#ffffff", "#000000");
const letterAFg = letterA.flat().filter((c) => c === "#ffffff").length;
check("letter A renders pixels", letterAFg > 20 && letterAFg < 256, `fg=${letterAFg}`);
check("letter A has bg where glyph is off", colorCounts(letterA).some((c) => c.color === "#000000"));
const letterA32 = letterGrid("A", 32, "#fff", null);
check("letter A 32 transparent bg", colorCounts(letterA32).length === 1 && letterA32[0][0] === null);
const letterZ = letterGrid("z", 16, "#fff", null);
check("letter lowercase works", filledCount(letterZ) > 0);
const letterDigit = letterGrid("7", 16, "#fff", null);
check("digit 7 renders", filledCount(letterDigit) > 0);

// --- presets ---
check("6 presets", PRESETS.length === 6);
for (const p of PRESETS) {
  check(`preset ${p.name} is 16x16`, p.art.length === 16 && p.art.every((r) => r.length === 16));
  const pg = presetGrid(p, 16);
  check(`preset ${p.name} has pixels`, filledCount(pg) > 10);
  const pg32 = presetGrid(p, 32);
  check(`preset ${p.name} scales to 32`, pg32.length === 32 && filledCount(pg32) > filledCount(pg));
}

// --- ICO builder ---
const fakePng = (n: number) => new Uint8Array(Array.from({ length: n }, (_, i) => i % 256));
const ico = buildIco([
  { width: 16, height: 16, png: fakePng(100) },
  { width: 32, height: 32, png: fakePng(200) },
  { width: 48, height: 48, png: fakePng(300) },
]);
const parsed = parseIcoHeader(ico);
check("ICO header", parsed.reserved === 0 && parsed.type === 1 && parsed.count === 3);
check("ICO entry sizes", parsed.entries[0].size === 100 && parsed.entries[1].size === 200 && parsed.entries[2].size === 300);
check("ICO entry widths", parsed.entries[0].width === 16 && parsed.entries[1].width === 32 && parsed.entries[2].width === 48);
check("ICO total length", ico.length === 6 + 3 * 16 + 600);
check("ICO payloads at offsets", ico[parsed.entries[0].offset] === 0 && ico[parsed.entries[1].offset] === 0 && ico[parsed.entries[2].offset] === 0);
check("ICO 256 stored as 0", parseIcoHeader(buildIco([{ width: 256, height: 256, png: fakePng(10) }])).entries[0].width === 256);

// --- snippet + export sizes ---
check("snippet has icon links", faviconSnippet("favicon.ico").includes('rel="icon"') && faviconSnippet("favicon.ico").includes("favicon-32x32.png"));
check("export sizes include 16/32/48/180/512", JSON.stringify([...EXPORT_SIZES]) === "[16,32,48,180,512]");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
