// THE SHAPES OF THE CARS: three invented bodies, a small round hatchback, an old boxy station wagon and a surfer's van. Plain numbers, no three.js: what draws them stands in cars.js.
//   carShapes() -> [{near: {solid, glass}, middle: {solid, glass}}, ...] in the order of KINDS; each a Float32Array with SIZE numbers a corner, four corners a piece
//   near    inside about 24 m, at most 3,000 triangles: bumpers, mirrors on arms, deep lamps, windows one looks through, dark seats
//   middle  24 to 80 m, at most 900: the same outline, windows and lamps from the same formulas, only with fewer pieces
//   drawLines()   the gaps of doors, bonnet and tailgate as one small picture of distances: sharp and thin at any distance, and no triangle more
// Car space in meters: x to the car's left, y up from the road, z ahead, 0 in the middle between front and back.
const {sin, cos, PI, abs, min, max, hypot, sqrt, round, floor, sign, atan2} = Math;
const mix = (a, b, t) => a + (b - a) * t, lim = (x, a = 0, b = 1) => min(b, max(a, x)), ease = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const list = (a, b, n) => Array.from({length: n + 1}, (_, i) => mix(a, b, i / n));
export const KINDS = ['hatch', 'wagon', 'van'], SIZE = 18;

/* ---------- tools ---------- */
/** a line through [place, value] points, smooth, never over the top; a third number 1 makes a crease there */
const curve = P => {
  const n = P.length, d = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); const m = P.map((p, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => { let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], w = b[0] - a[0], t = lim((x - a[0]) / w), m0 = a[2] ? d[i] : m[i], m1 = b[2] ? d[i] : m[i + 1], u = 1 - t; return a[1] * (1 + 2 * t) * u * u + m0 * w * t * u * u + b[1] * t * t * (3 - 2 * t) - m1 * w * t * t * u; };
};
/** the outline of a car from above. u: 0 to 1 the front from its middle to the left, 1 to 2 the corner, 2 to 3 the left side to the back, 3 to 4 the corner, 4 to 5 the back to its middle
 *  p: w half width; f, r the middle of front and back; bf, br how far their ends stay behind it; xf, xr where the corner begins across; sf, sr where the side begins and ends; tf, tr how much the side draws in toward the ends; k how full a corner is */
const ring = (u, p) => {
  if (u < 0) { const q = ring(-u, p); return [-q[0], q[1]]; } if (u > 5) { const q = ring(10 - u, p); return [-q[0], q[1]]; }
  if (u <= 1) { const x = u * p.xf; return [x, p.f - p.bf * (x / p.w) ** 2]; } if (u >= 4) { const x = (5 - u) * p.xr; return [x, p.r + p.br * (x / p.w) ** 2]; }
  if (u >= 2 && u <= 3) { const z = mix(p.sf, p.sr, u - 2); return [flank(z, p), z]; }
  const front = u < 2, t = front ? u - 1 : 4 - u, X = front ? p.xf : p.xr, b = front ? -p.bf : p.br, za = (front ? p.f : p.r) + b * (X / p.w) ** 2, ka = 2 * b * X / p.w / p.w, zb = front ? p.sf : p.sr, xb = flank(zb, p), kb = (flank(zb + .01, p) - flank(zb - .01, p)) / .02;
  const qx = (xb + kb * (za - ka * X - zb)) / (1 - kb * ka), qz = za + ka * (qx - X), k = p.k, s = 1 - t, c0 = s * s * s, c1 = 3 * s * s * t, c2 = 3 * s * t * t, c3 = t * t * t;
  return [c0 * X + c1 * mix(X, qx, k) + c2 * mix(xb, qx, k) + c3 * xb, c0 * za + c1 * mix(za, qz, k) + c2 * mix(zb, qz, k) + c3 * zb];
};
const flank = (z, p) => { const t = z > 0 ? z / p.f : z / p.r; return p.w * (1 - (z > 0 ? p.tf : p.tr) * t * t * t); };
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** which way a sheet faces at (u, v) */
const facing = (f, u, v, e = .004) => unit(cross3(sub3(f(u + e, v), f(u - e, v)), sub3(f(u, v + e), f(u, v - e))));
/** the same sheet, d meters further out; d may be a function of (u, v) */
const lift = (f, d) => (u, v) => add3(f(u, v), facing(f, u, v), typeof d === 'function' ? d(u, v) : d);
/** a sheet between four edges. a: 0 in the middle to 1 at the left, s: 0 in front to 1 at the back. Its other half is the mirror image */
const sheet = (front, back, side, mid) => { const F0 = front(0), F1 = front(1), B0 = back(0), B1 = back(1), P = (a, s) => { if (a < 0) { const q = P(-a, s); return [-q[0], q[1], q[2]]; } const F = front(a), B = back(a), S = side(s), M = mid(s), o = []; for (let i = 0; i < 3; i++) o.push((1 - s) * F[i] + s * B[i] + (1 - a) * M[i] + a * S[i] - (1 - s) * ((1 - a) * F0[i] + a * F1[i]) - s * ((1 - a) * B0[i] + a * B1[i])); return o; }; return P; };

/* ---------- surfaces: c color, own 1 = the car's own paint, r how rough, f how much it mirrors looked at squarely, g how clear that mirror is, sky how much of the sky reaches it, tag what the material draws on it ---------- */
export const TAG = {plain: 0, paint: 1, tire: 2, bowl: 3, tail: 4, blink: 5, grille: 6, pane: 7, lens: 8, shade: 9, disc: 10, sign: 13};   // disc 10 with holes, 11 a smooth cap, 12 with spokes; sign: the license plate
const S = (o, base = {}) => ({c: [.5, .5, .5], own: 0, r: .5, f: .04, g: 0, sky: 1, tag: 0, ...base, ...o}), gray = (v, o) => S({c: [v, v, v * 1.04], ...o});
const L = {
  paint: S({c: [.6, .6, .6], own: 1, r: .34, f: .045, g: 1, tag: TAG.paint}), cream: S({c: [.66, .60, .49], r: .36, f: .045, g: 1, tag: TAG.paint}), dim: S({c: [.3, .3, .3], own: .55, r: .6, f: .03, g: .3, sky: .45, tag: TAG.plain}),
  rubber: gray(.018, {r: .78, f: .03, g: .10}), plastic: gray(.030, {r: .62, f: .04, g: .28}), gloss: gray(.020, {r: .3, f: .045, g: .8}), dark: gray(.010, {r: .9, f: .01, g: 0, sky: .22}), chrome: S({c: [.42, .42, .43], r: .28, f: .62, g: 1}), steel: S({c: [.30, .31, .32], r: .42, f: .32, g: .6}), white: S({c: [.62, .62, .60], r: .4, f: .045, g: .7}),
  mirror: S({c: [.02, .02, .025], r: .2, f: .86, g: 1}), grille: gray(.030, {r: .5, f: .10, g: .6, sky: .7, tag: TAG.grille}), amber: S({c: [.62, .20, .02], r: .25, f: .05, g: .9, tag: TAG.blink}), red: S({c: [.34, .012, .010], r: .25, f: .05, g: .9, tag: TAG.tail}), clear: S({c: [.55, .55, .55], r: .25, f: .05, g: .9, tag: TAG.blink}),
  bowl: S({c: [.40, .40, .42], r: .22, f: .70, g: 1, sky: .8, tag: TAG.bowl}), tire: gray(.020, {r: .86, f: .02, g: .05, tag: TAG.tire}), well: gray(.006, {r: 1, f: 0, g: 0, sky: .12}), seat: S({c: [.060, .055, .053], r: .9, f: .02, g: 0, sky: .45}), board: S({c: [.56, .47, .30], r: .32, f: .045, g: .8}), stripe: S({c: [.40, .085, .045], r: .32, f: .045, g: .8}), curtain: S({c: [.30, .17, .075], r: .95, f: .02, g: 0, sky: .7}), trim: S({c: [.040, .040, .045], r: .7, f: .03, g: .15, sky: .5}), plate: S({c: [.60, .60, .57], r: .5, f: .04, g: .5, tag: TAG.sign}), pane: S({c: [.012, .014, .015], r: .12, f: .06, g: 1, tag: TAG.pane}), lens: S({c: [.3, .3, .3], r: .12, f: .06, g: 1, tag: TAG.lens}),
};

