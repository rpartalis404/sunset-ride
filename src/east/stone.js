// STONE, GLASS AND METAL FOR THE LARGE BUILDINGS BEYOND THE LAKE: columns, balustrades, mouldings, steps, bronze figures (geometry of park/craft.js), the ride's line as a small helper, and a list that says from which meters of the ride a thing is asked for.
// THE PLAZA HAS A FRAME OF ITS OWN: its long axis runs from the bandshell to the monument, u meters along it (north-east), v to its right (south-east); zero is the middle of the oval. The real buildings all stand square to it.
import {LIGHT} from '../shared/device.js';
import {Craft, STONE, MARBLE, CONCRETE, WOOD, PAINT, CLOTH, METAL, LAMP, frame, rnd, lerp, clamp01, ss, shade, blend, add, sub, nz, crs, len, vn} from '../park/craft.js';
import {both, put} from '../park/stuff.js';
import {facing, Kit} from '../shared/kit.js';
import {kitMesh} from '../shared/paint.js';
const {sin, cos, PI, abs, max, min, hypot, floor, round, ceil, sqrt} = Math;
export const AXIS = 47.8 * PI / 180, OVAL = [2139.3, -1285.5], A2 = [sin(AXIS), -cos(AXIS)], R2 = [cos(AXIS), sin(AXIS)];
export const plaza = (u, v) => [OVAL[0] + A2[0] * u + R2[0] * v, OVAL[1] + A2[1] * u + R2[1] * v], inPlaza = (x, z) => [(x - OVAL[0]) * A2[0] + (z - OVAL[1]) * A2[1], (x - OVAL[0]) * R2[0] + (z - OVAL[1]) * R2[1]];

/** the ride beyond the lake, with the same words as along() in park/where.js */
export function eastWay(world) {
  const {east, meadow: land} = world, w = east.way, p = {}, xz = (s, d) => { w.point(s, d, p); return [p.x, p.z]; }, line = s => w.at(w.y, s), th = s => { w.point(s, 0, p); return p.th; }, ground = (x, z) => land.ground(x, z);
  return {xz, line, th, ground, half: s => w.at(east.half, s), near: (x, z) => { const e = land.near(x, z); return [e[0], e[1]]; }, at: (s, d, y = 0) => { w.point(s, d, p); return [p.x, line(s) + y, p.z]; }, on: (s, d, y = 0) => { w.point(s, d, p); return [p.x, land.ground(p.x, p.z) + y, p.z]; }};
}
/** meshes and the meters of the ride between which they can be seen: show(place, meter) */
export class Sights {
  constructor() { this.list = []; }
  add(from, to, ...meshes) { for (const m of meshes.flat(3)) if (m) this.list.push({m, from, to}); }
  show(here, s) { for (const {m, from, to} of this.list) m.userData.off = LIGHT ? !here || !(s >= from && s <= to) : here && !(s >= from && s <= to); }
}

