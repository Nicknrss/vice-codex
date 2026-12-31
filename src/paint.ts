/** Pinturas do montador: cores, metais e estampas desenhadas na hora. Nada aqui lê os pixels da foto. */
export interface Paint { id: string; name: string; kind: Kind; c: string[]; everywhere?: true }
type Kind = 'solid' | 'metal' | 'camo' | 'digital' | 'tiger' | 'zebra' | 'hex' | 'maze' | 'lines' | 'checks' | 'splinter' | 'topo' | 'spots' | 'dots' | 'giraffe' | 'web' | 'stars' | 'flowers' | 'splat' | 'sunset' | 'caution' | 'scales' | 'waves' | 'city' | 'iris';

const SIZE = 240;
/** Sorteio repetível: a mesma estampa sai sempre igual. */
const dice = (text: string) => { let s = [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261); return () => { s = Math.imul(s ^ (s >>> 15), s | 1); s ^= s + Math.imul(s ^ (s >>> 7), s | 61); return ((s ^ (s >>> 14)) >>> 0) / 4294967296; }; };
type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
/** Desenha a mesma forma nas nove casas vizinhas, para a estampa não ter emenda. */
const wrapped = (g: Pen, x: number, y: number, draw: () => void) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { g.save(); g.translate(x + i * SIZE, y + j * SIZE); draw(); g.restore(); } };
const blob = (g: Pen, r: () => number, size: number, flat = 1) => { const n = 9; const rs = Array.from({ length: n }, () => size * (0.45 + r() * 0.75)); const at = (i: number) => { const a = (i / n) * TAU; return [Math.cos(a) * rs[i % n], Math.sin(a) * rs[i % n] * flat]; }; g.beginPath(); const [x0, y0] = [(at(0)[0] + at(n - 1)[0]) / 2, (at(0)[1] + at(n - 1)[1]) / 2]; g.moveTo(x0, y0); for (let i = 0; i < n; i++) { const [x, y] = at(i); const [a, b] = at(i + 1); g.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2); } g.fill(); };
const poly = (g: Pen, n: number, rad: number, turn = 0) => { g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(Math.cos(turn + (i / n) * TAU) * rad, Math.sin(turn + (i / n) * TAU) * rad); g.closePath(); };
const star = (g: Pen, rad: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? rad * 0.42 : rad; g.lineTo(Math.sin((i / 10) * TAU) * q, -Math.cos((i / 10) * TAU) * q); } g.fill(); };