/* ---------- a mold collects the pieces ---------- */
class Mold {
  constructor() { this.v = []; this.n = 0; this.twice = false; this.part = 0; this.opt = 0; this.lines = null; this.sign = null; }
  /** one corner: place, normal, surface, own coordinates s t */
  corner(p, n, k, s, t) { let l = this.lines ? this.lines(p, n) : NOLINE; if (k.tag === TAG.sign && this.sign) { const q = this.sign; s = lim(.5 - p[0] / (2 * q.half)); t = lim((p[1] - q.y0) / (q.y1 - q.y0)); l = [(PLATES.w * mix(.01, .99, s)) / SHEET.wide, PLATES.h * mix(.985, .015, t) / SHEET.high]; } this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], k, this.part, this.opt, l[0], l[1], s, t); }
  /** four corners counterclockwise seen from outside, with their normals, and the same mirrored to the other side when `twice` is on */
  quad(P, N, k, st = ST) {
    for (let i = 0; i < 4; i++) this.corner(P[i], N[i], k, st[i][0], st[i][1]); this.n++; if (!this.twice) return;
    const part = this.part; if (part === 1 || part === 3) this.part = part + 1; for (const i of [0, 3, 2, 1]) this.corner([-P[i][0], P[i][1], P[i][2]], [-N[i][0], N[i][1], N[i][2]], k, st[i][0], st[i][1]); this.part = part; this.n++;
  }
  /** a flat piece */
  flat(A, B, C, D, k, st) { const n = unit(cross3(sub3(C, A), sub3(D, B))); this.quad([A, B, C, D], [n, n, n, n], k, st); }
  /** a sheet f(u, v) cut along the lists us and vs. nudge: measure the slope a little inside the piece, so that creases of the formula stay sharp.  hole(u, v) leaves pieces out.  to(u, v, mid of the piece): bends the net before the formula sees it.  k may be a function of the middle */
  patch(f, us, vs, k, {hole, nudge = 0, to, flip = false, e = .004, st} = {}) {
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < us.length - 1; i++) {
      const mu = (us[i] + us[i + 1]) / 2, mv = (vs[j] + vs[j + 1]) / 2; if (hole?.(mu, mv)) continue; const P = [], N = [], C = [], look = typeof k === 'function' ? k(mu, mv) : k; if (!look) continue;
      let q = [[us[i], vs[j]], [us[i + 1], vs[j]], [us[i + 1], vs[j + 1]], [us[i], vs[j + 1]]]; const own = q; if (to) q = q.map(p => to(p[0], p[1], mu, mv)); const cu = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cv = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
      for (let c = 0; c < 4; c++) { const [u, v] = q[c]; P.push(f(u, v)); let n = facing(f, mix(u, cu, nudge * .2), mix(v, cv, nudge), e); if (flip) n = [-n[0], -n[1], -n[2]]; N.push(n); C.push(st ? st(u, v) : [(own[c][0] - us[0]) / (us.at(-1) - us[0]), (own[c][1] - vs[0]) / (vs.at(-1) - vs[0])]); }
      if (flip) this.quad([P[0], P[3], P[2], P[1]], [N[0], N[3], N[2], N[1]], look, [C[0], C[3], C[2], C[1]]); else this.quad(P, N, look, C);
    }
  }
  /** a band between two lines of points, n pieces: a[i] below (or outside), b[i] above; the normals are measured, or given as a list */
  band(a, b, k, normal = null) { for (let i = 0; i < a.length - 1; i++) { const P = [a[i], a[i + 1], b[i + 1], b[i]]; if (normal) this.quad(P, [normal[i], normal[i + 1], normal[i + 1], normal[i]], k); else this.flat(...P, k); } }
  /** a block. soft bends the normals toward the corners, so that few pieces look round.  M: a turn and a shift [x, y, z, about x, about y, about z] */
  block(x0, x1, y0, y1, z0, z1, k, {soft = 0, M = null, skip = ''} = {}) {
    const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], T = M ? turn(M) : null;
    for (const [name, a, b, w] of SIDES) { if (skip.includes(name)) continue; const P = [], N = []; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const d = [0, 1, 2].map(i => w[i] + a[i] * s + b[i] * t), n = unit([0, 1, 2].map(i => w[i] + (a[i] * s + b[i] * t) * soft)), p = [0, 1, 2].map(i => c[i] + d[i] * h[i]); P.push(T ? T(p, 1) : p); N.push(T ? T(n, 0) : n); } this.quad(P, N, k); }
  }
  /** something turned on a lathe about the x axis at (y, z): points [x, r], n sides; outward is where the line has its left */
  lathe(P, y, z, n, k, {from = 0, to = 2 * PI, crease = 0} = {}) {
    const N = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    for (let i = 0; i < P.length - 1; i++) { const l = hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) || 1, own = [(P[i + 1][1] - P[i][1]) / l, -(P[i + 1][0] - P[i][0]) / l], look = Array.isArray(k) ? k[i] : k; if (!look) continue; const na = crease ? own : N[i], nb = crease ? own : N[i + 1];
      for (let j = 0; j < n; j++) { const a = mix(from, to, j / n), b = mix(from, to, (j + 1) / n), at = (q, t) => [q[0], y + q[1] * sin(t), z + q[1] * cos(t)], no = (q, t) => [q[0], q[1] * sin(t), q[1] * cos(t)], co = (q, t) => [q[1] * cos(t), q[1] * sin(t)]; this.quad([at(P[i], a), at(P[i], b), at(P[i + 1], b), at(P[i + 1], a)], [no(na, a), no(na, b), no(nb, b), no(nb, a)], look, [co(P[i], a), co(P[i], b), co(P[i + 1], b), co(P[i + 1], a)]); } }
  }
}
/** the license plates: a sheet of invented ones in the fourth channel of the picture of lines, w x h points each, `across` in a row. cars.js writes them */
export const PLATES = {w: 128, h: 64, across: 8, rows: 4};
const ST = [[0, 0], [1, 0], [1, 1], [0, 1]], NOLINE = [0, 0], SIDES = [['x', [0, 0, -1], [0, 1, 0], [1, 0, 0]], ['X', [0, 0, 1], [0, 1, 0], [-1, 0, 0]], ['y', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['Y', [1, 0, 0], [0, 0, 1], [0, -1, 0]], ['z', [1, 0, 0], [0, 1, 0], [0, 0, 1]], ['Z', [-1, 0, 0], [0, 1, 0], [0, 0, -1]]];   // small letter: the side toward plus
const turn = ([x, y, z, a = 0, b = 0, c = 0]) => { const A = cos(a), a1 = sin(a), B = cos(b), b1 = sin(b), C = cos(c), c1 = sin(c); return (p, w) => { let [X, Y, Z] = p; [Y, Z] = [Y * A - Z * a1, Y * a1 + Z * A]; [X, Z] = [X * B + Z * b1, Z * B - X * b1]; [X, Y] = [X * C - Y * c1, X * c1 + Y * C]; return [X + x * w, Y + y * w, Z + z * w]; }; };

/* ---------- the pictures of the lines: gaps of doors, bonnet and tailgate as distances in one small picture, sharp at any distance. A cell is 9 mm. Every body has a stripe: the side (z, y), the back (x, y), the bonnet from above (x, z) ---------- */
export const SHEET = {wide: 1024, high: 800, cell: .009, reach: .063, row: 200}, CELL = SHEET.cell;
const VIEW = {side: (k, p) => [(p[2] + 2.42) / CELL + 1, k * SHEET.row + (p[1] - .10) / CELL + 1], back: (k, p) => [541 + (p[0] + .92) / CELL, k * SHEET.row + (p[1] - .10) / CELL + 1], top: (k, p) => [747 + (p[0] + .92) / CELL, k * SHEET.row + (2.38 - p[2]) / CELL + 1]};
const uvOf = q => [q[0] / SHEET.wide, q[1] / SHEET.high]; NOLINE[0] = 1000.5 / SHEET.wide; NOLINE[1] = 790.5 / SHEET.high;
/** a closed line with rounded corners: [[x, y, radius], ...] becomes short straight pieces */
const rounded = P => { const o = []; P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], r = p[2] ?? 0; if (!r) { o.push([p[0], p[1]]); return; } const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = hypot(...u), lv = hypot(...v), t = min(r, lu * .5, lv * .5), A = [p[0] + u[0] / lu * t, p[1] + u[1] / lu * t], B = [p[0] + v[0] / lv * t, p[1] + v[1] / lv * t]; for (let k = 0; k <= 6; k++) { const s = k / 6, q = 1 - s; o.push([q * q * A[0] + 2 * q * s * p[0] + s * s * B[0], q * q * A[1] + 2 * q * s * p[1] + s * s * B[1]]); } }); return o; };
/** all lines of all bodies: 4 numbers of 8 bits per cell, 128 on the line, smaller inside. LINES[kind] = [[view, channel, points], ...] */
export function drawLines(all) {
  const {wide, high, row, reach} = SHEET, D = new Uint8Array(wide * high * 4).fill(255), F = new Float32Array(wide * row * 4), R = Math.ceil(reach / CELL);
  all.forEach((shapes, k) => {
    F.fill(1);
    for (const [view, ch, pts] of shapes) {
      const Q = rounded(pts).map(p => { const q = VIEW[view](k, view === 'side' ? [0, p[1], p[0]] : view === 'back' ? [p[0], p[1], 0] : [p[0], 0, p[1]]); return [q[0], q[1] - k * row]; }), n = Q.length, xs = Q.map(q => q[0]), ys = Q.map(q => q[1]), x0 = max(0, floor(min(...xs)) - R), x1 = min(wide - 1, Math.ceil(max(...xs)) + R), y0 = max(0, floor(min(...ys)) - R), y1 = min(row - 1, Math.ceil(max(...ys)) + R), near = new Float32Array((x1 - x0 + 1) * (y1 - y0 + 1)).fill(1), W = x1 - x0 + 1;
      for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1; for (let y = max(y0, floor(min(a[1], b[1])) - R); y <= min(y1, max(a[1], b[1]) + R); y++) for (let x = max(x0, floor(min(a[0], b[0])) - R); x <= min(x1, max(a[0], b[0]) + R); x++) { const px = x + .5 - a[0], py = y + .5 - a[1], t = lim((px * dx + py * dy) / l2), d = hypot(px - t * dx, py - t * dy) * CELL, o = (y - y0) * W + x - x0; if (d < near[o]) near[o] = d; } }
      for (let y = y0; y <= y1; y++) { const cuts = []; for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n]; if (a[1] > y + .5 !== b[1] > y + .5) cuts.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } for (let x = x0; x <= x1; x++) { const d = near[(y - y0) * W + x - x0], inside = cuts.filter(c => c > x + .5).length & 1, o = (y * wide + x) * 4 + ch, s = inside ? -d : d; if (abs(s) < abs(F[o]) || s < 0) F[o] = s; } }
    }
    const from = k * row * wide * 4; for (let i = 0; i < row * wide * 4; i++) D[from + i] = max(0, min(255, round(128 + F[i] / reach * 127)));
  });
  return D;
}