/* ---- mouldings: a profile [[meters out, height], ...] from below, carried around a rectangle [u0, u1, w0, w1]. sides: f front, r right, b back, l left ---- */
export function band(K, F, [u0, u1, w0, w1], prof, c, m = PAINT, sides = 'frbl') {
  const P = F.P; for (let i = 1; i < prof.length; i++) { const [a, y0] = prof[i - 1], [b, y1] = prof[i], flat = abs(y1 - y0) < 1e-4, under = b > a + 1e-4, g = shade(c, flat ? under ? .62 : 1.06 : under ? .86 : 1);
    if (sides.includes('f')) K.quad(P(u0 - a, y0, w1 + a), P(u1 + a, y0, w1 + a), P(u1 + b, y1, w1 + b), P(u0 - b, y1, w1 + b), g, m); if (sides.includes('r')) K.quad(P(u1 + a, y0, w1 + a), P(u1 + a, y0, w0 - a), P(u1 + b, y1, w0 - b), P(u1 + b, y1, w1 + b), g, m);
    if (sides.includes('b')) K.quad(P(u1 + a, y0, w0 - a), P(u0 - a, y0, w0 - a), P(u0 - b, y1, w0 - b), P(u1 + b, y1, w0 - b), g, m); if (sides.includes('l')) K.quad(P(u0 - a, y0, w0 - a), P(u0 - a, y0, w1 + a), P(u0 - b, y1, w1 + b), P(u0 - b, y1, w0 - b), g, m); }
}
/** a wall of cut stones, each course shifted by half a stone, each stone with a tone of its own. at height y the wall reaches from u0 to u1 */
export function ashlar(K, F, u0, u1, y0, y1, w, c, {du = 1.35, dy = .62, m = PAINT, seed = 1, vary = .16, foot = 0} = {}) {
  const P = F.P, rows = max(1, round((y1 - y0) / dy)); for (let j = 0; j < rows; j++) { const a = lerp(y0, y1, j / rows), b = lerp(y0, y1, (j + 1) / rows), n = max(1, round((u1 - u0) / du)), cut = [u0]; for (let i = 1; i <= n; i++) { const u = lerp(u0, u1, (i - (j % 2 ? .5 : 0)) / n); if (u > u0 + .1 && u < u1 - .1) cut.push(u); } cut.push(u1);
    for (let i = 1; i < cut.length; i++) { const k = 1 - vary / 2 + vary * rnd(seed * 71 + j * 13 + i), low = foot ? 1 - foot * max(0, 1 - (a - y0) / 1.6) : 1; K.quad(P(cut[i - 1], a, w), P(cut[i], a, w), P(cut[i], b, w), P(cut[i - 1], b, w), shade(c, k * low), m); } }
}
/** a column on its base. kind: 'ionic' two scrolls, 'corinth' leaves, 'doric' a plain ring. y0 its foot, high with base and capital, r at the foot */
export function column(K, F, u, w, y0, high, r, c, {kind = 'ionic', n = 11, m = PAINT, turn = 0, flutes = 0, plinth = true} = {}) {
  const Q = frame(F.P(u, y0, w), F.r, F.n), cap = kind === 'ionic' ? r * 1.0 : kind === 'corinth' ? r * 2.25 : r * .62, y1 = high - cap, b0 = plinth ? r * .40 : 0, foot = b0 + r * .72, top = r * .86, box = (a, y, h, k = 1) => K.box(Q, -a, a, y, y + h, -a, a, shade(c, k), m);
  if (plinth) box(r * 1.38, 0, b0, .95); K.lathe(Q, [[r * 1.36, b0], [r * 1.40, b0 + r * .15], [r * 1.30, b0 + r * .28], [r * 1.12, b0 + r * .36], [r * 1.20, b0 + r * .52], [r * 1.16, b0 + r * .62], [r * 1.0, foot]], n, shade(c, .98), m);
  const tone = (a, y) => shade(c, .93 + .10 * ss(foot, y1, y)); if (flutes) { const nf = flutes * 2; for (const [ya, yb, ra, rb] of [[foot, lerp(foot, y1, .36), r, r * .985], [lerp(foot, y1, .36), y1, r * .985, top]]) for (let i = 0; i < nf; i++) { const a = i / nf * 2 * PI, b = (i + 1) / nf * 2 * PI, ka = i % 2 ? .93 : 1, kb = i % 2 ? 1 : .93; K.quad(Q.P(cos(b) * ra * kb, ya, sin(b) * ra * kb), Q.P(cos(a) * ra * ka, ya, sin(a) * ra * ka), Q.P(cos(a) * rb * ka, yb, sin(a) * rb * ka), Q.P(cos(b) * rb * kb, yb, sin(b) * rb * kb), tone(0, yb), m); } }
  else K.lathe(Q, [[r, foot], [r * .99, lerp(foot, y1, .34)], [r * .94, lerp(foot, y1, .68)], [top, y1]], n, tone, m);
  if (kind === 'ionic') { K.lathe(Q, [[top, y1], [r * 1.10, y1 + r * .22], [r * 1.10, y1 + r * .42]], n, c, m); const X = turn ? Q.n : Q.r, Y = turn ? Q.r : Q.n, at = (a, y, b) => [Q.o[0] + X[0] * a + Y[0] * b, Q.o[1] + y, Q.o[2] + X[2] * a + Y[2] * b];
    for (const e of [-1, 1]) { K.tube([at(e * r * 1.10, y1 + r * .30, -r * .98), at(e * r * 1.04, y1 + r * .30, 0), at(e * r * 1.10, y1 + r * .30, r * .98)], [r * .44, r * .34, r * .44], 8, shade(c, 1.03), m); for (const f of [-1, 1]) K.tube([at(e * r * 1.10, y1 + r * .30, f * r * .98), at(e * r * 1.10, y1 + r * .30, f * r * 1.05)], r * .17, 6, shade(c, .8), m); }
    K.box(frame(Q.o, X, Y), -r * 1.16, r * 1.16, y1 + r * .62, y1 + r * .82, -r * .98, r * .98, shade(c, 1.02), m); K.box(Q, -r * 1.22, r * 1.22, y1 + r * .82, high, -r * 1.22, r * 1.22, shade(c, 1.05), m); }
  else if (kind === 'corinth') { K.lathe(Q, [[top * 1.10, y1], [top * 1.14, y1 + r * .10], [top * 1.02, y1 + r * .18], [top * 1.02, y1 + r * 1.2], [r * 1.34, high - r * .26]], n, shade(c, .84), m); for (const [ring, h, y, out] of [[0, 1.05, .16, .46], [1, 1.62, .20, .58]]) for (let i = 0; i < 8; i++) { const a = (i + ring * .5) / 8 * 2 * PI, s = sin(a), q = cos(a), wd = r * .36, at = (x, t) => { const rr = top * 1.04 + r * out * t * t, yy = y1 + r * (y + h * (t - .30 * t * t * t)); return Q.P(q * rr - s * x, yy, s * rr + q * x); }; K.net(2, 3, (i2, j) => at((i2 - 1) * wd * (1 - .35 * (j / 3) ** 2), j / 3), (i2, j) => shade(c, .80 + .10 * j + (i2 === 1 ? .10 : 0)), m, {flip: true}); }
    for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * 2 * PI; K.tube([Q.P(cos(a) * r * .95, high - r * .86, sin(a) * r * .95), Q.P(cos(a) * r * 1.42, high - r * .34, sin(a) * r * 1.42)], [r * .10, r * .20], 6, shade(c, 1.02), m); } K.box(Q, -r * 1.30, r * 1.30, high - r * .26, high, -r * 1.30, r * 1.30, shade(c, 1.04), m); }
  else { K.lathe(Q, [[top, y1], [r * 1.18, y1 + cap * .55], [r * 1.18, y1 + cap * .62]], n, c, m); K.box(Q, -r * 1.24, r * 1.24, y1 + cap * .58, high, -r * 1.24, r * 1.24, shade(c, 1.03), m); }
}
/** a stone railing with turned posts, from u0 to u1 in the plane w of a frame. y = its foot, slope = meters it climbs from u0 to u1 */
export function balustrade(K, F, u0, u1, y, w, c, {high = 1.05, thick = .30, every = 3.4, gap = .30, m = PAINT, r = .085, slope = 0, pier = .46, ends = [1, 1], fine = K} = {}) {
  const long = u1 - u0, n = max(1, round(long / every)), Y = u => y + slope * (u - u0) / long, P = F.P, bar = (a, b, h0, h1, t, k) => { const e = (u, h, z) => P(u, Y(u) + h, w + z); K.quad(e(a, h0, t), e(b, h0, t), e(b, h1, t), e(a, h1, t), shade(c, k), m); K.quad(e(b, h0, -t), e(a, h0, -t), e(a, h1, -t), e(b, h1, -t), shade(c, k), m); K.quad(e(a, h1, t), e(b, h1, t), e(b, h1, -t), e(a, h1, -t), shade(c, k * 1.08), m); K.quad(e(a, h0, -t), e(b, h0, -t), e(b, h0, t), e(a, h0, t), shade(c, k * .6), m); };
  bar(u0, u1, -.3, high * .19, thick * .46, .92); bar(u0, u1, high * .82, high * .98, thick * .50, 1.05);
  for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n); if (i === 0 && !ends[0] || i === n && !ends[1]) continue; K.box(F, u - pier / 2, u + pier / 2, Y(u) - .3, Y(u) + high, w - thick * .60, w + thick * .60, c, m); K.box(F, u - pier * .60, u + pier * .60, Y(u) + high, Y(u) + high + .09, w - thick * .76, w + thick * .76, shade(c, 1.05), m); }
  const y0 = high * .19, h = high * .63; for (let i = 0; i < n; i++) { const a = lerp(u0, u1, i / n) + pier / 2, b = lerp(u0, u1, (i + 1) / n) - pier / 2, k = max(1, round((b - a) / gap)); for (let j = 0; j < k; j++) { const u = lerp(a, b, (j + .5) / k), Q = frame(P(u, Y(u) + y0, w), F.r, F.n); fine.lathe(Q, [[r * .62, 0], [r * 1.05, h * .30], [r * .46, h * .70], [r * .74, h]], 5, shade(c, .97), m); } }
}
/** a straight flight that comes down toward +w: y1 = the height of its landing at w0 */
export function flight(K, F, u0, u1, y1, w0, n, rise, tread, c, m = CONCRETE, deep = .5) { for (let i = 0; i < n; i++) K.box(F, u0, u1, y1 - (i + 1) * rise - deep, y1 - (i + 1) * rise, w0 + i * tread - .02, w0 + (i + 1) * tread, shade(c, .90 + .16 * rnd(i * 7 + round(u0 * 3))), m, shade(c, 1.04)); }
/** half or whole rings of steps around a middle: [[radius, height], ...] from the inside out. a0..a1 in radians, 0 = to the right, PI/2 = toward +w */
export function rings(K, F, u, w, list, c, {n = 24, a0 = 0, a1 = PI, m = CONCRETE, floor: inner = true, foot = .8} = {}) {
  const at = (r, a, y) => F.P(u + cos(a) * r, y, w + sin(a) * r), A = i => lerp(a0, a1, i / n); list.forEach(([r, y], k) => { const r0 = k ? list[k - 1][0] : 0, y2 = list[k + 1]?.[1] ?? y - foot; for (let i = 0; i < n; i++) { const a = A(i), b = A(i + 1), t = shade(c, .92 + .14 * rnd(k * 31 + i)); if (k || inner) K.quad(at(r, b, y), at(r, a, y), at(r0, a, y), at(r0, b, y), t, m); K.quad(at(r, b, y2), at(r, a, y2), at(r, a, y), at(r, b, y), shade(t, .84), m); } });
}
/** raised letters of our own: every letter a few straight strokes. u = middle of the line, y = its foot, high = height of a capital; frame Q, w = the wall. Gives back how wide the line is */
const GLYPH = {A: [.80, [0, 0, .40, 1, .80, 0], [.15, .34, .65, .34]], C: [.72, [.70, .84, .52, 1, .22, 1, .04, .82, 0, .5, .04, .18, .22, 0, .52, 0, .70, .16]], D: [.72, [0, 0, 0, 1, .36, 1, .62, .82, .70, .5, .62, .18, .36, 0, 0, 0]], E: [.60, [.60, 1, 0, 1, 0, 0, .60, 0], [0, .52, .50, .52]], F: [.58, [.58, 1, 0, 1, 0, 0], [0, .52, .48, .52]], I: [.02, [.01, 0, .01, 1]], K: [.72, [0, 0, 0, 1], [.68, 1, 0, .42], [.22, .60, .72, 0]], L: [.56, [0, 1, 0, 0, .56, 0]], M: [.88, [0, 0, .06, 1, .44, .22, .82, 1, .88, 0]], N: [.72, [0, 0, 0, 1, .72, 0, .72, 1]], O: [.80, [.40, 1, .16, .90, 0, .62, 0, .38, .16, .10, .40, 0, .64, .10, .80, .38, .80, .62, .64, .90, .40, 1]], R: [.68, [0, 0, 0, 1, .40, 1, .62, .88, .62, .64, .40, .50, 0, .50], [.34, .50, .68, 0]], S: [.62, [.60, .84, .46, 1, .17, 1, .02, .86, .02, .68, .14, .56, .48, .45, .61, .32, .61, .15, .46, 0, .15, 0, 0, .16]], T: [.72, [0, 1, .72, 1], [.36, 1, .36, 0]], U: [.70, [0, 1, 0, .24, .14, .04, .35, 0, .56, .04, .70, .24, .70, 1]], V: [.76, [0, 1, .38, 0, .76, 1]], W: [1.04, [0, 1, .26, 0, .52, .80, .78, 0, 1.04, 1]], Y: [.74, [0, 1, .37, .48, .74, 1], [.37, .48, .37, 0]], Z: [.66, [0, 1, .66, 1, 0, 0, .66, 0]]};
export function words(K, Q, text, u, y, w, high, c, m = PAINT, {gap = .30, thick = .12, deep = .06, space = .62} = {}) {
  const wide = [...text].map(q => (q === ' ' ? space - gap : GLYPH[q][0]) + gap), all = (wide.reduce((a, b) => a + b, 0) - gap) * high, t = thick * high / 2; let x = u - all / 2;
  [...text].forEach((q, i) => { for (const L of GLYPH[q]?.slice(1) ?? []) for (let k = 0; k + 3 < L.length; k += 2) { const [x0, y0, x1, y1] = [x + L[k] * high, y + L[k + 1] * high, x + L[k + 2] * high, y + L[k + 3] * high], l = hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / l, dy = (y1 - y0) / l, p = (e, f, z) => Q.P((e ? x1 + dx * t * .8 : x0 - dx * t * .8) - dy * t * f, (e ? y1 + dy * t * .8 : y0 - dy * t * .8) + dx * t * f, w + z); K.quad(p(0, -1, deep), p(1, -1, deep), p(1, 1, deep), p(0, 1, deep), c, m); if (deep > .03) { K.quad(p(0, -1, 0), p(1, -1, 0), p(1, -1, deep), p(0, -1, deep), shade(c, .6), m); K.quad(p(1, 1, 0), p(0, 1, 0), p(0, 1, deep), p(1, 1, deep), shade(c, .85), m); } } x += wide[i] * high; });
  return all;
}
/** a bronze figure in a long robe, about as high as h, looking toward +w. arms: [[shoulder side, [elbow], [hand]], ...] in shares of h */
export function bronze(K, Q, h, {c = [.105, .118, .098], seed = 1, arms = [], lean = 0, seat = false} = {}) {
  const P = (u, y, w) => Q.P(u * h, y * h, (w + lean * y) * h), M = METAL, tone = k => shade(c, .8 + .45 * rnd(seed * 31 + k)), n = 11; if (seat) K.box({P: Q.P}, -.20 * h, .20 * h, 0, .27 * h, -.22 * h, .06 * h, shade(c, .8), M);
  const rows = seat ? [[.150, .02, .10], [.155, .14, .16], [.150, .27, .17], [.165, .33, .02], [.120, .46, -.05], [.135, .60, -.05], [.090, .68, -.05], [.045, .72, -.04]] : [[.155, 0, 0], [.140, .12, .01], [.120, .30, .012], [.112, .47, .008], [.088, .60, .004], [.115, .72, 0], [.105, .79, -.004], [.045, .83, 0]];
  K.net(n, rows.length - 1, (i, j) => { const [r, y, w] = rows[j], a = i / n * 2 * PI, f = 1 + (j < 4 ? .13 : .03) * sin(a * 5 + seed + j * .7); return P(-cos(a) * r * f, y, w + sin(a) * r * .74 * f); }, (i, j) => shade(c, .74 + .5 * rnd(seed * 91 + i * 7 + j * 3)), M, {closed: true});
  const top = seat ? [0, .80, -.02] : [0, .905, .012]; K.stone(P(...top), [.050 * h, .066 * h, .056 * h], 0, seed, tone(3), M, {detail: 1, cuts: 0, dark: .8});
  for (const [e, a, b] of arms) K.tube([P(e * .105, seat ? .64 : .765, 0), P(...a), P(...b)], [.040 * h, .032 * h, .022 * h], 7, tone(e + 7), M);
  return P;
}
export {Craft, Kit, STONE, MARBLE, CONCRETE, WOOD, PAINT, CLOTH, METAL, LAMP, frame, facing, rnd, lerp, clamp01, ss, shade, blend, add, sub, nz, crs, len, vn, both, put, kitMesh};
