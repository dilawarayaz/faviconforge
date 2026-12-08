"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Grid, emptyGrid, cloneGrid, gridsEqual, filledCount, colorCounts,
  floodFill, mirrorHorizontal, rotate90,
  letterGrid, PRESETS, presetGrid,
  buildIco, faviconSnippet, EXPORT_SIZES, DEFAULT_PALETTE,
} from "../lib/favicon";

type Tool = "pencil" | "eraser" | "fill" | "picker";

const SIZES = [16, 32] as const;
const STORAGE_KEY = "faviconforge-grid-v1";

/** Draw a grid onto a canvas element (crisp pixels, no smoothing). */
function drawGridToCanvas(canvas: HTMLCanvasElement, grid: Grid, px: number) {
  const size = grid.length;
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, px, px);
  const cell = px / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = grid[y][x];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(Math.floor(x * cell), Math.floor(y * cell), Math.ceil(cell), Math.ceil(cell));
    }
  }
}

function PixelPreview({ grid, px, className }: { grid: Grid; px: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawGridToCanvas(ref.current, grid, px);
  }, [grid, px]);
  return <canvas ref={ref} className={className} style={{ width: px, height: px, imageRendering: "pixelated" }} />;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function gridToPngBlob(grid: Grid, size: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  drawGridToCanvas(canvas, grid, size);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png"),
  );
}

