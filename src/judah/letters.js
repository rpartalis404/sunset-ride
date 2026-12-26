// A SIGN PAINTER'S HAND: an own alphabet of single brush strokes, so that every sign looks painted and no installed font is needed. Runs on the page (canvas), knows nothing of three.js.
// each letter: [width, strokes] in hundredths of the height of a capital: 0 is the top, 100 the line it stands on. M start, L line, C curve
const LETTERS = {
  A: [76, 'M0 100L38 0L76 100M14 64L62 64'], B: [60, 'M0 0L0 100M0 0L26 0C66 0 66 47 26 47L0 47M26 47C74 47 74 100 26 100L0 100'], C: [70, 'M70 20C58 -6 0 -10 0 50C0 110 58 106 70 80'], D: [68, 'M0 0L0 100M0 0L22 0C84 0 84 100 22 100L0 100'],
  E: [52, 'M52 0L0 0L0 100L52 100M0 48L43 48'], F: [50, 'M50 0L0 0L0 100M0 48L41 48'], G: [74, 'M70 20C58 -6 0 -10 0 50C0 112 74 110 74 56L44 56'], H: [66, 'M0 0L0 100M66 0L66 100M0 48L66 48'],
  I: [0, 'M0 0L0 100'], J: [42, 'M42 0L42 70C42 110 4 110 0 76'], K: [62, 'M0 0L0 100M59 0L2 57M20 40L62 100'], L: [48, 'M0 0L0 100L48 100'], M: [88, 'M0 100L7 0L44 72L81 0L88 100'], N: [68, 'M0 100L0 0L68 100L68 0'],
  O: [78, 'M39 0C-13 0 -13 100 39 100C91 100 91 0 39 0'], P: [58, 'M0 0L0 100M0 0L28 0C70 0 70 55 28 55L0 55'], Q: [78, 'M39 0C-13 0 -13 100 39 100C91 100 91 0 39 0M46 72L80 108'], R: [62, 'M0 0L0 100M0 0L28 0C68 0 68 53 28 53L0 53M27 53L62 100'],
  S: [54, 'M52 17C42 -6 2 -5 2 25C2 54 54 44 54 74C54 107 8 108 0 81'], T: [64, 'M0 0L64 0M32 0L32 100'], U: [66, 'M0 0L0 64C0 112 66 112 66 64L66 0'], V: [72, 'M0 0L36 100L72 0'], W: [102, 'M0 0L25 100L51 18L77 100L102 0'], X: [66, 'M0 0L66 100M66 0L0 100'],
  Y: [68, 'M0 0L34 52L68 0M34 52L34 100'], Z: [58, 'M0 0L58 0L0 100L58 100'], '&': [74, 'M74 100L16 28C4 8 20 0 31 0C50 0 52 22 32 37L15 50C-9 70 2 101 27 101C50 101 64 80 69 57'],
  a: [48, 'M48 40L48 100M48 62C44 30 0 30 0 70C0 110 44 108 48 78'], b: [50, 'M0 -4L0 100M0 62C6 30 50 32 50 70C50 108 6 108 0 78'], c: [45, 'M44 51C35 30 0 32 0 70C0 108 34 108 45 89'], d: [48, 'M48 -4L48 100M48 62C42 30 0 32 0 70C0 108 42 108 48 78'], e: [47, 'M1 70L46 66C46 28 0 28 0 70C0 110 36 108 47 89'],
  f: [32, 'M38 3C24 -10 13 0 13 22L13 100M0 42L31 42'], g: [48, 'M48 40L48 108C48 138 10 138 2 120M48 60C44 30 0 30 0 68C0 104 44 104 48 76'], h: [46, 'M0 -4L0 100M0 64C8 32 46 30 46 62L46 100'], i: [0, 'M0 40L0 100M0 14L0 19'], j: [10, 'M10 40L10 112C10 134 -6 134 -10 124M10 14L10 19'], k: [44, 'M0 -4L0 100M40 40L2 78M15 66L44 100'], l: [0, 'M0 -4L0 100'],
  m: [76, 'M0 40L0 100M0 62C6 32 38 30 38 60L38 100M38 62C44 32 76 30 76 60L76 100'], n: [46, 'M0 40L0 100M0 64C8 32 46 30 46 62L46 100'], o: [50, 'M25 38C-8 38 -8 100 25 100C58 100 58 38 25 38'], p: [50, 'M0 40L0 134M0 62C6 30 50 32 50 70C50 108 6 108 0 78'], q: [48, 'M48 40L48 134M48 62C42 30 0 32 0 70C0 108 42 108 48 78'], r: [32, 'M0 40L0 100M0 64C6 40 20 34 32 43'],
  s: [41, 'M39 49C31 34 2 34 2 53C2 72 41 66 41 84C41 104 8 106 0 90'], t: [32, 'M13 14L13 84C13 102 26 102 34 96M0 42L30 42'], u: [46, 'M0 40L0 76C0 110 42 106 46 76M46 40L46 100'], v: [46, 'M0 40L23 100L46 40'], w: [70, 'M0 40L17 100L35 52L53 100L70 40'], x: [42, 'M0 40L42 100M42 40L0 100'], y: [46, 'M0 40L23 98M46 40L19 120C15 132 6 134 -2 130'], z: [42, 'M0 40L41 40L0 100L43 100'],
  0: [56, 'M28 0C-9 0 -9 100 28 100C65 100 65 0 28 0'], 1: [22, 'M0 20L22 0L22 100'], 2: [54, 'M2 24C6 -8 54 -8 52 28C50 54 14 74 0 100L54 100'], 3: [52, 'M2 14C14 -6 50 -4 50 24C50 46 26 47 18 47C30 47 52 50 52 74C52 106 10 108 0 84'], 4: [58, 'M44 100L44 0L0 70L58 70'], 5: [52, 'M48 0L8 0L4 44C20 34 52 38 52 68C52 106 10 108 0 86'], 6: [54, 'M46 8C20 -8 0 30 0 66C0 112 54 110 54 70C54 36 8 38 1 66'], 7: [50, 'M0 0L50 0L16 100'], 8: [52, 'M26 47C-4 45 0 0 26 0C52 0 56 45 26 47C-10 49 -6 100 26 100C58 100 62 49 26 47'], 9: [54, 'M53 34C46 64 0 62 0 30C0 -10 54 -10 54 34C54 70 34 108 8 92'],
  '.': [0, 'M0 97L0 100'], ',': [2, 'M2 96L-4 114'], "'": [0, 'M0 -2L-2 18'], '!': [0, 'M0 0L0 68M0 96L0 100'], '-': [28, 'M0 58L28 58'], ':': [0, 'M0 50L0 54M0 92L0 96'], '+': [40, 'M20 36L20 80M0 58L40 58'], '/': [36, 'M36 -4L0 104'], '?': [46, 'M2 20C6 -8 48 -8 46 26C44 46 22 46 22 70M22 96L22 100'], $: [50, 'M48 18C40 2 2 0 2 27C2 54 50 46 50 73C50 104 8 104 0 82M25 -12L25 112'], '(': [16, 'M16 -6C-6 30 -6 76 16 108'], ')': [16, 'M0 -6C22 30 22 76 0 108'], '*': [14, 'M7 50L7 56'], '~': [70, 'M0 62C12 40 24 44 35 56C46 68 58 70 70 50'], '>': [54, 'M0 52L54 52M34 32L54 52L34 72'], '"': [16, 'M0 0L0 18M16 0L16 18'],
};
const GLYPH = {};
for (const [ch, [w, d]] of Object.entries(LETTERS)) { const lines = []; let L, x = 0, y = 0; for (const [, c, n] of d.matchAll(/([MLC])([^MLC]*)/g)) { const v = n.trim().split(/[ ,]+/).map(Number); if (c === 'M') lines.push(L = [[x = v[0], y = v[1]]]); else if (c === 'L') L.push([x = v[0], y = v[1]]); else { const [a, b, e, f, g, h] = v; for (let k = 1; k <= 12; k++) { const t = k / 12, u = 1 - t; L.push([u * u * u * x + 3 * u * u * t * a + 3 * u * t * t * e + t * t * t * g, u * u * u * y + 3 * u * u * t * b + 3 * u * t * t * f + t * t * t * h]); } x = g; y = h; } } GLYPH[ch] = {w, lines}; }
// the hands. pen: width of the stroke (part of the letter's height), flat: angle of a flat brush (null: a round pen), thin: its thin side, lean: slant, wide: stretch, gap: space between letters, hop: how much the line dances, serif: small feet
export const HANDS = {
  casual: {pen: .19, flat: -.62, thin: .09, lean: .16, wide: .94, gap: .255, hop: .035}, block: {pen: .19, wide: .96, gap: .27, cap: 'butt'}, fat: {pen: .27, wide: 1.0, gap: .30, cap: 'round'}, slim: {pen: .135, wide: .74, gap: .185, cap: 'butt'}, wide: {pen: .165, wide: 1.28, gap: .30, cap: 'butt'},
  roman: {pen: .165, flat: -.30, thin: .052, wide: 1.0, gap: .275, serif: .14}, italic: {pen: .15, flat: -.75, thin: .05, lean: .26, wide: .94, gap: .155, hop: .01}, tube: {pen: .085, wide: .98, gap: .20, cap: 'round'}, chalk: {pen: .085, wide: .95, gap: .17, cap: 'round', hop: .03, lean: .05}, pencil: {pen: .10, wide: .9, gap: .16, cap: 'round', hop: .02}, bubble: {pen: .30, wide: 1.06, gap: .33, cap: 'round', hop: .05},
};
const some = i => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
const space = (s, h) => (s === ' ' ? .30 : (GLYPH[s] ?? GLYPH['-']).w / 100) * h.wide + h.gap;
export const wideOf = (text, hand) => { const h = HANDS[hand]; let w = -h.gap; for (const s of text) w += space(s, h); return w; };
/** draws one line of letters. x, y: middle of the line and of a capital's height (or the left end with align 'left'), size: height of a capital in pixels, fit: never wider than so many pixels */
export function write(g, text, x, y, size, hand, color, {align = 'center', fit = 0, bend = 0, more = 0} = {}) {
  const h = HANDS[hand]; let w = wideOf(text, hand) * size; if (fit && w > fit) { size *= fit / w; w = fit; } let at = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; const top = y - size / 2, mid = at + w / 2, seed = text.length * 131 + text.charCodeAt(0); let n = 0;
  g.fillStyle = g.strokeStyle = color; g.lineCap = h.cap ?? 'round'; g.lineJoin = h.cap === 'butt' ? 'miter' : 'round'; g.miterLimit = 3; const pen = h.pen * size + more * 2; g.beginPath();
  const flat = h.flat !== undefined, nx = Math.cos(h.flat ?? 0) * pen / 2, ny = Math.sin(h.flat ?? 0) * pen / 2;
  for (const s of text) { n++; if (s !== ' ') { const q = GLYPH[s] ?? GLYPH['-'], hop = ((some(seed + n * 7) - .5) * (h.hop ?? 0)) * size, k = 1 + (some(seed + n * 11) - .5) * (h.hop ?? 0) * 1.6;
      const P = ([a, b]) => { const yy = top + hop + size * (1 - (1 - b / 100) * k), px = at + a / 100 * size * h.wide + (h.lean ?? 0) * (1 - b / 100) * size; return [px, yy + bend * ((px - mid) / (w / 2 || 1)) ** 2 * size]; };
      for (const L of q.lines) { const pts = L.map(P);
        if (!flat) { g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); }
        else for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], e = [[a - nx, b - ny], [c - nx, d - ny], [c + nx, d + ny], [a + nx, b + ny]], turn = (c - a) * ny - (d - b) * nx < 0; if (turn) e.reverse(); g.moveTo(...e[0]); g.lineTo(...e[1]); g.lineTo(...e[2]); g.lineTo(...e[3]); g.closePath(); }
        if (h.serif && L.length < 9) for (const e of [0, L.length - 1]) { const [px, py] = L[e]; if ((py === 0 || py === 100) && !(s === 'O' || s === 'C')) { const [cx, cy] = P([px, py]), r = h.serif * size, t = size * .035; g.moveTo(cx - r, cy - t); g.lineTo(cx + r, cy - t); g.lineTo(cx + r, cy + t); g.lineTo(cx - r, cy + t); g.closePath(); } } } }
    at += space(s, h) * size; }
  if (flat) { g.fill(); g.lineWidth = h.thin * size + more * 2; g.lineCap = g.lineJoin = 'round'; g.stroke(); } else { g.lineWidth = pen; g.stroke(); }
  return w;
}
/** letters with a painted shade and an edge: shade [dx, dy, color] in parts of the height, edge [width, color] */
export function sign(g, text, x, y, size, hand, color, {shade, edge, ...o} = {}) {
  if (o.fit) { const w = wideOf(text, hand) * size; if (w > o.fit) size *= o.fit / w; }
  if (shade) for (let k = 4; k > 0; k--) write(g, text, x + shade[0] * size * k / 4, y + shade[1] * size * k / 4, size, hand, shade[2], {...o, more: edge ? edge[0] * size : 0});
  if (edge) write(g, text, x, y, size, hand, edge[1], {...o, more: edge[0] * size}); return write(g, text, x, y, size, hand, color, o);
}
