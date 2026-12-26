// EVERY HOUSE of the ridden streets (Kirkham 16th to the dunes, 43rd Avenue, Judah to the beach) from the city's records. Runs in the worker, ends as kits of 126 m of street.
// Three grades: full (everything one can see from the street), plain (second row and beyond: same shape, painted windows), and the boxes of the far world, which begin where this ends.
import {ShapeUtils} from 'three/src/extras/ShapeUtils.js';
import {lerp, clamp01, clampTo, shade, blend, rnd, hex, W, D3, N3} from '../shared/frame.js';
import {Kit, Nowhere, bx, wall, frame, at, lite} from '../shared/kit.js';
import {JUDAH, A43, CROSS, RA, SUNSET, NINETEENTH} from '../world/land.js';
import {DARK, TRIM, colorAt, front, streetWall, windowIn} from './fronts.js';
import {realFront} from './real.js';
import {LOOK} from './looks.js';
import {OWN} from './kirkham.js';   // the houses like no other: they are built whole
import {shopFront} from '../judah/shops.js';
export const EAST = -1716, WEST = 1560, SOUTH = -146, NORTH = 306;   // the band that the far world leaves empty (tools/bake-far.mjs)
const away = (lo, hi, a, b) => Math.max(0, lo - b, a - hi);          // distance between two spans
// meters from a building to the nearest street of the ride. The first piece is the ride's end on Lawton, 16th Avenue and the head of the Garden Steps, which runs aslant
const line = (Q, step) => Q.flatMap(([a, d], i) => { const e = Q[i + 1]; if (!e) return [[a, d]]; const n = Math.ceil(Math.hypot(e[0] - a, e[1] - d) / step); return Array.from({length: n}, (_, k) => [lerp(a, e[0], k / n), lerp(d, e[1], k / n)]); });
const STEPS = [[-1616.2, -67.9], [-1612.1, -56.7], [-1608.7, -45.3], [-1607.3, -33.6], [-1607, -9.7]], BEGIN = line([[-1716, -103], [-1690.7, -92.7], [-1623.6, -72.8], ...STEPS], 5), FLIGHT = line(STEPS, 1);
const toBegin = b => { if (b.a0 > -1500 || b.d1 < -200) return 1e9; let m = 1e9; for (const [a, d] of BEGIN) m = Math.min(m, Math.hypot(away(a, a, b.a0, b.a1), away(d, d, b.d0, b.d1))); return m; };
// the Garden Steps are the last leg: a wall that touches their border gets nothing that sticks out, so the air above the steps stays free
const atSteps = (A, C) => { for (let k = 0; k <= 12; k++) for (const [a, d] of FLIGHT) if (Math.hypot(lerp(A[0], C[0], k / 12) - a, lerp(A[1], C[1], k / 12) - d) < 3.4) return true; return false; };
export const toRide = b => Math.min(toBegin(b), Math.hypot(away(-1720, 1010, b.a0, b.a1), away(0, 0, b.d0, b.d1)), Math.hypot(away(A43, A43, b.a0, b.a1), away(0, JUDAH, b.d0, b.d1)), Math.hypot(away(A43 - 95, WEST, b.a0, b.a1), away(JUDAH, JUDAH, b.d0, b.d1)));
// does a wall look onto the slanted beginning of Kirkham's ride, with nothing in between? meters to the middle of the road, or 0
const ontoBegin = (lots, b, m, na, nd) => { if (m[0] > -1580 || m[1] > 4 || m[1] < -150) return 0; for (let t = 2; t < 24; t += 1.5) { const a = m[0] + na * t, d = m[1] + nd * t; for (const o of lots) if (o !== b && o.h > 2.2 && a > o.a0 && a < o.a1 && d > o.d0 && d < o.d1 && inside(o.P, a, d)) return 0; for (const q of BEGIN) if (Math.hypot(q[0] - a, q[1] - d) < 3.6) return t; } return 0; };
// which street does a wall look onto? meters to that street's middle, or 0 when it faces a neighbor or a yard
function onStreet(land, a, d, na, nd) {
  if (Math.abs(nd) > .6) for (const [c, r] of CROSS) { const o = d - c; if (o * nd < 0 && Math.abs(o) < r + 12) return Math.abs(o); }
  if (Math.abs(na) > .6) for (const [c, r] of [[land.aveAt(a), RA], [SUNSET, 11], [NINETEENTH, 10.4]]) { const o = a - c; if (o * na < 0 && Math.abs(o) < r + 14) return Math.abs(o); }
  return 0;
}
// a strip of concrete from a garage door down to an avenue's gutter (the driveways of Kirkham and Judah are painted by the road's shader)
function apron(K, land, a, d, na) {
  const av = land.aveAt(a + na * 8), k = av - na * (RA + .05), g = land.ground; let q = null; if (Math.abs(k - a) > 16) return;
  for (let i = 0; i <= 5; i++) { const x = lerp(a - na * .4, k, i / 5), up = i < 5 ? .03 : -.05, e = [W(x, d - 1.35, g(x, d - 1.35) + up), W(x, d + 1.35, g(x, d + 1.35) + up)]; if (q) K.quad(q[0], q[1], e[1], e[0], hex(0xc3b597), 5); q = e; }   // with the grain of gravel (5), like the sidewalk it crosses: smooth it looked as if its picture was missing
}
const roofOf = (b, q) => { const c = b.color; if (!c) return shade(hex([0xd4d7d9, 0xc9cdd1, 0xdeded9, 0xbdc2c7][q % 4]), 1.42); const h = hex((c[0] << 16) + (c[1] << 8) + c[2]), l = (h[0] + h[1] + h[2]) / 3, m = clampTo(l * 2.1 + .06, .16, .95) / Math.max(l, .02); return blend(shade(h, m), [.62, .58, .54], .22); };
// a place on a roof, `gap` meters from every edge: footprints are not boxes, and a pipe must not stand in the air beside one
const roomAt = (P, a, d) => { let odd = false, near = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [x, y] = P[i], [u, v] = P[j]; if ((y > d) !== (v > d) && a < (u - x) * (d - y) / (v - y) + x) odd = !odd; const l = (u - x) ** 2 + (v - y) ** 2 || 1e-9, t = clamp01(((a - x) * (u - x) + (d - y) * (v - y)) / l); near = Math.min(near, Math.hypot(a - x - t * (u - x), d - y - t * (v - y))); } return odd ? near : 0; };
// a side wall that no neighbor covers: small windows upstairs, a downpipe, lap siding on every other one, a paler patch where a neighbor's roof once ended
const inside = (P, a, d) => { let odd = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [x, y] = P[i], [u, v] = P[j]; if ((y > d) !== (v > d) && a < (u - x) * (d - y) / (v - y) + x) odd = !odd; } return odd; };
const covered = (lots, b, e) => { const a = e.m[0] + e.na * 1.1, d = e.m[1] + e.nd * 1.1; for (const o of lots) if (o !== b && o.h > 2.2 && a > o.a0 && a < o.a1 && d > o.d0 && d < o.d1 && inside(o.P, a, d)) return true; return false; };
function sideWall(K, F, l, roof, q, c, t, free = null) {   // free(u, y): is there room for a window, or does a neighbor stand in front of it?
  const r = k => rnd(q * 29 + k), P = F.P, D = K.d, hs = [], fl = Math.max(1, Math.round((roof - 2.6) / 2.9)), lap = r(1) < .5;
  // on tall houses the windows stand in columns: kitchens and bathrooms lie above each other
  const n = Math.max(1, Math.round(l / (fl > 1 ? 3.3 : 3.2))); for (let i = 0; i < n; i++) for (let f = 0; f < fl; f++) { if (r(10 + i * 5 + f) < (fl > 1 ? .14 : .16)) continue; const j = fl > 1 ? 0 : f, u = (i + .3 + .4 * r(20 + i * 5 + j)) * l / n, wd = r(30 + i + j * 3) < .55 ? .34 : .58, y = 3.7 + f * 2.9; if (u - wd < .35 || u + wd > l - .35 || y + 1.1 > roof || free && !free(u, y)) continue; hs.push({u0: u - wd, u1: u + wd, y0: y, y1: y + (wd < .4 ? .8 : 1.1), d: .11}); }
  wall(K, F, 0, l, -1.5, roof + .42, hs, c, true); for (const h of hs) windowIn(K, F, h, t, 1, h.u1 - h.u0 > .8 ? 2 : 1, q, r(40 + (h.u0 * 7 | 0)) < .3);
  if (lap && !lite.on) for (let y = .55; y < roof + .3; y += .56) { let u = 0; for (const h of [...hs.filter(h => h.y0 - .1 < y && h.y1 + .1 > y).sort((x, y) => x.u0 - y.u0), {u0: l, u1: l}]) { if (h.u0 - .1 > u) D.quad(P(u, y - .035, .006), P(h.u0 - .1, y - .035, .006), P(h.u0 - .1, y + .012, .022), P(u, y + .012, .022), shade(c, .68), 0, shade(c, 1.02)); u = h.u1 + .1; } }
  else if (r(3) < .5) { const y = roof * (.55 + .2 * r(4)), m = l * (.35 + .3 * r(5)); for (const [u, v] of [[0, m]]) if (!hs.some(h => h.u0 < v + .1 && h.y0 < y)) K.quad(P(u, 0, .008), P(v, 0, .008), P(v, y, .008), P(u, y, .008), shade(c, .82), 0, shade(c, .93)); }
  const u = r(6) < .5 ? .3 : l - .3; bx(D, F, u - .045, u + .045, 0, roof + .2, .03, .12, shade(t, .84), 2); bx(D, F, u - .1, u + .1, roof + .1, roof + .34, .02, .18, shade(t, .84), 2); if (l > 5 && r(7) < .7) { const m = l * (.3 + .4 * r(8)); bx(D, F, m - .2, m + .2, .7, 1.2, 0, .16, hex(0x9a9c9c), 2); bx(D, F, m - .02, m + .02, 1.2, 2.6, .02, .06, hex(0x8a8c8c), 2); }
}
/* ---- the light version (kit.js: lite) behind the first row: the outline without its small steps, walls that no higher neighbor hides, flat panes, a roof ---- */
const outline = (P, least) => { const L = P.map(p => p.slice()); for (;;) { let k = -1, m = least; const n = L.length; if (n < 4) return L; for (let i = 0; i < n; i++) { const A = L[(i + n - 1) % n], B = L[i], C = L[(i + 1) % n], s = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / 2; if (s < m) { m = s; k = i; } } if (k < 0) return L; L.splice(k, 1); } };
/** who stands at (a, d)? Lots in squares of 24 m, so that nobody has to ask all eight thousand */
const squares = lots => { const M = new Map(), key = (i, j) => i * 4096 + j; for (const b of lots) if (b.h > 2.2) for (let i = Math.floor(b.a0 / 24); i <= Math.floor(b.a1 / 24); i++) for (let j = Math.floor(b.d0 / 24); j <= Math.floor(b.d1 / 24); j++) { const k = key(i, j), l = M.get(k); if (l) l.push(b); else M.set(k, [b]); } return (a, d) => M.get(key(Math.floor(a / 24), Math.floor(d / 24))) ?? NONE; }, NONE = [];
function simple(K, b, far, roof, c, bare, t, ground, who) {
  const {q, front: f, yr} = b, P = outline(b.P, far > 100 ? 5 : 2.2), n = P.length, gy = ground(b.ca, b.cd), yR = gy + roof, fl = Math.max(1, Math.round((roof - 2.6) / 2.9)); let area = 0; for (let i = 0; i < n; i++) { const A = P[i], C = P[(i + 1) % n]; area += A[0] * C[1] - C[0] * A[1]; }
  for (let i = 0; i < n; i++) { let A = P[i], C = P[(i + 1) % n]; if (area < 0) [A, C] = [C, A]; const x = C[0] - A[0], y = C[1] - A[1], l = Math.hypot(x, y); if (l < .3) continue; const na = y / l, nd = -x / l, ma = (A[0] + C[0]) / 2, md = (A[1] + C[1]) / 2, face = f && l > 3 && (f.ax ? nd : na) * f.s > .8 && Math.abs((f.ax ? md : ma) - f.ext) < 3;
    if (!face && l > 2.4 && who(ma + na * .8, md + nd * .8).some(o => o !== b && inside(o.P, ma + na * .8, md + nd * .8) && ground(o.ca, o.cd) + Math.max(o.h, 5.1) > yR - .35)) continue;
    const g = face ? ground(ma + na * .6, md + nd * .6) + .03 : gy, H = yR + .42 - g, p = W(C[0], C[1], g), r2 = W(A[0], A[1], g), F = frame(p, [(r2[0] - p[0]) / l, 0, (r2[2] - p[2]) / l], [-(r2[2] - p[2]) / l, 0, (r2[0] - p[0]) / l]), pane = (u0, u1, y0, y1, k, C2 = null) => { const on = !C2 && rnd(q * 31 + k * 9) < .25; K.quad(F.P(u0, y0, .05), F.P(u1, y0, .05), F.P(u1, y1, .05), F.P(u0, y1, .05), on ? [.5, .2, .05] : C2 ?? DARK, on ? 4 : C2 ? 2 : 1, on ? [.8, .37, .1] : C2 ?? DARK); };
    const w = face ? c : bare; K.quad(F.P(0, -1.5, 0), F.P(l, -1.5, 0), F.P(l, H, 0), F.P(0, H, 0), shade(w, .88), 0, w);
    if (face) { const at2 = (a, e) => f.flip ? [l - e, l - a] : [a, e]; pane(...at2(.5, Math.min(3.1, l * .45)), 0, 2.1, 0, shade(t, .8)); for (let k = 0; k < fl; k++) { pane(...at2(.7, l * .5), 3.3 + k * 2.9, 4.75 + k * 2.9, 1 + k); pane(...at2(l * .66, l - .7), 3.35 + k * 2.9, 4.7 + k * 2.9, 5 + k); } if (yr < 1938) K.quad(F.P(0, H - .22, .5), F.P(l, H - .22, .5), F.P(l, H + .08, 0), F.P(0, H + .08, 0), hex(0xa85a40), 3); }
    else if (l > 4.5 && far < 100) { const m = Math.max(1, Math.round(l / 4.6)); for (let k = 0; k < fl; k++) for (let j = 0; j < m; j++) { const u = (j + .5) * l / m, d = rnd(q + j * 3) < .4 ? .8 : .5; pane(u - d, u + d, 3.4 + k * 2.9, 4.6 + k * 2.9, 9 + j + k * 5); } }
  }
  const tri = ShapeUtils.triangulateShape(P.map(p => ({x: p[0], y: p[1], equals(o) { return o.x === this.x && o.y === this.y; }})), []); K.flat(P.map(p => W(p[0], p[1], yR)), tri.flat(), [0, 1, 0], roofOf(b, q), 5);
}
/** kitAt(a, d) -> Kit of that piece of street; placed = list of fronts, for bins, planting and wires */
export function buildHouses(land, lots, kitAt, range = [EAST, WEST], all = lots, gone = null) {   // all: every lot, when only a few are built (the neighbors decide where a wall has windows)
  const ground = land.ground, placed = [], who = lite.on ? squares(all) : null, air = lite.on ? new Nowhere() : null;   // gone(b): a lot whose house comes from somewhere else (Judah's own table). It is only noted down (light version)
  const beside = (b, a, d, y) => { b.next ??= all.filter(o => o !== b && o.h > 2.2 && o.a0 < b.a1 + 2 && o.a1 > b.a0 - 2 && o.d0 < b.d1 + 2 && o.d1 > b.d0 - 2); for (const o of b.next) if (a > o.a0 && a < o.a1 && d > o.d0 && d < o.d1 && inside(o.P, a, d) && (o.top ??= ground(o.ca, o.cd) + Math.max(o.h, 5.1)) > y) return true; return false; };
  for (const b of lots) {
    const out = b.ca < range[0] || b.ca > range[1];   // in the light version a front that nobody builds is still noted down: the people look for their doors in that list
    if (out && !lite.on || b.ca <= EAST || b.ca >= WEST || b.cd <= SOUTH || b.cd >= NORTH || b.h < 2.2) continue;
    const {q, h, yr, a0, a1, d0, d1, ca, cd} = b, far = toRide(b), near = far < 46, full = near && !(ca > 1040 && Math.abs(cd) < 60), roof = Math.max(h, 5.1), K = out ? air : gone?.(b) ? new Kit() : kitAt(ca, cd), look = LOOK.get(q), c = look && look.wall !== null ? hex(look.wall) : colorAt(ca, cd, q), t = look && look.trim !== null ? hex(look.trim) : TRIM[q % 3], bare = look && look.sideC !== null ? hex(look.sideC) : c[0] + c[1] + c[2] < 1.05 ? blend(c, [.60, .56, .50], look ? .35 : .82) : shade(c, .96);   // strong paint is for the street side, party walls stay bare cement
    if (out && !(b.front && full)) continue; if (lite.on && !near) { simple(K, b, far, roof, c, bare, t, ground, who); continue; }
    let P = b.P, F = null, ax = 0, ext = 0, gy; const f = b.front, own = full ? OWN.get(q) : null;
    if (f) {
      ({ax, ext} = f); P = P.map(p => { const e = p.slice(); if (Math.abs(e[ax] - ext) < 2.1) e[ax] = ext; return e; }); const {lo, hi, w} = f, n2 = ax ? [0, f.s] : [f.s, 0];   // the footprint's own bays are pressed flat, then front() rebuilds them
      const nW = [D3[0] * n2[0] + N3[0] * n2[1], 0, D3[1] * n2[0] + N3[1] * n2[1]], rW = [nW[2], 0, -nW[0]], mk = v => ax ? [v, ext] : [ext, v], pA = W(...mk(lo), 0), pC = W(...mk(hi), 0), fromA = (pC[0] - pA[0]) * rW[0] + (pC[2] - pA[2]) * rW[2] > 0, left = mk(fromA ? lo : hi), along = u => fromA ? lo + u : hi - u, m = mk((lo + hi) / 2), side = Math.sign(cd - (cd > 103 ? JUDAH : 0)) || 1;
      gy = ground(m[0] + n2[0] * .6, m[1] + n2[1] * .6) + .03; F = frame(W(left[0], left[1], gy), rW, nW);
      if (full) { const shop = f.street === 'J' && ca > A43 - 20 && shopFront(K, F, w, h, yr, q + 1, c, ca, side); if (!shop && !out) { const alt = ((Math.round(m[ax ? 0 : 1] / 7.62) % 4) + 4) % 4, gu = along(own ? own.gate(w, f.flip) : look ? realFront(K, F, w, h, yr, q + 1, c, f.flip, alt, f.street === 'J' || q === 1192 ? {...look, near: 1} : look) : front(K, F, w, h, yr, q + 1, c, f.flip, alt)); if (!ax) apron(K, land, ext, gu, n2[0]); } placed.push({m: own?.line ? [m[0], own.line] : m, n2, w, gy, seed: q, yr, lo, hi, g: f.g, side, ax, street: f.street, shop: !!shop, roof, ext, far}); }
      else {
        const x = f.flip ? w - 3.4 : .5, hs = [{u0: x, u1: x + 2.6, y0: 0, y1: 2.1, d: .4, c: shade(t, .8), m: 2}, {u0: f.flip ? w * .5 : .7, u1: f.flip ? w - .7 : w * .5, y0: 3.3, y1: 4.8, d: .12}, {u0: f.flip ? .7 : w * .66, u1: f.flip ? w * .34 : w - .7, y0: 3.3, y1: 4.7, d: .12}]; wall(K, F, 0, w, -2, roof + .42, hs, c);
        for (const o of hs) { const on = !o.c && rnd(q * 31 + (o.u0 * 9 | 0)) < .25; K.quad(F.P(o.u0, o.y0, -o.d), F.P(o.u1, o.y0, -o.d), F.P(o.u1, o.y1, -o.d), F.P(o.u0, o.y1, -o.d), on ? [.5, .2, .05] : o.c || DARK, on ? 4 : o.m || 1, on ? [.8, .37, .1] : o.c || DARK); }
        if (yr < 1938) K.quad(F.P(0, roof + .2, .5), F.P(w, roof + .2, .5), F.P(w, roof + .5, 0), F.P(0, roof + .5, 0), hex(0xa85a40), 3);
      }
    }
    if (out) continue; if (own) { own.build(K, {b, F, w: f?.w, h, roof, gy, look, ground}); continue; }
    const E = P.map((A, k) => { const C = P[(k + 1) % P.length], x = C[0] - A[0], y = C[1] - A[1], l = Math.hypot(x, y) || 1e-6, na = y / l, nd = -x / l, m = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2]; const slant = near && l > 2.4 ? ontoBegin(all, b, m, na, nd) : 0; return {A, C, l, na, nd, m, slant, st: slant || (near ? onStreet(land, m[0], m[1], na, nd) : 0)}; });
    if (gy === undefined) { const s = E.filter(e => e.st && e.l > 2); gy = s.length ? Math.min(...s.map(e => ground(e.m[0] + e.na * .6, e.m[1] + e.nd * .6))) + .03 : ground(ca, cd); }
    const best = F ? null : E.filter(e => e.st).sort((x, y) => y.l - x.l)[0], yR = gy + roof, yP = yR + .42, cop = blend(t, [.6, .58, .55], .35), gr = roofOf(b, q);
    for (const e of E) {
      if (e.l < .05) continue; const {A, C, l, na, nd} = e;
      if (far < 100 && !(lite.on && l < 1.2)) { const Ai = [A[0] - na * .2, A[1] - nd * .2], Ci = [C[0] - na * .2, C[1] - nd * .2]; K.quad(W(A[0], A[1], yP), W(C[0], C[1], yP), W(Ci[0], Ci[1], yP), W(Ai[0], Ai[1], yP), cop, 2); if (near && !lite.on) K.quad(W(Ci[0], Ci[1], yR), W(Ai[0], Ai[1], yR), W(Ai[0], Ai[1], yP), W(Ci[0], Ci[1], yP), shade(cop, .8)); }   // coping all round, so a roof reads as a tray of gravel
      if (F && A[ax] === ext && C[ax] === ext) continue;
      const p = W(C[0], C[1], gy), r2 = W(A[0], A[1], gy), rr = [(r2[0] - p[0]) / l, 0, (r2[2] - p[2]) / l], f2 = frame(p, rr, [-rr[2], 0, rr[0]]);
      if (e.st && full && l > 1.3) { const kk = Math.abs(nd) > .6, av = land.aveAt(e.m[0]), flip = kk ? Math.abs(A[0] - av) > Math.abs(C[0] - av) : Math.abs(A[1]) > Math.abs(C[1]), gu = streetWall(K, f2, l, roof, q * 3 + (l * 7 | 0), shade(c, .98), t, {look, tight: e.slant > 0 && atSteps(A, C), garage: (!kk || e.slant) && (e === best || (l > 8 && rnd(q * 5 + (l | 0)) < .45)), door: e.slant > 0 || rnd(q * 23) < .75, far: flip}); if (gu && !e.slant) apron(K, land, lerp(C[0], A[0], gu / l), lerp(C[1], A[1], gu / l), Math.sign(na)); }
      else {
        const open = full && l > 2.4 && !(F && (e.st || (Math.abs(na) > .7) === (ax === 0))) && (!F || !covered(all, b, e));   /* a house without a front toward the ride, such as those around the Garden Steps, has windows wherever no neighbor stands in front of them */
         if (open) sideWall(K, f2, l, roof, q * 7 + (l * 5 | 0), F ? bare : c, t, F ? null : (u, y) => !beside(b, C[0] + (A[0] - C[0]) * u / l + na * 1.1, C[1] + (A[1] - C[1]) * u / l + nd * 1.1, gy + y)); else near ? wall(K, f2, 0, l, -1.5, roof + .42, [], e.st ? c : bare) : K.quad(f2.P(0, -1.5, 0), f2.P(l, -1.5, 0), f2.P(l, roof + .42, 0), f2.P(0, roof + .42, 0), shade(bare, .9), 0, bare);
        if (l > 3 && !(open && !F) && (!f || e.st || (Math.abs(na) > .7) === (ax === 0))) { const m = Math.max(1, Math.round(l / 3.4)); for (let k = 0; k < Math.max(1, Math.round((roof - 2.6) / 2.9)); k++) for (let i = 0; i < m; i++) { const u = (i + .5) * l / m, wd = rnd(q + i * 3) < .4 ? .8 : .45, on = rnd(q * 13 + i + k * 5) < .2, z = .03; full ? windowIn(K, f2, {u0: u - wd, u1: u + wd, y0: 3.4 + k * 2.9, y1: 4.6 + k * 2.9, d: -.02}, t, 2, 1, q + i, on) : K.quad(f2.P(u - wd, 3.4 + k * 2.9, z), f2.P(u + wd, 3.4 + k * 2.9, z), f2.P(u + wd, 4.6 + k * 2.9, z), f2.P(u - wd, 4.6 + k * 2.9, z), on ? [.5, .2, .05] : DARK, on ? 4 : 1, on ? [.8, .37, .1] : DARK); } }
      }
    }
    const tri = ShapeUtils.triangulateShape(P.map(p => ({x: p[0], y: p[1], equals(o) { return o.x === this.x && o.y === this.y; }})), []); K.flat(P.map(p => W(p[0], p[1], yR)), tri.flat(), [0, 1, 0], gr, 5);
    if (full && !lite.on) {   // things on roofs: vent pipes, a skylight, a chimney, now and then solar panels
      const r = k => rnd(q * 13 + k), spot = (k, g) => { for (let j = 0; j < 7; j++) { const a = lerp(a0 + g, a1 - g, r(k + j * 61)), d = lerp(d0 + g, d1 - g, r(k + 1 + j * 61)); if (roomAt(P, a, d) > g * .8) return at(a, d, yR); } return null; }, tin = hex(0xb9bcbd), D = K.d;
      for (let k = 0; k < 2 + r(1) * 3; k++) { const s = spot(20 + k * 2, 1.2), y = .35 + r(30 + k) * .5; if (!s) continue; bx(D, s, -.06, .06, 0, y, -.06, .06, tin, 2); bx(D, s, -.13, .13, y, y + .09, -.13, .13, tin, 2); }
      const S1 = r(2) < .6 && spot(40, 1.6), S2 = r(3) < .45 && spot(44, 1.2), S3 = r(4) < .16 && spot(48, 2.8);
      if (S1) { const s = S1; bx(D, s, -.75, .75, 0, .28, -.5, .5, hex(0xdedcd6), 2); D.quad(s.P(-.66, .30, .42), s.P(.66, .30, .42), s.P(.66, .30, -.42), s.P(-.66, .30, -.42), [.10, .14, .17], 1); }
      if (S2) { const s = S2; bx(D, s, -.3, .3, 0, .75, -.3, .3, shade(c, .9)); bx(D, s, -.18, .18, .75, 1, -.18, .18, hex(0x8d6a58), 2); }
      if (S3) { const s = S3; for (let k = -1; k < 2; k++) for (let j = 0; j < 2; j++) for (const [e, C, M] of [[0, [.030, .045, .085], 2], [-.04, [.35, .35, .35], 2]]) D.quad(s.P(k * 1.06 - .5, .16 + e, .9 - j * 1.7), s.P(k * 1.06 + .5, .16 + e, .9 - j * 1.7), s.P(k * 1.06 + .5, .40 + e, -.58 - j * 1.7), s.P(k * 1.06 - .5, .40 + e, -.58 - j * 1.7), C, M); }
    }
  }
  return placed;
}