export default function Home() {
  const [size, setSize] = useState<16 | 32>(16);
  const [grid, setGrid] = useState<Grid>(() => emptyGrid(16));
  const [tool, setTool] = useState<Tool>("pencil");
  const [color, setColor] = useState("#4f46e5");
  const [history, setHistory] = useState<Grid[]>([]);
  const [letter, setLetter] = useState("D");
  const [letterFg, setLetterFg] = useState("#ffffff");
  const [letterBg, setLetterBg] = useState("#4f46e5");
  const [letterBgOn, setLetterBgOn] = useState(true);
  const [emoji, setEmoji] = useState("🚀");
  const [toast, setToast] = useState("");
  const [snippet, setSnippet] = useState(faviconSnippet("favicon.ico"));
  const [copied, setCopied] = useState(false);
  const editorRef = useRef<HTMLCanvasElement>(null);
  const paintingRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const loadedRef = useRef(false);

  // Load saved design once.
  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= 16 && parsed.length <= 32) {
        setGrid(parsed);
        setSize(parsed.length === 32 ? 32 : 16);
      }
    } catch { /* ignore corrupt save */ }
  }, []);

  // Autosave.
  useEffect(() => {
    if (!loadedRef.current) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(grid)); } catch { /* storage full */ }
  }, [grid]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const commit = useCallback((next: Grid) => {
    setGrid((prev) => {
      if (gridsEqual(prev, next)) return prev;
      setHistory((h) => [...h.slice(-49), cloneGrid(prev)]);
      return next;
    });
  }, []);

  const undo = () => {
    setHistory((h) => {
      if (!h.length) return h;
      setGrid(h[h.length - 1]);
      return h.slice(0, -1);
    });
  };

  const changeSize = (next: 16 | 32) => {
    if (next === size) return;
    const ng = emptyGrid(next);
    const min = Math.min(size, next);
    for (let y = 0; y < min; y++)
      for (let x = 0; x < min; x++) ng[y][x] = grid[y][x];
    setSize(next);
    commit(ng);
  };

  // --- editor painting ---
  const cellFromEvent = (e: React.PointerEvent): [number, number] | null => {
    const canvas = editorRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * size);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * size);
    if (x < 0 || y < 0 || x >= size || y >= size) return null;
    return [x, y];
  };

  const paintAt = (x: number, y: number, erase = false) => {
    setGrid((prev) => {
      const next = cloneGrid(prev);
      if (tool === "fill") return floodFill(prev, x, y, color);
      next[y][x] = erase || tool === "eraser" ? null : color;
      return next;
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const cell = cellFromEvent(e);
    if (!cell) return;
    const [x, y] = cell;
    if (tool === "picker") {
      const c = grid[y][x];
      if (c) { setColor(c); setTool("pencil"); showToast(`Picked ${c}`); }
      return;
    }
    paintingRef.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setHistory((h) => [...h.slice(-49), cloneGrid(grid)]);
    paintAt(x, y, e.button === 2);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!paintingRef.current) return;
    const cell = cellFromEvent(e);
    if (!cell) return;
    paintAt(cell[0], cell[1], e.buttons === 2);
  };

  const onPointerUp = () => { paintingRef.current = false; };

  useEffect(() => {
    const canvas = editorRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const px = 480;
    canvas.width = px;
    canvas.height = px;
    ctx.imageSmoothingEnabled = false;
    // checkerboard for transparency
    const cell = px / size;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if ((x + y) % 2 === 0) {
          ctx.fillStyle = "#f1f5f9";
          ctx.fillRect(Math.floor(x * cell), Math.floor(y * cell), Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
    // grid lines
    ctx.strokeStyle = "rgba(100,116,139,0.25)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= size; i++) {
      ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, px); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(px, i * cell); ctx.stroke();
    }
    // pixels
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const c = grid[y][x];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(Math.floor(x * cell), Math.floor(y * cell), Math.ceil(cell), Math.ceil(cell));
      }
    }
  }, [grid, size]);

  // --- quick-start actions ---
  const applyPreset = (i: number) => {
    commit(presetGrid(PRESETS[i], size));
    showToast(`${PRESETS[i].name} preset applied`);
  };

  const applyLetter = () => {
    const ch = (letter.trim() || "D")[0];
    commit(letterGrid(ch, size, letterFg, letterBgOn ? letterBg : null));
    showToast(`Letter “${ch.toUpperCase()}” icon created`);
  };

  const applyEmoji = () => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.font = `${size * 0.85}px serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(emoji || "🚀", size / 2, size / 2 + size * 0.03);
    const data = ctx.getImageData(0, 0, size, size).data;
    const ng = emptyGrid(size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        if (data[idx + 3] > 90) {
          const r = data[idx], g = data[idx + 1], b = data[idx + 2];
          ng[y][x] = `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
        }
      }
    }
    commit(ng);
    showToast("Emoji stamped onto the grid");
  };

  const onImportImage = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;
      const ng = emptyGrid(size);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = (y * size + x) * 4;
          if (data[idx + 3] > 40) {
            const r = data[idx], g = data[idx + 1], b = data[idx + 2];
            ng[y][x] = `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
          }
        }
      }
      URL.revokeObjectURL(url);
      commit(ng);
      showToast("Image imported — edit it on the grid");
    };
    img.onerror = () => showToast("Could not read that image");
    img.src = url;
  };

  // --- export ---
  const exportPng = async (px: number) => {
    try {
      const blob = await gridToPngBlob(grid, px);
      downloadBlob(blob, px === 180 ? "apple-touch-icon.png" : `favicon-${px}x${px}.png`);
      showToast(`Downloaded favicon-${px}x${px}.png`);
    } catch { showToast("PNG export failed"); }
  };

  const exportIco = async () => {
    try {
      const images = [];
      for (const px of [16, 32, 48]) {
        const blob = await gridToPngBlob(grid, px);
        const buf = new Uint8Array(await blob.arrayBuffer());
        images.push({ width: px, height: px, png: buf });
      }
      const ico = buildIco(images);
      // buildIco allocates an exactly-sized buffer, so .buffer is the ICO file.
      downloadBlob(new Blob([ico.buffer as ArrayBuffer], { type: "image/x-icon" }), "favicon.ico");
      showToast("Downloaded favicon.ico (16 + 32 + 48 px)");
    } catch { showToast("ICO export failed"); }
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { showToast("Copy failed — select the text manually"); }
  };

  const stats = useMemo(() => {
    const counts = colorCounts(grid);
    return { filled: filledCount(grid), total: size * size, colors: counts };
  }, [grid, size]);

  const tools: { id: Tool; label: string; icon: string }[] = [
    { id: "pencil", label: "Pencil", icon: "✏️" },
    { id: "eraser", label: "Eraser", icon: "🧽" },
    { id: "fill", label: "Fill", icon: "🪣" },
    { id: "picker", label: "Eyedropper", icon: "💧" },
  ];

  return (
    <main className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 grid-cols-4 gap-0.5 rounded-xl bg-indigo-500 p-1.5" aria-hidden>
              {["#facc15", "#ef4444", "#22c55e", "#3b82f6", "#f97316", "#a855f7", "#14b8a6", "#ec4899", "#e2e8f0", "#0f172a", "#facc15", "#22c55e", "#3b82f6", "#ef4444", "#f97316", "#a855f7"].map((c, i) => (
                <span key={i} className="rounded-[3px]" style={{ background: c }} />
              ))}
            </span>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">FaviconForge</h1>
              <p className="text-sm text-slate-300">Favicon Generator &amp; Icon Studio</p>
            </div>
          </div>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-200">
            Design a favicon for your website in seconds — draw it pixel by pixel, stamp a letter
            or emoji, or import any image. Preview it in a real browser tab, then export a proper
            multi-size <code className="rounded bg-slate-800 px-1.5 py-0.5 text-sm">.ico</code> file and PNGs.
          </p>
          <p className="mt-3 text-sm text-slate-400">
            Free · No sign-up · 100% client-side — your icon never leaves your browser.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Quick start */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-lg font-bold">Start in one click</h2>
          <p className="mt-1 text-sm text-slate-500">Pick a preset, make a letter icon, or stamp an emoji — then refine it on the grid.</p>

          <div className="mt-4 grid gap-5 lg:grid-cols-3">
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">Presets</p>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p, i) => (
                  <button key={p.name} onClick={() => applyPreset(i)}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium hover:border-indigo-400 hover:bg-indigo-50">
                    <PixelPreview grid={presetGrid(p, 16)} px={24} className="rounded" />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">Letter icon</p>
              <div className="flex flex-wrap items-center gap-2">
                <input value={letter} onChange={(e) => setLetter(e.target.value.slice(0, 1))}
                  className="w-12 rounded-lg border border-slate-300 px-2 py-2 text-center text-lg font-bold uppercase"
                  aria-label="Letter" maxLength={1} />
                <label className="flex items-center gap-1 text-xs text-slate-600">
                  <input type="color" value={letterFg} onChange={(e) => setLetterFg(e.target.value)} className="h-9 w-9 cursor-pointer rounded border border-slate-300 bg-white p-0.5" />
                  Letter
                </label>
                <label className="flex items-center gap-1 text-xs text-slate-600">
                  <input type="checkbox" checked={letterBgOn} onChange={(e) => setLetterBgOn(e.target.checked)} />
                  <input type="color" value={letterBg} onChange={(e) => setLetterBg(e.target.value)} className="h-9 w-9 cursor-pointer rounded border border-slate-300 bg-white p-0.5" disabled={!letterBgOn} />
                  Background
                </label>
                <button onClick={applyLetter} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Make icon</button>
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">Emoji stamp</p>
              <div className="flex flex-wrap items-center gap-2">
                <input value={emoji} onChange={(e) => setEmoji(e.target.value.slice(0, 2))}
                  className="w-14 rounded-lg border border-slate-300 px-2 py-2 text-center text-xl"
                  aria-label="Emoji" />
                <button onClick={applyEmoji} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Stamp it</button>
                <button onClick={() => fileRef.current?.click()}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">
                  Import image…
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) onImportImage(f); e.target.value = ""; }} />
              </div>
              <p className="mt-1 text-xs text-slate-400">Any image is shrunk onto the grid — great for logos.</p>
            </div>
          </div>
        </section>

        {/* Editor + preview */}
        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Pixel editor</h2>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {SIZES.map((s) => (
                  <button key={s} onClick={() => changeSize(s)}
                    className={`rounded-md px-3 py-1 text-sm font-semibold ${size === s ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"}`}>
                    {s}×{s}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {tools.map((t) => (
                <button key={t.id} onClick={() => setTool(t.id)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${tool === t.id ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white hover:bg-slate-50"}`}>
                  {t.icon} {t.label}
                </button>
              ))}
              <span className="mx-1 hidden h-9 w-px bg-slate-200 sm:block" />
              <button onClick={undo} disabled={!history.length}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-40">↩ Undo</button>
              <button onClick={() => commit(emptyGrid(size))} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50">Clear</button>
              <button onClick={() => commit(mirrorHorizontal(grid))} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50">⇄ Mirror</button>
              <button onClick={() => commit(rotate90(grid))} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50">⟳ Rotate</button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                Colour
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1" />
                <span className="font-mono text-xs uppercase">{color}</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_PALETTE.map((c) => (
                  <button key={c} onClick={() => { setColor(c); setTool("pencil"); }}
                    className={`h-7 w-7 rounded-md border ${color === c ? "ring-2 ring-indigo-600 ring-offset-2" : "border-slate-300"}`}
                    style={{ background: c }} title={c} aria-label={`Use colour ${c}`} />
                ))}
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-slate-300">
              <canvas ref={editorRef}
                className="block w-full cursor-crosshair touch-none select-none"
                style={{ aspectRatio: "1 / 1" }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
                onContextMenu={(e) => e.preventDefault()}
              />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Click or drag to draw · Right-click erases · Fill paints a connected area · Eyedropper picks a colour from the grid.
              Your design autosaves in this browser.
            </p>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
              <span><strong className="text-slate-900">{stats.filled}</strong> / {stats.total} pixels filled ({Math.round((stats.filled / stats.total) * 100)}%)</span>
              <span><strong className="text-slate-900">{stats.colors.length}</strong> colours used</span>
            </div>
            {stats.colors.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {stats.colors.map(({ color: c, count }) => (
                  <span key={c} className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
                    <span className="h-3.5 w-3.5 rounded-full border border-slate-300" style={{ background: c }} />
                    <span className="font-mono uppercase">{c}</span> × {count}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Live preview */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:col-span-2">
            <h2 className="text-lg font-bold">Live preview</h2>
            <p className="mt-1 text-sm text-slate-500">This is how your favicon will actually look.</p>

            <p className="mt-4 text-sm font-semibold text-slate-700">Browser tab</p>
            <div className="mt-2 overflow-hidden rounded-xl border border-slate-300">
              <div className="flex items-center gap-2 bg-slate-200 px-3 py-2">
                <span className="h-3 w-3 rounded-full bg-red-400" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-green-400" />
              </div>
              <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
                <PixelPreview grid={grid} px={16} className="shrink-0 rounded-[3px]" />
                <span className="truncate text-sm font-medium text-slate-700">My Awesome Website</span>
                <span className="ml-auto text-slate-400">✕</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 text-xs text-slate-500">
                <span>🔒</span> my-awesome-website.com
              </div>
            </div>

            <p className="mt-5 text-sm font-semibold text-slate-700">Every size</p>
            <div className="mt-2 flex items-end gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              {[16, 32, 48, 64].map((px) => (
                <div key={px} className="text-center">
                  <PixelPreview grid={grid} px={px} className="mx-auto rounded" />
                  <p className="mt-1 text-xs text-slate-500">{px}px</p>
                </div>
              ))}
            </div>

            <p className="mt-5 text-sm font-semibold text-slate-700">On light &amp; dark</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div className="flex items-center justify-center gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <PixelPreview grid={grid} px={32} className="rounded" />
                <PixelPreview grid={grid} px={48} className="rounded" />
              </div>
              <div className="flex items-center justify-center gap-3 rounded-xl bg-slate-900 p-4">
                <PixelPreview grid={grid} px={32} className="rounded" />
                <PixelPreview grid={grid} px={48} className="rounded" />
              </div>
            </div>

            <p className="mt-5 text-sm font-semibold text-slate-700">Bookmark bar</p>
            <div className="mt-2 flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <span className="flex items-center gap-1.5"><PixelPreview grid={grid} px={16} className="rounded-[3px]" /> My Site</span>
              <span className="flex items-center gap-1.5"><PixelPreview grid={grid} px={16} className="rounded-[3px]" /> Docs</span>
              <span className="flex items-center gap-1.5"><PixelPreview grid={grid} px={16} className="rounded-[3px]" /> Blog</span>
            </div>
          </section>
        </div>

        {/* Export */}
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-lg font-bold">Export — ready for your website</h2>
          <p className="mt-1 text-sm text-slate-500">
            The <code className="rounded bg-slate-100 px-1">.ico</code> file contains 16, 32 and 48 px versions in one file — that is what browsers actually request.
            PNGs are handy for the Apple touch icon and social sharing.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={exportIco} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
              ⬇ Download favicon.ico
            </button>
            {EXPORT_SIZES.map((px) => (
              <button key={px} onClick={() => exportPng(px)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-slate-50">
                PNG {px}×{px}
              </button>
            ))}
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">HTML — paste into your <code className="rounded bg-slate-100 px-1">&lt;head&gt;</code></p>
              <button onClick={copySnippet} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700">
                {copied ? "✓ Copied!" : "Copy snippet"}
              </button>
            </div>
            <textarea value={snippet} onChange={(e) => setSnippet(e.target.value)} rows={4}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs leading-relaxed" />
          </div>
        </section>

        {/* How it works */}
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-lg font-bold">How to use a favicon</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            <li><strong className="text-slate-900">Design it here</strong> — draw, stamp a letter or emoji, or import your logo. Keep it simple: at 16×16 px, bold shapes read best.</li>
            <li><strong className="text-slate-900">Download favicon.ico</strong> and place it in your website&apos;s root folder (next to index.html), plus the PNGs if you want an Apple touch icon.</li>
            <li><strong className="text-slate-900">Paste the HTML snippet</strong> into the <code className="rounded bg-slate-100 px-1">&lt;head&gt;</code> of your pages, then hard-refresh (Ctrl+Shift+R) — browsers cache favicons aggressively.</li>
            <li><strong className="text-slate-900">Check the preview above</strong> — if it reads clearly at 16 px in the tab mockup, it will read clearly everywhere.</li>
          </ol>
        </section>

        <footer className="mt-8 text-center text-xs text-slate-400">
          Built with Next.js 14, React, TypeScript &amp; Tailwind CSS · FaviconForge — free favicon generator, no sign-up, nothing uploaded.
        </footer>
      </div>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </main>
  );
}