/* ---------- the parts every car is put together from ---------- */
/** the skin up to the upper edge. (u, q): u as in ring(), q the height in meters as at the doors; above ref - fil it bends over: q runs from there through one more unit into the lid */
function shellOf(B) {
  const H = B.ref - B.fil, kn = B.knee, {r: R, arch, front, back} = B.wheel, s = B.shape;
  const at = (u, q) => {
    let h = q, d = 0; if (q > H) { const a = (q - H) * PI / 2; h = H + B.fil * sin(a); d = B.fil * (1 - cos(a)); } const w = B.w(h) - d, o = ring(u, {...s, w, f: B.f(h) - d, r: B.r(h) + d, xf: w - s.cf, xr: w - s.cr}); let x = o[0]; const z = o[1], y = h < kn ? h : kn + (h - kn) * (B.top(z) - kn) / (B.ref - kn);
    if (B.flare && u > 1.9 && u < 3.1) for (const c of [front, back]) { const D = hypot(z - c, y - R) - arch; x += sign(x) * B.flare * Math.exp(-((max(D, 0) / .05) ** 2)) * ease(-.2, .1, y - R + .3); } return [x, y, z];
  };
  /** the u of a place on the side, and the q of a true height at z */
  at.u = z => 2 + (z - s.sf) / (s.sr - s.sf); at.q = (y, z) => y < kn ? y : kn + (y - kn) * (B.ref - kn) / (B.top(z) - kn); at.H = H; at.lid = H + 1; return at;
}
/** the glass house on it. v: 0 at the belt to 1 at the edge of the roof, then through one more unit into the roof */
function houseOf(B, A) {
  const {base, top, high, fil, bulge = .012} = B.house, at = (u, v, z = null) => {
    const t = min(v, 1), p = {}; for (const k in base) p[k] = mix(base[k], top[k], t); p.w += bulge * 4 * t * (1 - t); let up = 0; if (v > 1) { const a = (v - 1) * PI / 2, d = fil * (1 - cos(a)); up = fil * sin(a); p.w -= d; p.f -= d; p.r += d; p.xf -= d; p.xr -= d; p.sf -= d; p.sr += d; }
    const o = z === null ? ring(u, p) : [flank(z, p), z], y0 = B.top(o[1]) + .006; return [o[0], mix(y0, high(o[1]), t) + up, o[1]];
  };
  at.start = v => mix(base.sf, top.sf, v); at.end = v => mix(base.sr, top.sr, v); return at;
}
/** something drawn along the skin: line(u) = {p, n}, profile = [[out, up], ...] from below and behind over the outside to the top, one look per step or one for all */
function sweep(m, line, us, profile, k, {cap = false, soft = .6} = {}) {
  const L0 = us.map(line), seg = profile.slice(1).map((b, i) => { const a = profile[i], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), pt = (l, q) => [l.p[0] + l.n[0] * q[0], l.p[1] + q[1], l.p[2] + l.n[2] * q[0]], no = (l, q) => unit([l.n[0] * q[0], q[1], l.n[2] * q[0]]);
  seg.forEach((s, j) => { const look = Array.isArray(k) ? k[j] : k; if (!look) return; const a = seg[j - 1] ?? s, b = seg[j + 1] ?? s, na = [mix(s[0], (s[0] + a[0]) / 2, soft), mix(s[1], (s[1] + a[1]) / 2, soft)], nb = [mix(s[0], (s[0] + b[0]) / 2, soft), mix(s[1], (s[1] + b[1]) / 2, soft)]; for (let i = 0; i < us.length - 1; i++) { const p = L0[i], q = L0[i + 1]; m.quad([pt(p, profile[j]), pt(q, profile[j]), pt(q, profile[j + 1]), pt(p, profile[j + 1])], [no(p, na), no(q, na), no(q, nb), no(p, nb)], look, [[us[i], j], [us[i + 1], j], [us[i + 1], j + 1], [us[i], j + 1]]); } });
  if (cap) for (const [e, w] of [[0, 1], [us.length - 1, 0]]) { if (cap === 'end' && w) continue; const l = L0[e], look = Array.isArray(k) ? k[0] : k, P = profile.map(q => pt(l, q)); for (let i = 1; i < P.length - 1; i += 2) { const D = P[min(P.length - 1, i + 2)]; if (w) m.flat(P[0], D, P[i + 1], P[i], look); else m.flat(P[0], P[i], P[i + 1], D, look); } }
}
/** a line along the skin for sweep(): the place at height q and which way is out, seen from above */
const along = (A, q) => u => { const p = A(u, q), a = A(u - .01, q), b = A(u + .01, q), t = unit([b[0] - a[0], 0, b[2] - a[2]]); return {p, n: [-t[2], 0, t[0]]}; };
/** the edge of a rectangle in (u, q), counterclockwise, n points a side */
const rim = (u0, u1, q0, q1, n = 1) => { const o = []; for (let i = 0; i < n; i++) o.push([mix(u0, u1, i / n), q0]); for (let i = 0; i < n; i++) o.push([u1, mix(q0, q1, i / n)]); for (let i = 0; i < n; i++) o.push([mix(u1, u0, i / n), q1]); for (let i = 0; i < n; i++) o.push([u0, mix(q1, q0, i / n)]); o.push([u0, q0]); return o; };
/** a pit with walls, d deep */
function pit(m, f, R, d, k) { const In = lift(f, -d); m.band(R.map(r => f(...r)), R.map(r => In(...r)), k); }
/** something flat that stands out by d with its own edge */
function pad(m, f, u0, u1, q0, q1, d, k, {nu = 1, nq = 1, edge = k, n = 1} = {}) { const Up = lift(f, d), R = rim(u0, u1, q0, q1, n); m.band(R.map(r => f(...r)), R.map(r => Up(...r)), edge); m.patch(Up, list(u0, u1, nu), list(q0, q1, nq), k); }
/** a window in a sheet f(s, t), s and t 0 to 1: the frame around it, the rubber, the pane. edge = [front, back, below, above] in meters, round = radius of its corners */
function pane(m, g, f, {edge, round: rad = .05, frame = L.paint, seal = L.rubber, glass = L.pane, nu = 2, nv = 2, near = true, inset = .009, sealWide = .013}) {
  const Lt = hypot(...sub3(f(.5, 1), f(.5, 0))), Ls = t => hypot(...sub3(f(1, t), f(0, t))), place = (a, b, more = 0) => { const t = mix((edge[2] - more) / Lt, 1 - (edge[3] - more) / Lt, b), l = Ls(t); return [mix((edge[0] - more) / l, 1 - (edge[1] - more) / l, a), t]; };
  const n = near && rad ? 2 : 0, hole = [], out = [], wa = b => rad / max(.1, Ls(b) - edge[0] - edge[1]), wb = rad / max(.1, Lt - edge[2] - edge[3]);
  for (const [a, b, da, db, t0] of [[0, 0, 1, 1, PI], [1, 0, -1, 1, 1.5 * PI], [1, 1, -1, -1, 0], [0, 1, 1, -1, PI / 2]]) { if (!n) { hole.push([a, b]); out.push([a, b]); continue; } for (let i = 0; i <= n; i++) { const t = t0 + i / n * PI / 2, pa = a + (da + cos(t)) * wa(b), pb = b + (db + sin(t)) * wb; hole.push([pa, pb]); const c = place(pa, pb); out.push(i === n / 2 ? [a, b] : (i < n / 2) === (a === b) ? [a, c[1]] : [c[0], b]); } }
  hole.push(hole[0]); out.push(out[0]); const N = p => facing(f, ...p), at = hole.map(h => place(...h, near ? sealWide : 0)); for (let i = 0; i < hole.length - 1; i++) { const q = [out[i], out[i + 1], at[i + 1], at[i]]; m.quad(q.map(p => f(...p)), q.map(N), frame); }
  if (near) { const dn = lift(f, -inset - .003); m.band(at.map(h => f(...h)), hole.map(h => dn(...place(...h))), seal); }
  const In = lift(f, near ? -inset : -.002); g.patch((a, b) => In(...place(a, b)), list(0, 1, near ? nu : max(1, nu >> 1)), list(0, 1, near ? nv : 1), glass);
}
/** a wheel, x: its outer face. The holes or spokes of the disc are drawn by the material */
function wheel(m, {r: R, wide}, x, z, near, style) {
  const d = R * .66, look = {...L.steel, c: style ? [.42, .43, .44] : [.36, .35, .33], tag: TAG.disc + style};
  if (near) m.lathe([[x - .016, 0], [x - .034, d * .93], [x - .006, d * 1.02], [x - .002, R * .92], [x - .030, R], [x - wide + .02, R]], R, z, 14, [look, L.steel, L.tire, L.tire, L.tire]); else m.lathe([[x - .025, 0], [x - .020, d], [x - .006, R * .98], [x - wide, R * .98]], R, z, 10, [look, L.tire, L.tire]);
}

/* ---------- the bodies as numbers. top: how high the upper edge of the skin runs along the car, w f r: half width, front and back at each height, house: the foot and the roof edge of the glass house ---------- */
const BODY = {
  // small, round, from the nineties: everything bends, bumpers in the car's color, wide lamps around the corners
  hatch: {
    ref: .93, fil: .040, knee: .665, low: .225, lowF: .27, lowR: .28, flare: .012, rows: [.80], wheel: {r: .298, wide: .18, arch: .334, front: 1.235, back: -1.245, style: 2},
    top: curve([[-2, .962], [-1.3, .958], [0, .930], [.95, .905], [1.45, .815], [1.8, .725], [2, .675]]), w: curve([[.17, .752], [.31, .812], [.48, .836], [.66, .840], [.80, .828], [.93, .792]]),
    f: curve([[.17, 1.88], [.30, 1.945], [.46, 1.955], [.665, 1.93], [.93, 1.83]]), r: curve([[.17, -1.86], [.32, -1.925], [.52, -1.935], [.75, -1.915], [.93, -1.865]]), shape: {k: .58, tf: .09, tr: .07, bf: .15, br: .09, cf: .24, cr: .20, sf: 1.63, sr: -1.68}, cowl: .97, crown: .050, hump: .030,
    house: {base: {w: .755, f: 1.03, bf: .20, xf: .60, sf: .70, r: -1.86, br: .09, xr: .56, sr: -1.60, tf: 0, tr: .05, k: .6}, top: {w: .570, f: .235, bf: .11, xf: .42, sf: .03, r: -1.34, br: .07, xr: .42, sr: -1.15, tf: 0, tr: .03, k: .6}, high: curve([[-1.35, 1.318], [-.6, 1.372], [.25, 1.350]]), fil: .055, dome: .030, bulge: .022}, posts: [[-.315, -.36]],
    extras: {z: .50, y: .985, body: 'paint', flap: 'paint', handles: [[-.20, .795]], seats: [[-.16, .42, .52], [-1.02, .44, .42]], wheelAt: [.36, .83, .28], dash: [.70, .90, .66]},
  },
  // an old boxy station wagon: upright windows, a hard shoulder line, thick steel bumpers, rails on the roof
  wagon: {
    ref: .905, fil: .022, knee: .69, low: .235, lowF: .30, lowR: .30, flare: .010, rows: [.765, .790], wheel: {r: .315, wide: .185, arch: .358, front: 1.44, back: -1.24, style: 0},
    top: curve([[-2.3, .893], [-1.1, .905], [.2, .905], [.86, .892], [1.6, .832], [2.05, .780], [2.3, .748]]), w: curve([[.18, .792], [.30, .834], [.46, .854], [.62, .860], [.765, .861, 1], [.790, .848, 1], [.905, .834]]),
    f: curve([[.18, 2.14], [.34, 2.19], [.50, 2.205], [.69, 2.215], [.905, 2.18]]), r: curve([[.18, -2.12], [.34, -2.175], [.50, -2.195], [.76, -2.20], [.905, -2.185]]), shape: {k: .62, tf: .06, tr: .05, bf: .055, br: .035, cf: .10, cr: .085, sf: 2.05, sr: -2.07}, cowl: .90, crown: .030, hump: .022,
    house: {base: {w: .802, f: .835, bf: .10, xf: .715, sf: .66, r: -2.165, br: .03, xr: .70, sr: -2.06, tf: 0, tr: .02, k: .6}, top: {w: .660, f: .275, bf: .075, xf: .565, sf: .125, r: -2.02, br: .03, xr: .565, sr: -1.92, tf: 0, tr: .02, k: .6}, high: curve([[-2.1, 1.365], [-.9, 1.392], [.3, 1.372]]), fil: .035, dome: .035, bulge: .012}, posts: [[-.255, -.285], [-1.105, -1.10]],
    extras: {z: .455, y: .965, body: 'plastic', flap: 'plastic', handles: [[-.145, .725], [-.985, .725]], seats: [[-.24, .42, .52], [-1.10, .48, .46]], wheelAt: [.37, .82, .20], dash: [.55, .885, .70]},
  },
};
BODY.van = {   // a surfer's van: one tall round box in two colors, curtains behind the windows, a board on the roof
  ref: 1.06, fil: .030, knee: .715, low: .27, lowF: .33, lowR: .33, flare: .012, two: .86, rows: [.86], wheel: {r: .315, wide: .18, arch: .362, front: 1.26, back: -1.17, style: 1},
  top: () => 1.06, w: curve([[.20, .790], [.36, .846], [.56, .872], [.80, .877], [1.06, .848]]), f: curve([[.20, 1.99], [.36, 2.065], [.60, 2.10], [.82, 2.09], [1.06, 2.02]]), r: curve([[.20, -2.06], [.36, -2.12], [.62, -2.145], [.86, -2.14], [1.06, -2.105]]), shape: {k: .58, tf: .05, tr: .04, bf: .15, br: .06, cf: .32, cr: .20, sf: 1.70, sr: -1.90},
  house: {base: {w: .824, f: 1.985, bf: .15, xf: .68, sf: 1.70, r: -2.082, br: .05, xr: .64, sr: -1.89, tf: .03, tr: .02, k: .58}, top: {w: .722, f: 1.50, bf: .13, xf: .585, sf: 1.22, r: -1.99, br: .05, xr: .54, sr: -1.80, tf: 0, tr: .02, k: .58}, high: curve([[-2.1, 1.655], [-1.2, 1.690], [.9, 1.690], [1.6, 1.665]]), fil: .075, dome: .045, bulge: .020}, posts: [[.62, .55], [-.60, -.62]], curtains: true,
  extras: {z: 1.36, y: 1.12, body: 'plastic', flap: 'chrome', handles: [[.72, .92], [.46, .92]], seats: [[.62, .46, .66]], wheelAt: [.40, 1.02, 1.12], dash: [1.50, 1.04, .72]},
};
/** where the light of a car comes from: [to the side, up, ahead] of the head lamps and of the tail lamps */
export const LAMPS = [{head: [.60, .60, 1.86], tail: [.70, .78, -1.86]}, {head: [.61, .64, 2.23], tail: [.76, .70, -2.22]}, {head: [.56, .70, 2.05], tail: [.74, .72, -2.10]}];
/** the lines, [view, channel, points with a radius each]. side (z, y), back (x, y), top (x, z). What touches lies in different channels */
export const LINES = [
  [['side', 0, [[.84, .27, .06], [.86, .62, .10], [.80, .915], [.73, .945], [.10, 1.330, .05], [-.33, 1.352, .02], [-.315, .92], [-.36, .60, .20], [-.40, .27, .06]]], ['side', 2, [[-1.50, .70, .03], [-1.36, .70, .03], [-1.36, .83, .03], [-1.50, .83, .03]]], ['back', 0, [[-.60, .585, .05], [.60, .585, .05], [.655, .90, .02], [.47, 1.30, .06], [-.47, 1.30, .06], [-.655, .90, .02]]], ['top', 0, [[-.70, 1.02, .02], [.70, 1.02, .02], [.60, 1.80, .16], [-.60, 1.80, .16]]]],
  [['side', 0, [[.80, .275, .05], [.80, .895], [.70, .930], [.185, 1.352, .03], [-.279, 1.362], [-.254, .90], [-.250, .275, .05]]], ['side', 1, [[-.257, .275, .05], [-.262, .90], [-.290, 1.362], [-1.085, 1.366, .03], [-1.095, .90], [-1.095, .735, .05], [-.965, .665, .10], [-.850, .48, .10], [-.838, .275, .04]]], ['side', 2, [[-1.62, .62, .012], [-1.47, .62, .012], [-1.47, .745, .012], [-1.62, .745, .012]]], ['back', 0, [[-.655, .497, .03], [.655, .497, .03], [.660, .90], [.575, 1.345, .04], [-.575, 1.345, .04], [-.660, .90]]], ['top', 0, [[-.745, .955], [.745, .955], [.725, 2.105, .04], [-.725, 2.105, .04]]]],
  [['side', 0, [[1.545, .74], [1.60, .86, .02], [1.60, 1.07], [1.165, 1.655, .04], [.558, 1.675, .02], [.605, 1.05], [.605, .32, .05], [.84, .32, .03], [.90, .52, .08], [1.10, .70, .12]]], ['side', 1, [[.585, .32, .05], [.585, 1.05], [.535, 1.675, .02], [-.60, 1.675, .02], [-.585, 1.05], [-.585, .32, .05]]], ['side', 2, [[-1.72, .66, .03], [-1.58, .66, .03], [-1.58, .79, .03], [-1.72, .79, .03]]], ['back', 0, [[-.60, .56, .06], [.60, .56, .06], [.63, 1.05], [.53, 1.62, .07], [-.53, 1.62, .07], [-.63, 1.05]]]],
];

/* ---------- putting a body together ---------- */
const uniq = a => [...a].sort((x, y) => y - x).filter((v, i, l) => !i || abs(v - l[i - 1]) > .02);
function build(kind, near) {
  const B = BODY[KINDS[kind]], m = new Mold(), g = new Mold(), A = shellOf(B), H = houseOf(B, A), W = B.wheel, yc = W.r, s = B.shape, view = n => p => uvOf(VIEW[n](kind, p)), C = {B, near, m, g, A, H, side: view('side'), back: view('back'), top: view('top')}; m.twice = true;
  // the skin of the sides, the wheel arches cut out of its lower edge
  const nA = near ? 8 : 4, cuts = []; for (const c of [W.front, W.back]) for (let i = 0; i <= nA; i++) cuts.push(c + W.arch * cos(i / nA * PI));
  const zs = uniq([s.sf, s.sr, ...(near ? [mix(s.sf, W.front + W.arch, .5), .05, mix(s.sr, W.back - W.arch, .5)] : []), ...cuts]), zOf = u => mix(s.sf, s.sr, u - 2), low = (z, mid) => { for (const c of [W.front, W.back]) if (abs(mid - c) < W.arch) return yc + sqrt(max(0, W.arch ** 2 - (z - c) ** 2)); return B.low; };
  const bend = near && B.fil > .035 ? [A.H, A.H + .5, A.lid] : near ? [A.H, A.lid] : [A.lid], up = near ? [B.knee, ...B.rows, ...bend] : [B.knee, B.rows.at(-1), A.lid], vs = [...(near ? [0, .33] : [0]), ...up.map((_, i) => i + 1)]; m.lines = C.side; C.bend = bend;
  m.patch(A, zs.map(A.u), vs, B.two ? (u, v) => v > 1 && up[floor(v) - 1] >= B.two - .001 ? L.cream : L.paint : L.paint, {nudge: .06, to: (u, v, mu) => [u, v <= 1 ? mix(low(zOf(u), zOf(mu)), B.knee, v) : up[round(v) - 1]]});
  // the edge of each arch turned in, the well behind it, the wheel
  m.lines = null; for (const [c, part] of [[W.front, 1], [W.back, 3]]) {
    const n = near ? 8 : 4, a = [], b = [], w = [], N = [], t0 = -Math.asin(min(.9, (yc - B.low) / W.arch)); for (let i = 0; i <= n; i++) { const t = mix(t0, PI - t0, i / n), z = c + W.arch * cos(t), y = yc + W.arch * sin(t), p = A(A.u(z), y); a.push(p); b.push([p[0] - .032, y, z]); w.push([p[0] - .34, y + .01, z]); N.push([0, -sin(t), -cos(t)]); }
    m.band(b, a, L.dim, N); m.band(w, b, L.well, N); if (near) for (let i = 0; i < n / 2; i += 2) m.flat(w[i], w[i + 2], w[n - i - 2], w[n - i], L.well); m.part = part; wheel(m, W, B.w(yc) - .012, c, near, W.style); m.part = 0; }
  // the floor: nobody looks up from below, but light must not come through
  m.twice = false; m.flat([-.72, B.low + .02, s.sr], [.72, B.low + .02, s.sr], [.72, B.low + .02, s.sf], [-.72, B.low + .02, s.sf], L.well); m.twice = true;
  ENDS[KINDS[kind]](C); if (near) inside(C); return {solid: pack(m), glass: pack(g)};
}
/** the bonnet, a sheet from the upper edge of the front to the windscreen, and the dark panel with the wipers behind it */
function bonnet({B, m, A, H, near, top}) {
  const uc = A.u(B.cowl), e = A(uc, A.lid), f0 = A(0, A.lid), zc = B.cowl + .055, yc = e[1] + B.crown, back = a => [a * e[0], mix(yc, e[1], a * a * a), mix(zc, B.cowl, a * a)], F = sheet(a => A(2 * a, A.lid), back, t => A(2 + t * (uc - 2), A.lid), t => [0, mix(f0[1], yc, t) + B.hump * sin(PI * lim(t)), mix(f0[2], zc, t)]);
  m.lines = top; m.patch(F, near ? [0, .3, .5, .75, 1] : [0, .5, 1], near ? [0, .12, .35, .65, 1] : [0, .35, 1], B.two ? L.cream : L.paint, {e: .003}); m.lines = null;
  const P = list(0, 1, near ? 4 : 1), a = P.map(back), b = P.map(q => H(2 * q, 0)); m.band(a, b, L.plastic); if (!near) return;
  m.twice = false; for (const x of [.10, -.56]) { const p = k => { const q = H(2 * abs(x + k * .52) / .8, .035 + .02 * k); return [x + k * .52, q[1] + .012, q[2] + .022]; }, a = p(0), b = p(1); m.flat([a[0], a[1] - .008, a[2] + .008], [b[0], b[1] - .008, b[2] + .008], add3(b, [0, .012, 0]), add3(a, [0, .012, 0]), L.rubber); } m.twice = true;
}
/** the ledge under the side windows, posts, windows, roof */
function house({B, m, g, A, H, near, side, back}, {frame = L.paint, last = L.paint, rear, round: R = 0, first = R}) {
  const h = B.house, n1 = near ? [0, .5, 1] : [0, 1], skin = B.two ? L.cream : L.paint; m.twice = g.twice = true;
  m.lines = side; const zs = uniq([B.cowl, h.base.sf, -.25, h.base.sr]); m.band(zs.map(z => A(A.u(z), A.lid)), zs.map(z => z > h.base.sf ? H(1.75, 0) : H(2.5, 0, z)), frame); m.lines = null; const us = list(3, 5, near ? 4 : 2); m.band(us.map(u => A(u, A.lid)), us.map(u => H(u, 0)), skin);
  m.lines = side; m.patch(H, near ? [1, 1.5, 2] : [1, 2], n1, skin, {e: .01}); m.patch(H, near ? [3, 3.5, 4] : [3, 4], n1, skin, {e: .01});
  const cut = [v => H.start(v), ...B.posts.map(p => v => mix(p[0], p[1], v)), v => H.end(v)]; for (let i = 0; i < cut.length - 1; i++) { const end = i === cut.length - 2; pane(m, g, (a, t) => H(2.5, t, mix(cut[i](t), cut[i + 1](t), a)), {edge: [i ? .040 : .030, end ? rear.post ?? .06 : .040, .018, .050], round: end ? R || .03 : i ? R : first, frame: end ? last : frame, near, nu: near ? 2 : 1, nv: near ? 2 : 1}); if (B.curtains && i) for (const [a0, a1] of i === 1 ? [[.05, .34], [.72, .95]] : [[.05, .95]]) { const f = (a, t) => H(2.5, t, mix(cut[i](t), cut[i + 1](t), a)), w = (a, t) => { const p = f(a, t); return [p[0] - .035 - .014 * cos(a * 56), p[1], p[2]]; }; m.lines = null; m.patch(w, list(a0, a1, near ? round((a1 - a0) * 9) : 1), [.05, .92], L.curtain, {e: .008}); m.lines = side; } }
  m.twice = g.twice = false; m.lines = null; pane(m, g, (a, t) => H(2 * a - 1, t), {edge: [.022, .022, .020, .045], round: .05, near, nu: 4, nv: 2, frame: skin}); m.lines = back; pane(m, g, (a, t) => H(4 + 2 * a, t), {near, nu: 4, nv: 2, frame: skin, ...rear}); m.twice = g.twice = true; m.lines = null;
  // over the bend into the roof
  m.patch(H, near ? [0, .6, 1, 1.5, 2, 2.33, 2.67, 3, 3.5, 4, 4.4, 5] : [0, 1, 2, 2.5, 3, 4, 5], near ? [1, 1.5, 2] : [1, 2], skin, {e: .01}); const E = u => H(u, 2), f0 = E(0), r0 = E(5), roof = sheet(a => E(2 * a), a => E(5 - 2 * a), t => E(2 + t), t => { const z = mix(f0[2], r0[2], t); return [0, mix(f0[1], r0[1], t) + h.dome * (1 - (2 * t - 1) ** 4) + h.high(z) - mix(h.high(f0[2]), h.high(r0[2]), t), z]; }); m.patch(roof, near ? [0, .5, 1] : [0, 1], near ? [0, .1, .35, .65, .9, 1] : [0, .5, 1], skin, {e: .004});
}
/** a rectangular lamp in the skin: walls, bowl, bulb, ribbed glass over it */
function lamp({m, g, A, near}, u0, u1, q0, q1, deep, nu = 4) {
  const f = (a, b) => A(mix(u0, u1, a), mix(q0, q1, b)); if (!near) { m.patch(lift(f, -.004), nu > 4 ? [0, .5, 1] : [0, 1], [0, 1], L.bowl); return; }
  m.patch(lift(f, (a, b) => -.004 - deep * max(0, 1 - ((2 * a - 1) ** 2 * .5 + (2 * b - 1) ** 2 * .5)) ** .8), nu > 4 ? [0, .1, .3, .5, .7, .9, 1] : [0, .15, .5, .85, 1], [0, .25, .75, 1], L.bowl); const c = lift(f, -deep * .55)(.42, .5); m.block(c[0] - .013, c[0] + .013, c[1] - .013, c[1] + .013, c[2] - .02, c[2] + .014, L.white, {soft: .8, skip: 'Z'});
  g.patch(lift(f, (a, b) => .003 + .006 * (1 - (2 * a - 1) ** 4) * (1 - (2 * b - 1) ** 4)), nu > 4 ? [0, .2, .4, .6, .8, 1] : [0, .5, 1], [0, .5, 1], L.lens);
}
/** a tail lamp standing out of the skin, cut into fields from below to above: [up to which share of the height, surface] */
function tail({m, A, near}, u0, u1, q0, q1, fields) {
  const Up = lift(A, near ? .014 : .004), us = near ? list(u0, u1, 4) : [u0, mix(u0, u1, .6), u1]; let a = q0; if (near) { const R = rim(u0, u1, q0, q1, 2); m.band(R.map(r => A(...r)), R.map(r => Up(...r)), L.red); }
  for (const [share, k] of near ? fields : [fields.at(-1)]) { const b = mix(q0, q1, share); m.patch(Up, us, [a, b], k); a = b; }
}
/** the license plate at the back, as wide and high as in California, in a narrow frame. Its middle half is built and mirrored, but the picture on it runs through (Mold.corner) */
function plate({m, A, near}, q0, frame) { const q1 = q0 + .150, q = (q0 + q1) / 2, at = x => { let a = 4, b = 5; for (let i = 0; i < 20; i++) { const u = (a + b) / 2; if (A(u, q)[0] > x) a = u; else b = u; } return a; }, half = .151; if (near) pad(m, A, at(half + .012), 5, q0 - .011, q1 + .011, .003, frame); m.sign = {half, y0: A(5, q0)[1], y1: A(5, q1)[1]}; pad(m, A, at(half), 5, q0, q1, .008, L.plate, {edge: L.plastic}); m.sign = null; }
const inside4 = (h, u, q) => u > h[0] && u < h[1] && q > h[2] && q < h[3];
/** mirror on its arm, door handles, seats, headrests, dashboard, steering wheel */
function inside({B, m, A, H}) {
  const {z, y, body, handles, flap} = B.extras, p = H(2.5, 0, z), x = p[0] + .035; m.lines = null; m.twice = true;
  // mirror: a foot at the corner of the window, a short arm, a shell that is round in front, the glass facing back
  m.flat([p[0] + .006, y - .075, z - .07], [p[0] + .006, y - .075, z + .075], [p[0] + .002, y - .02, z + .045], [p[0] - .010, y + .02, z - .07], L.plastic); m.block(p[0] - .01, x + .05, y - .035, y - .008, z - .022, z + .022, L.plastic, {soft: .5, skip: 'X'});
  const cx = x + .098, a = .070, b = .047, S = (u, v) => { const t = u * PI * 2, k = sin(v * PI / 2), q = cos(v * PI / 2), e = 2.2, c = cos(t), s1 = sin(t), r = (abs(c) ** e + abs(s1) ** e) ** (-1 / e); return [cx - a * r * c * k, y + .022 + b * r * s1 * k, z - .025 + .085 * q]; }; m.patch(S, list(0, 1, 10), [.05, .45, .8, 1], L[body], {e: .01, flip: true});
  const round = (k, d) => { const t = -(k + .5) / 10 * PI * 2, c = cos(t), s1 = sin(t), r = (abs(c) ** 2.2 + abs(s1) ** 2.2) ** (-1 / 2.2); return [cx + a * k1 * r * c, y + .022 + b * k1 * r * s1, z - d]; }; let k1 = 1; const rimO = list(0, 10, 10).map(k => round(k, .0252)); k1 = .90; const rimI = list(0, 10, 10).map(k => round(k, .0270)); for (let k = 0; k < 10; k++) m.flat(rimO[k], rimO[k + 1], rimI[k + 1], rimI[k], L.rubber); for (let k = 1; k < 9; k += 2) m.flat(rimI[0], rimI[k], rimI[k + 1], rimI[k + 2], L.mirror);   // a small oval glass in a thin rim
  // handles: a dark hollow with a flap in it
  for (const [hz, hy] of handles) { const f = (u, v) => A(A.u(hz + .068 - u * .136), A.q(hy + (v - .5) * .040, hz)); m.patch(lift(f, .0015), [0, 1], [0, 1], L.dark); const o = f(.5, .5); m.block(o[0] + .002, o[0] + .022, o[1] - .004, o[1] + .016, hz - .062, hz + .062, L[flap], {soft: .5, skip: 'X'}); }
  // inside: dark shapes against the evening
  const {seats, wheelAt, dash} = B.extras; for (const [sz, wide, back] of seats) { m.block(.12, .08 + wide, .44, .50 + back, sz - .15, sz - .01, L.seat, {soft: .55, skip: 'Y'}); m.block(.10 + wide * .30, .10 + wide * .70, .49 + back, .665 + back, sz - .15, sz - .06, L.seat, {soft: .6, skip: 'Y'}); }
  m.twice = false; const d = dash, w = d[2]; m.quad([[-w, d[1] + .02, d[0] + .16], [w, d[1] + .02, d[0] + .16], [w, d[1] - .02, d[0] - .30], [-w, d[1] - .02, d[0] - .30]], [[0, .9, -.4], [0, .9, -.4], [0, 1, 0], [0, 1, 0]], L.trim); m.flat([-w, d[1] - .24, d[0] - .27], [-w, d[1] - .02, d[0] - .30], [w, d[1] - .02, d[0] - .30], [w, d[1] - .24, d[0] - .27], L.trim); m.block(.20, .54, d[1] - .02, d[1] + .055, d[0] - .27, d[0] - .08, L.trim, {soft: .5, skip: 'YZ'});
  const [sx, sy, sz] = wheelAt, T = turn([sx, sy, sz, .42, 0, 0]), n = 10; for (let i = 0; i < n; i++) { const q = (k, r, o) => T([cos(k / n * 2 * PI) * r, sin(k / n * 2 * PI) * r, o], 1), no = (k, o) => T(unit([cos(k / n * 2 * PI) * .3, sin(k / n * 2 * PI) * .3, o]), 0); m.quad([q(i, .166, 0), q(i, .194, 0), q(i + 1, .194, 0), q(i + 1, .166, 0)], [no(i, 1), no(i, 1), no(i + 1, 1), no(i + 1, 1)], L.trim); } m.flat(T([-.17, -.03, 0], 1), T([.17, -.03, 0], 1), T([.17, .02, 0], 1), T([-.17, .02, 0], 1), L.trim); m.twice = true;
}
/** front and back of each body */
const ENDS = {
  hatch(C) {
    const {B, m, A, near} = C;
    // front: lamps drawn around the corner, a slim slot between them, a soft bumper in the car's color
    const F = [.70, 1.62, .545, .645], G = [0, .50, .578, .628], us = near ? [0, .5, F[0], 1, 1.33, F[1], 2.03] : [0, F[0], F[1], 2.03], qs = near ? [B.lowF, .42, F[2], F[3], .80, ...C.bend] : [B.lowF, F[2], F[3], .80, A.lid]; m.lines = null;
    m.patch(A, us, qs, L.paint, {nudge: .05, hole: (u, q) => inside4(F, u, q), to: (u, q) => [u, q <= B.lowF ? mix(B.lowF, B.low, ease(1.2, 2, u)) : q]}); lamp(C, ...F, .07, 6); pad(m, A, ...G, .003, L.grille, {nu: near ? 2 : 1});
    const lineF = along(A, .40), lineR = along(A, .43), P = [[0, -.13], [.040, -.115], [.060, -.05], [.060, .035], [.042, .080], [0, .095]], K = [L.plastic, L.paint, L.paint, L.paint, L.paint], P1 = [[0, -.13], [.060, -.05], [.058, .05], [0, .095]], uF = near ? [0, .5, 1, 1.33, 1.66, 2.012] : [0, 1, 1.5, 2.012], uR = near ? [2.978, 3.33, 3.66, 4, 4.5, 5] : [2.978, 3.5, 4, 5];
    sweep(m, lineF, uF, near ? P : P1, near ? K : [L.plastic, L.paint, L.paint], {soft: .9}); sweep(m, lineR, uR, near ? P : P1, near ? K : [L.plastic, L.paint, L.paint], {soft: .9}); if (near) { const strip = [[.057, -.020], [.068, 0], [.057, .024]]; sweep(m, lineF, uF, strip, L.rubber); sweep(m, lineR, uR, strip, L.rubber); }
    // back: lamps at the corners, the tailgate between them, a pale plate in a hollow
    const T = [3.30, 4.02, .70, .885], ur = near ? [2.97, T[0], 3.66, T[1], 4.5, 5] : [2.97, T[0], T[1], 5], qr = near ? [B.lowR, .48, T[2], T[3], ...C.bend] : [B.lowR, T[2], T[3], A.lid]; m.lines = C.back;
    m.patch(A, ur, qr, L.paint, {nudge: .05, hole: (u, q) => inside4(T, u, q), to: (u, q) => [u, q <= B.lowR ? mix(B.lowR, B.low, ease(3.8, 3, u)) : q]}); m.lines = null; tail(C, ...T, [[.30, L.amber], [.42, L.clear], [1, L.red]]); plate(C, .594, L.dark);
    bonnet(C); house(C, {frame: L.gloss, last: L.gloss, rear: {edge: [.03, .03, .035, .05], round: .07, frame: L.gloss, post: .10}, round: .05});
  },
  wagon(C) {
    const {B, m, A, near} = C;
    // front: grille and lamps between two bands of paint. u 1 is where the corner starts (x .756)
    const q0 = .575, q1 = .700, G = [0, .585, q0, q1], F = [.62, .985, q0, q1], T = [1.05, 1.8, q0, q1], us = near ? [0, G[1], F[0], F[1], T[0], 1.4, T[1], 2.03] : [0, F[0], F[1], T[1], 2.03], qs = near ? [B.lowF, .48, q0, q1, .765, .790, ...C.bend] : [B.lowF, q0, q1, .79, A.lid]; m.lines = null;
    m.patch(A, us, qs, L.paint, {nudge: .06, hole: (u, q) => inside4(F, u, q) || inside4(G, u, q) || near && inside4(T, u, q), to: (u, q) => [u, q <= B.lowF ? mix(B.lowF, B.low, ease(1.3, 2, u)) : q]});
    if (near) { pit(m, A, rim(...G).slice(1, 4), .045, L.plastic); m.patch(lift(A, -.045), [0, .3, G[1]], [q0, q1], L.grille); for (const q of [q0 - .009, q1 - .001]) pad(m, A, 0, G[1], q, q + .010, .008, L.chrome); pad(m, A, G[1] - .003, F[0] - .012, q0 - .009, q1 + .009, .008, L.chrome); } else m.patch(A, [0, F[0]], [q0, q1], L.grille);
    lamp(C, ...F, .075); pad(m, A, ...T, near ? .006 : .003, L.amber, {nu: near ? 3 : 1});
    // back: the tailgate, upright lamps at the corners, a pale plate
    const R = [3.2, 4.13, .505, .845], ur = near ? [2.97, R[0], 3.6, R[1], 4.5, 5] : [2.97, R[0], R[1], 5], qr = near ? [B.lowR, R[2], .765, .790, R[3], ...C.bend] : [B.lowR, R[2], .79, R[3], A.lid]; m.lines = C.back;
    m.patch(A, ur, qr, L.paint, {nudge: .06, hole: (u, q) => inside4(R, u, q), to: (u, q) => [u, q <= B.lowR ? mix(B.lowR, B.low, ease(3.7, 3, u)) : q]}); m.lines = null; tail(C, ...R, [[.30, L.red], [.44, L.clear], [.62, L.amber], [1, L.red]]); plate(C, .548, L.plastic); if (near) pad(m, A, 4.70, 5, .712, .730, .014, L.steel);
    // bumpers: a steel beam with a thick black strip, drawn around the corner
    beam(C, .455);
    // a rubbing strip along the doors, two rails on the roof
    sweep(m, along(A, .545), list(A.u(1.04), A.u(-.84), near ? 3 : 1), [[0, -.024], [.013, -.016], [.013, .018], [0, .024]], L.rubber, {soft: .5}); bonnet(C); house(C, {frame: L.gloss, last: L.paint, rear: {edge: [.05, .05, .05, .075], round: .05}});
    if (near) rails(C, .555, .02, -1.86, .062);
  },
};
ENDS.van = C => {
  const {B, m, g, A, H, near} = C, uAt = (x, q) => { let a = 0, b = 2; for (let i = 0; i < 24; i++) { const u = (a + b) / 2; if (A(u, q)[0] < x) a = u; else b = u; } return a; };
  // front: two round lamps in chrome rings, a slot under the windscreen
  const X = .565, Y = .665, R = .108, F = [uAt(X - R, Y), uAt(X + R, Y), Y - R, Y + R], us = near ? [0, .5, F[0], F[1], 1.5, 2.03] : [0, F[0], F[1], 2.03], qs = near ? [B.lowF, .44, F[2], F[3], B.two, ...C.bend] : [B.lowF, F[2], F[3], B.two, A.lid], tone = (u, q) => q > B.two ? L.cream : L.paint, low = a => (u, q) => [u, q <= B.lowF ? mix(B.lowF, B.low, a(u)) : q];
  m.lines = null; m.patch(A, us, qs, tone, {nudge: .05, hole: (u, q) => inside4(F, u, q), to: low(u => ease(1.2, 2, u))});
  const n = near ? 10 : 6, disc = (r, d) => list(0, n, n).map(i => { const t = i / n * 2 * PI - PI * .75, x = X + r * cos(t), q = Y + r * sin(t), u = uAt(x, q); return add3(A(u, q), facing(A, u, q), d); }), box = list(0, n, n).map(i => { const t = i / n * 2 * PI - PI * .75, c = cos(t), s = sin(t), k = 1 / max(abs(c), abs(s)); return A(mix(F[0], F[1], (c * k + 1) / 2), mix(F[2], F[3], (s * k + 1) / 2)); }), r0 = disc(R * .97, 0); m.band(box, r0, L.paint);
  if (near) { const r1 = disc(R * .90, .014), r2 = disc(R * .78, .004), r3 = disc(R * .55, -.045), r4 = disc(R * .12, -.066), l1 = disc(R * .55, .016), l2 = disc(R * .02, .024); m.band(r0, r1, L.chrome); m.band(r1, r2, L.chrome); m.band(r2, r3, L.bowl); m.band(r3, r4, L.bowl); g.band(r2, l1, L.lens); g.band(l1, l2, L.lens); } else m.band(r0, disc(R * .02, .01), L.bowl);
  pad(m, A, 0, .62, .925, .985, .003, L.grille, {nu: near ? 2 : 1}); { const a = F[1] + .12; pad(m, A, a, a + .28, Y - .045, Y + .045, near ? .012 : .004, L.amber); } const e = near ? list(0, 2, 4) : [0, 1, 2]; m.band(e.map(u => A(u, A.lid)), e.map(u => H(u, 0)), L.cream);
  { const zs = [1.70, H.start(0)]; m.band(zs.map(z => A(A.u(z), A.lid)), zs.map(() => H(2, 0)), L.cream); }
  // back: small upright lamps, one big door with a window
  const T = [3.25, 3.86, .60, .82], ur = near ? [2.97, T[0], T[1], 4.3, 5] : [2.97, T[0], T[1], 5], qr = near ? [B.lowR, .46, T[2], T[3], B.two, ...C.bend] : [B.lowR, T[2], T[3], B.two, A.lid]; m.lines = C.back;
  m.patch(A, ur, qr, tone, {nudge: .05, hole: (u, q) => inside4(T, u, q), to: low(u => ease(3.8, 3, u))}); m.lines = null; tail(C, ...T, [[.30, L.clear], [.52, L.amber], [1, L.red]]); plate(C, .552, L.chrome); if (near) pad(m, A, 4.84, 5, .735, .765, .014, L.chrome);
  // a chrome line where the colors meet, white bumpers, windows, rack and board
  sweep(m, along(A, B.two), near ? [0, .6, 1, 1.5, 2, 3, 3.5, 4, 5] : [0, 1, 1.5, 2, 3, 4, 5], [[.002, -.009], [.006, .009]], L.chrome, {soft: 0}); beam(C, .43, L.cream, L.cream); house(C, {frame: L.cream, last: L.cream, rear: {edge: [.10, .10, .06, .09], round: .08, post: .09}, round: .06, first: 0}); board(C, 1.18, -1.72, 1.875);
};
/** the rack and a long board on it, its underside and fin to the sky, from z0 (nose) to z1 */
function board({m, near}, z0, z1, y) {
  m.lines = null; m.twice = true; for (const z of near ? [.62, -1.22] : []) { m.block(0, .60, y - .052, y - .030, z - .018, z + .018, L.gloss, {soft: .4, skip: 'X'}); m.block(.565, .595, y - .135, y - .030, z - .022, z + .022, L.gloss, {soft: .4, skip: 'Yy'}); }
  const n = near ? 5 : 3, wide = t => .285 * min(1, (1 - (2 * t - 1) ** 4 * .985) ** .55) * (1 - .10 * ease(.55, 1, t)), rise = t => .055 * (1 - t) ** 4 + .02 * t ** 6, P = (a, t) => [a * wide(t), y + rise(t) + .066 * max(0, 1 - abs(a) ** 3) ** .5 * min(1, 5 * min(t, 1 - t) + .25), mix(z0, z1, t)];
  m.patch((a, t) => a < 0 ? (q => [-q[0], q[1], q[2]])(P(-a, t)) : P(a, t), near ? [0, .10, .6, .97] : [0, .97], near ? [.004, .06, .2, .45, .72, .9, .996] : [.004, .12, .5, .88, .996], (a, t) => near && a < .10 ? L.stripe : t > .5 && t < .7 ? L.stripe : L.board, {e: .003}); m.patch((a, t) => [a * wide(t), y + rise(t) - .012 * (1 - a * a), mix(z0, z1, t)], [0, .97], list(.004, .996, n), L.board, {flip: true});
  m.twice = false; const f = y + rise(.9) + .058, z = mix(z0, z1, .87); for (const s of near ? [1, -1] : [1]) { const q = [[.004 * s, f, z + .09], [.004 * s, f, z - .07], [.002 * s, f + .115, z - .135], [.002 * s, f + .095, z - .06]]; if (s > 0) m.flat(...q, L.stripe); else m.flat(...q.reverse(), L.stripe); } if (near) for (const q of [.30, -.90]) { const a = [-.30, y - .03, q], b = [-.20, y + .083, q], c = [.20, y + .083, q], d = [.30, y - .03, q], w = [0, 0, .02]; for (const [i, j] of [[a, b], [b, c], [c, d]]) m.flat(add3(i, w, 1), add3(j, w, 1), add3(j, w, -1), add3(i, w, -1), L.rubber); } m.twice = true;
}
/** a steel bumper with a black strip at the height q, in front and behind */
function beam({B, m, A, near}, q, k = L.steel, strip = L.rubber) { const W = B.wheel, uF = A.u(W.front + W.arch + .012), uR = A.u(W.back - W.arch - .012); for (const u of near ? [[0, .6, 1, 1.35, 1.7, uF], [uR, 3.3, 3.65, 4, 4.5, 5]] : [[0, 1, 1.5, uF], [uR, 3.4, 4, 5]]) sweep(m, along(A, q), u, near ? [[0, -.075], [.074, -.060], [.092, -.020], [.092, .026], [.066, .066], [0, .070]] : [[0, -.075], [.078, -.04], [.092, .02], [0, .07]], near ? [L.plastic, k, strip, k, k] : [L.plastic, strip, k], {soft: .5}); }
/** two rails on the roof at x, from z0 back to z1, standing d high on feet */
function rails({m, H}, x, z0, z1, d) {
  const at = z => [x, H(2.5, 1, z)[1] + d, z], n = 3; for (let i = 0; i < n; i++) { const a = at(mix(z0, z1, i / n)), b = at(mix(z0, z1, (i + 1) / n)); m.flat([a[0] + .014, a[1] - .012, a[2]], [b[0] + .014, b[1] - .012, b[2]], [b[0] + .010, b[1] + .012, b[2]], [a[0] + .010, a[1] + .012, a[2]], L.gloss); m.flat([a[0] + .010, a[1] + .012, a[2]], [b[0] + .010, b[1] + .012, b[2]], [b[0] - .012, b[1] + .012, b[2]], [a[0] - .012, a[1] + .012, a[2]], L.gloss); }
  for (let i = 0; i < 3; i++) { const p = at(mix(z0, z1, i / 2)); m.block(p[0] - .012, p[0] + .012, p[1] - d, p[1] + .010, p[2] - .035, p[2] + .035, L.gloss, {soft: .4, skip: 'YXy'}); }
}
/** 18 numbers a corner: place 3, normal 3, color 3 and the share of the car's own paint, how rough, mirror squarely, mirror clear, light from the sky, picture of the lines 2, own place 2; the tag and the wheel ride along in the whole part of the share and the light */
function pack(m) { const n = m.v.length / 13, o = new Float32Array(n * SIZE); for (let i = 0; i < n; i++) { const v = m.v, a = i * 13, b = i * SIZE, k = v[a + 6]; for (let j = 0; j < 6; j++) o[b + j] = v[a + j]; o[b + 6] = k.c[0]; o[b + 7] = k.c[1]; o[b + 8] = k.c[2]; o[b + 9] = k.own * .5 + k.tag; o[b + 10] = k.r; o[b + 11] = k.f; o[b + 12] = k.g; o[b + 13] = k.sky * .5 + v[a + 7]; o[b + 14] = v[a + 9]; o[b + 15] = v[a + 10]; o[b + 16] = v[a + 11]; o[b + 17] = v[a + 12]; } return o; }
export const carShapes = () => KINDS.map((k, i) => BODY[k] && {near: build(i, true), middle: build(i, false)}).filter(Boolean);