const DRAW: Record<Exclude<Kind, 'solid' | 'metal' | 'sunset' | 'iris'>, (g: Pen, c: string[], r: () => number) => void> = {
  camo: (g, c, r) => c.slice(1).forEach((k, i) => { g.fillStyle = k; for (let n = 0; n < 11 - i * 2; n++) { const s = 15 + r() * 17 - i * 3; const f = 0.45 + r() * 0.4; const a = (r() - 0.5) * 0.9; const seed = r(); wrapped(g, r() * SIZE, r() * SIZE, () => { g.rotate(a); blob(g, dice(`${seed}`), s, f); }); } }),
  digital: (g, c, r) => { const q = 8; c.slice(1).forEach((k, i) => { g.fillStyle = k; for (let n = 0; n < 34 - i * 7; n++) { let [x, y] = [Math.floor(r() * 30), Math.floor(r() * 30)]; for (let s = 0; s < 13; s++) { g.fillRect((x % 30) * q, (y % 30) * q, q, q); if (r() < 0.65) x = (x + (r() < 0.5 ? 1 : 29)) % 30; else y = (y + (r() < 0.5 ? 1 : 29)) % 30; } } }); },
  tiger: (g, c, r) => c.slice(1).forEach(k => { g.fillStyle = k; for (let n = 0; n < 12; n++) { const len = 45 + r() * 60; const w = 5 + r() * 9; wrapped(g, r() * SIZE, ((n + r() * 0.7) * SIZE) / 12, () => { g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(-len / 3, -w * 2, 0, -w / 2); g.quadraticCurveTo(len / 2, w, len, -w); g.quadraticCurveTo(len / 3, w * 2.2, 0, w); g.quadraticCurveTo(-len / 2, w * 0.6, -len, 0); g.fill(); }); } }),
  zebra: (g, c, r) => { g.fillStyle = c[1]; for (let i = 0; i < 9; i++) { const w = 5 + r() * 9; wrapped(g, (i * SIZE) / 9, 0, () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(26, 70, -22, 150, 0, SIZE); g.lineTo(w, SIZE); g.bezierCurveTo(w - 18, 150, w + 30, 70, w, 0); g.fill(); }); } },
  hex: (g, c, r) => { const s = 20; const w = SIZE / 8; const h = SIZE / 8; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const k = c[1 + Math.floor(r() * (c.length - 1))]; wrapped(g, i * w + (j % 2 ? w / 2 : 0), j * h, () => { g.fillStyle = k; poly(g, 6, s * 0.82, Math.PI / 6); g.fill(); }); } },
  maze: (g, c, r) => { g.strokeStyle = c[1]; g.lineWidth = 5; g.lineCap = 'square'; const q = 20; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { g.beginPath(); g.moveTo(i * q, j * q); if (r() < 0.5) g.lineTo(i * q + q, j * q); else g.lineTo(i * q, j * q + q); g.stroke(); } },
  lines: (g, c) => { g.fillStyle = c[1]; for (let y = 0; y < SIZE; y += 20) g.fillRect(0, y, SIZE, 2.5); },
  checks: (g, c) => { g.fillStyle = c[1]; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2) g.fillRect(i * 20, j * 20, 20, 20); },
  splinter: (g, c, r) => c.slice(1).forEach(k => { g.fillStyle = k; for (let n = 0; n < 9; n++) { const p = Array.from({ length: 3 + Math.floor(r() * 2) }, () => [(r() - 0.5) * 90, (r() - 0.5) * 60]); wrapped(g, r() * SIZE, r() * SIZE, () => { g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.fill(); }); } }),
  topo: (g, c, r) => { g.strokeStyle = c[1]; g.lineWidth = 1.8; for (let n = 0; n < 5; n++) { const [x, y, seed] = [r() * SIZE, r() * SIZE, r()]; for (let s = 9; s < 62; s += 9) wrapped(g, x, y, () => { const q = dice(`${seed}`); const m = 9; const rs = Array.from({ length: m }, () => s * (0.75 + q() * 0.5)); g.beginPath(); for (let i = 0; i <= m; i++) { const a = (i / m) * TAU; const b = ((i + 0.5) / m) * TAU; const e = (rs[i % m] + rs[(i + 1) % m]) / 2; if (!i) g.moveTo((Math.cos(-TAU / m / 2) * (rs[0] + rs[m - 1])) / 2, (Math.sin(-TAU / m / 2) * (rs[0] + rs[m - 1])) / 2); g.quadraticCurveTo(Math.cos(a) * rs[i % m], Math.sin(a) * rs[i % m], Math.cos(b) * e, Math.sin(b) * e); } g.stroke(); }); } },
  spots: (g, c, r) => { for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const s = 8 + r() * 4; const a = r() * TAU; wrapped(g, (i + r() * 0.5) * (SIZE / 9), (j + r() * 0.5) * (SIZE / 9), () => { g.rotate(a); g.fillStyle = c[2] ?? c[0]; g.beginPath(); g.ellipse(0, 0, s * 0.7, s * 0.55, 0, 0, TAU); g.fill(); g.strokeStyle = c[1]; g.lineWidth = 4; g.setLineDash([9, 5]); g.stroke(); g.setLineDash([]); }); } },
  dots: (g, c, r) => { for (let n = 0; n < 420; n++) { g.fillStyle = c[1 + Math.floor(r() * (c.length - 1))]; const s = 2 + r() * 5; wrapped(g, r() * SIZE, r() * SIZE, () => { g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill(); }); } },
  giraffe: (g, c, r) => { g.fillStyle = c[1]; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const rs = Array.from({ length: 6 }, () => 14 + r() * 7); wrapped(g, (i + (j % 2) / 2) * 40, j * 40, () => { g.beginPath(); rs.forEach((q, k) => g.lineTo(Math.cos((k / 6) * TAU) * q, Math.sin((k / 6) * TAU) * q)); g.fill(); }); } },
  web: (g, c, r) => { g.strokeStyle = c[1]; g.lineWidth = 1.6; for (let n = 0; n < 4; n++) { const a0 = r(); wrapped(g, (n % 2) * 120 + r() * 40, Math.floor(n / 2) * 120 + r() * 40, () => { for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a0 + (i / 9) * TAU) * 78, Math.sin(a0 + (i / 9) * TAU) * 78); g.stroke(); } for (let q = 14; q < 78; q += 13) { g.beginPath(); for (let i = 0; i <= 9; i++) { const a = a0 + (i / 9) * TAU; if (!i) g.moveTo(Math.cos(a) * q, Math.sin(a) * q); else g.quadraticCurveTo(Math.cos(a - TAU / 18) * q * 0.8, Math.sin(a - TAU / 18) * q * 0.8, Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); } }); } },
  stars: (g, c, r) => { for (let n = 0; n < 26; n++) { g.fillStyle = c[1 + (n % (c.length - 1))]; const s = 8 + r() * 11; const a = r(); wrapped(g, r() * SIZE, r() * SIZE, () => { g.rotate(a); star(g, s); }); } },
  flowers: (g, c, r) => { for (let n = 0; n < 24; n++) { const k = c[1 + (n % (c.length - 1))]; const s = 6 + r() * 7; const a = r() * TAU; wrapped(g, r() * SIZE, r() * SIZE, () => { g.rotate(a); g.fillStyle = k; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(Math.cos((i / 5) * TAU) * s, Math.sin((i / 5) * TAU) * s, s * 0.8, s * 0.55, (i / 5) * TAU, 0, TAU); g.fill(); } g.fillStyle = c[0]; g.beginPath(); g.arc(0, 0, s * 0.35, 0, TAU); g.fill(); }); } },
  splat: (g, c, r) => { for (let n = 0; n < 26; n++) { g.fillStyle = c[1 + (n % (c.length - 1))]; const s = 6 + r() * 13; const seed = r(); wrapped(g, r() * SIZE, r() * SIZE, () => { const q = dice(`${seed}`); blob(g, q, s); for (let i = 0; i < 5; i++) { const a = q() * TAU; const d = s * (1.1 + q()); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 1 + q() * 3, 0, TAU); g.fill(); } }); } },
  caution: (g, c) => { g.fillStyle = c[1]; for (let i = -2; i < 7; i++) { g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48 + 24, 0); g.lineTo(i * 48 + 72, SIZE); g.lineTo(i * 48 + 48, SIZE); g.fill(); } },
  scales: (g, c) => { g.strokeStyle = c[1]; g.lineWidth = 3; for (let j = 0; j < 13; j++) for (let i = -1; i < 12; i++) { g.fillStyle = (i + j) % 3 ? c[0] : (c[2] ?? c[0]); g.beginPath(); g.arc(i * 20 + (j % 2 ? 10 : 0), (12 - j) * 20 - 10, 13, 0, Math.PI); g.fill(); g.stroke(); } },
  waves: (g, c) => { for (let j = 0; j < 12; j++) { g.strokeStyle = c[1 + (j % (c.length - 1))]; g.lineWidth = 7; g.beginPath(); for (let x = -10; x <= SIZE + 10; x += 6) g.lineTo(x, j * 20 + Math.sin((x / SIZE) * TAU * 2 + j) * 8); g.stroke(); } },
  city: (g, c, r) => { for (let n = 0; n < 60; n++) { g.fillStyle = c[1 + (n % (c.length - 1))]; const w = 12 + r() * 34; const h = 6 + r() * 18; wrapped(g, r() * SIZE, r() * SIZE, () => g.fillRect(-w / 2, -h / 2, w, h)); } },
};

const tiles = new Map<string, HTMLCanvasElement>();
/** Um ladrilho da estampa, sem emenda. */
export function tile(p: Paint): HTMLCanvasElement {
  const had = tiles.get(p.id);
  if (had) return had;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d')!;
  if (p.kind === 'sunset' || p.kind === 'iris') { const f = g.createLinearGradient(0, 0, p.kind === 'iris' ? SIZE : 0, SIZE); [...p.c, p.c[0]].forEach((k, i) => f.addColorStop(i / p.c.length, k)); g.fillStyle = f; } else g.fillStyle = p.c[0];
  g.fillRect(0, 0, SIZE, SIZE);
  if (p.kind in DRAW) DRAW[p.kind as keyof typeof DRAW](g, p.c, dice(p.id));
  tiles.set(p.id, c);
  return c;
}

/** Pinta o que já está na tela, guardando luz e sombra da foto. */
export function fillPaint(g: Pen, p: Paint) {
  const { width: w, height: h } = g.canvas;
  const copy = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.drawImage(g.canvas, 0, 0); return x; };
  const shape = copy();
  g.save();
  g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(shape.canvas, 0, 0);
  const grey = copy();
  // as armas são quase pretas: sem clarear, toda cor sumiria
  g.globalCompositeOperation = 'lighter';
  g.drawImage(grey.canvas, 0, 0);
  g.globalAlpha = 0.14; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
  g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(tile(p), 'repeat')!; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'screen'; g.globalAlpha = p.kind === 'metal' || p.kind === 'iris' ? 0.75 : 0.3; g.drawImage(grey.canvas, 0, 0); g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in'; g.drawImage(shape.canvas, 0, 0);
  g.restore();
}
