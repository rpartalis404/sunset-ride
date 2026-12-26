// HOUSES JUST OUTSIDE THE WOODS that one sees where the trail leaves the trees. The map gives them as plain boxes, and those stay as their bodies; here they get faces: stucco in evening colors, windows with light behind them, garage doors, roofs of clay tiles.
//   Fulton Street at 47th Avenue (seen from 4,345 to 4,290 m), the Senior Center (3,440 to 3,250 m) and the clubhouse of the model yachts (3,500 to 3,270 m)
import {Craft, CONCRETE, PAINT, TILE, WOOD, METAL, LAMP, frame, rnd, lerp, shade, vn} from './craft.js';
import {both} from './stuff.js';
const {sin, cos, PI, max, min, round, hypot} = Math, WARM = [1.02, .62, .29], DARK = [.050, .062, .078], TRIM = [.80, .77, .70], CLAY = [.47, .215, .125], FOOT = [.40, .37, .33];
/** a box of the map: middle, foot, whole width and depth, height, turned by so many degrees */
const box = (x, z, y, a, b, h, turn) => { const t = turn * PI / 180, U = [cos(t), 0, sin(t)], W = [-sin(t), 0, cos(t)]; return {x, z, y, a: a / 2, b: b / 2, h, U, W}; }, neg = v => v.map(q => -q);
/** one side of it as a frame for whoever stands before it. 0 south, 1 west, 2 north, 3 east */
const side = (B, k) => { const {U, W} = B, [n, r, far] = [[W, U, B.b], [neg(U), W, B.a], [neg(W), neg(U), B.b], [U, neg(W), B.a]][k]; return {F: frame([B.x + n[0] * far, B.y, B.z + n[2] * far], r, n), half: k % 2 ? B.b : B.a}; };
/** a window that stands a hand's breadth before the wall. late: 0 has light from the beginning, .01 to .3 later, -1 stays dark */
function window(K, F, u, y, w, h, late, seed, panes = 2) {
  const D = K.d; K.box(F, u - w - .10, u + w + .10, y - .10, y + h + .12, 0, .08, TRIM, PAINT); K.box(F, u - w - .18, u + w + .18, y - .20, y - .10, 0, .20, shade(TRIM, .95), PAINT); const c = late < 0 ? DARK : shade(WARM, .66 + .55 * rnd(seed)); K.quad(F.P(u - w, y, .09), F.P(u + w, y, .09), F.P(u + w, y + h, .09), F.P(u - w, y + h, .09), shade(c, .82), late < 0 ? METAL : LAMP + late, shade(c, 1.15));
  for (let i = 1; i < panes; i++) K.box(F, lerp(u - w, u + w, i / panes) - .035, lerp(u - w, u + w, i / panes) + .035, y, y + h, .09, .13, TRIM, PAINT); D.box(F, u - w, u + w, y + h * .62 - .025, y + h * .62 + .025, .09, .12, TRIM, PAINT);
}
/** a hipped roof of round tiles over the box, rows of six tiles */
function tiles(K, B, rise, off) {
  const V = min(B.a, B.b) + off, len = hypot(V, rise), rows = max(1, round(len / 2.16)), H = B.h; for (let k = 0; k < 4; k++) { const {F, half} = side(B, k), U = half + off, long = half >= max(B.a, B.b) - .01, at = (u, t) => F.P(u * (long ? 1 - V * t / U : 1 - t), H + rise * t, off - V * t), nu = max(6, round(U * .9));
    for (let j = 0; j < rows; j++) K.net(nu, 1, (i, e) => at(lerp(-U, U, i / nu), (j + e) / rows), (i, e) => shade(CLAY, .72 + .60 * vn(i * .9 + k * 7, (j + e) * 1.4, 5 + k)), TILE, {at: (i, e) => [lerp(-U, U, i / nu) * (long ? 1 - V * (j + e) / rows / U : 1 - (j + e) / rows), (e - .5) * 2.16]});
    K.quad(F.P(-U, H - .02, off), F.P(-half, H - .02, 0), F.P(half, H - .02, 0), F.P(U, H - .02, off), [.17, .115, .075], WOOD); K.box(F, -U, U, H - .16, H + .02, off - .06, off, [.23, .16, .10], WOOD); }
}
/** a row house of the avenues, seen from the street before it: garage, front door, a bay with three windows, a little roof of tiles under the parapet */
function rowHouse(K, B, skin, seed) {
  const {F, half: a} = side(B, 0), D = K.d, r = i => rnd(seed * 31 + i), c = shade(skin, .95 + .1 * r(1)), flip = r(2) < .5 ? -1 : 1, top = B.h + .45; K.quad(F.P(-a, 0, .03), F.P(a, 0, .03), F.P(a, top, .03), F.P(-a, top, .03), shade(c, .90), PAINT, shade(c, 1.04)); K.box(F, -a, a, 0, .35, .02, .10, shade(c, .62), CONCRETE); K.box(F, -a - .04, a + .04, top - .14, top + .02, -.30, .14, shade(TRIM, 1.05), PAINT);
  const g = flip * (a - 1.95), door = -flip * (a - 1.25), gc = [[.12, .085, .06], [.075, .11, .085], [.44, .42, .38], [.14, .13, .125]][Math.floor(r(3) * 4)]; K.box(F, g - 1.42, g + 1.42, 0, 2.36, .02, .09, shade(TRIM, .9), PAINT); K.quad(F.P(g - 1.27, .02, .10), F.P(g + 1.27, .02, .10), F.P(g + 1.27, 2.2, .10), F.P(g - 1.27, 2.2, .10), gc, PAINT); for (let i = 1; i < 4; i++) D.box(F, g - 1.27, g + 1.27, i * .55 - .02, i * .55 + .02, .10, .12, shade(gc, .55), PAINT);
  K.box(F, door - .74, door + .74, .4, 2.95, .02, .12, shade(TRIM, .95), PAINT); K.quad(F.P(door - .5, .5, .13), F.P(door + .5, .5, .13), F.P(door + .5, 2.2, .13), F.P(door - .5, 2.2, .13), [.10, .065, .045], WOOD); K.quad(F.P(door - .5, 2.3, .13), F.P(door + .5, 2.3, .13), F.P(door + .5, 2.75, .13), F.P(door - .5, 2.75, .13), shade(WARM, 1.1), LAMP); for (let i = 0; i < 3; i++) K.box(F, door - .9, door + .9, 0, .5 - i * .16, .10 + i * .30, .42 + i * .30, shade(FOOT, .95), CONCRETE);
  const y0 = 3.15, y1 = B.h - 1.5, w = a - 1.0, out = .78, Q = frame(F.P(0, 0, out), F.r, F.n); K.box(F, -w, w, y0, y1, 0, out, shade(c, 1.03), PAINT); K.box(F, -w - .08, w + .08, y0 - .22, y0, 0, out + .08, shade(TRIM, .95), PAINT); const late = [0, .06, -1, .12, 0]; for (let i = 0; i < 3; i++) window(K, Q, (i - 1) * w * .64, y0 + .85, w * .24, y1 - y0 - 1.45, late[Math.floor(r(5 + i) * 5)], seed * 7 + i, 2);
  // the eyebrow of tiles
  const n = max(6, round(a * 2 / .8)); K.net(n, 1, (i, e) => F.P(lerp(-a, a, i / n), lerp(y1 - .08, y1 + .95, e), lerp(out + .42, .05, e)), (i, e) => shade(CLAY, .72 + .6 * vn(i * .8 + seed * 5, e * 2, 9)), TILE, {at: (i, e) => [lerp(-a, a, i / n), (e - .5) * 1.3]}); K.quad(F.P(-a, y1 - .10, out + .42), F.P(-a, y1 - .10, 0), F.P(a, y1 - .10, 0), F.P(a, y1 - .10, out + .42), [.16, .11, .07], WOOD); for (const e of [-1, 1]) K.flat([F.P(e * a, y1 - .1, 0), F.P(e * a, y1 - .1, out + .42), F.P(e * a, y1 + .95, .05)], e > 0 ? [0, 1, 2] : [0, 2, 1], [F.r[0] * e, 0, F.r[2] * e], shade(c, .8), PAINT);
}
/** the side wall of the last house in a row: a few small windows, a pipe, a gas meter */
function flank(K, B, k, skin, seed) {
  const {F, half} = side(B, k), c = shade(skin, .92), top = B.h + .45; K.quad(F.P(-half, 0, .03), F.P(half, 0, .03), F.P(half, top, .03), F.P(-half, top, .03), shade(c, .86), PAINT, shade(c, 1.03)); K.box(F, -half, half, 0, .4, .02, .10, shade(c, .60), CONCRETE); K.box(F, -half - .04, half + .04, top - .14, top + .02, -.30, .14, shade(TRIM, 1.0), PAINT); K.box(F, -half, half, 2.86, 2.98, .02, .08, shade(c, .82), PAINT);
  [[-.70, 4.4, .42, 1.25, 0], [-.44, 4.7, .28, .85, -1], [-.10, 4.4, .55, 1.25, .05], [.22, 4.4, .42, 1.25, 0], [.62, 4.4, .55, 1.25, 0], [-.30, 1.2, .34, .9, .1], [.44, 1.2, .34, .9, 0]].forEach(([u, y, w, h, late], i) => window(K, F, u * half, y, w, h, late, seed * 5 + i, w > .4 ? 2 : 1));
  K.tube([F.P(half * .84, .2, .12), F.P(half * .84, top - .2, .12)], .055, 6, shade(TRIM, .85), PAINT, {caps: false}); K.tube([F.P(-half * .56, .2, .12), F.P(-half * .56, 5.8, .12)], .04, 6, [.20, .19, .18], METAL, {caps: false}); K.box(F, half * .70 - .22, half * .70 + .22, .5, 1.05, .04, .30, [.28, .29, .28], METAL);
}
/** a long low house of stucco with rows of windows under a roof of tiles */
function hall(K, B, skin, rows, sides, seed, {rise = 2.8, off = .8, door = null} = {}) {
  for (const k of sides) { const {F, half} = side(B, k); K.quad(F.P(-half, 0, .03), F.P(half, 0, .03), F.P(half, B.h, .03), F.P(-half, B.h, .03), shade(skin, .88), PAINT, shade(skin, 1.03)); K.box(F, -half - .06, half + .06, 0, .55, .0, .12, FOOT, CONCRETE); K.box(F, -half - .08, half + .08, B.h - .42, B.h - .12, 0, .16, shade(TRIM, .98), PAINT);
    rows.forEach(([y, w, h, step], j) => { if (j) K.box(F, -half - .05, half + .05, y - 1.0, y - .78, 0, .11, shade(TRIM, .95), PAINT); const n = Math.floor((half * 2 - 1.6) / step); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * step; if (door === k && Math.abs(u) < 2.4 && j === 0) continue; const q = rnd(seed * 13 + k * 97 + j * 31 + i); window(K, F, u, y, w, h, q < .30 ? .04 + q * .3 : q < .40 ? -1 : 0, seed + k * 50 + j * 20 + i, 2); } });
    if (door === k) { K.box(F, -1.9, 1.9, 0, 3.5, 0, .62, shade(skin, 1.05), PAINT); K.box(F, -2.05, 2.05, 3.5, 3.72, 0, .76, TRIM, PAINT); K.quad(F.P(-1.15, .1, .64), F.P(1.15, .1, .64), F.P(1.15, 2.7, .64), F.P(-1.15, 2.7, .64), shade(WARM, .95), LAMP, shade(WARM, 1.2)); for (const u of [-1.15, 0, 1.15]) K.box(F, u - .06, u + .06, .05, 2.8, .64, .72, [.10, .13, .10], PAINT); for (let i = 0; i < 3; i++) K.box(F, -2.3, 2.3, 0, .15 * (3 - i) - .05, .6 + i * .36, 1.0 + i * .36, shade(FOOT, 1.1), CONCRETE); } }
  tiles(K, B, rise, off);
}
export function makeHouses() {
  const A = new Craft(), C = new Craft();
  [[-1393.7, -1383.8, 12.7, 9.5, 23, 8.5, -3], [-1384.3, -1383.2, 12.9, 9, 20.5, 9, -4], [-1376, -1381, 13.4, 7.5, 13, 8.8, -3], [-1368.5, -1382, 13.8, 8, 13, 9.5, -3]].forEach((b, i) => rowHouse(A, box(...b), [[.60, .47, .33], [.46, .52, .50], [.66, .59, .47], [.58, .42, .37]][i], i + 3)); flank(A, box(-1393.7, -1383.8, 12.7, 9.5, 23, 8.5, -3), 1, [.60, .47, .33], 4);
  const senior = box(-463.3, -1365.3, 35.7, 23, 31.5, 7.8, -4), club = box(-337.2, -1221.2, 38, 14, 26.5, 4.3, -11); hall(C, senior, [.70, .64, .54], [[1.05, .62, 1.95, 2.55], [4.75, .62, 1.75, 2.55]], [0, 1, 3], 5, {rise: 4.9, off: .95, door: 0}); hall(C, club, [.62, .56, .46], [[1.10, .70, 1.65, 2.8]], [0, 1, 2], 9, {rise: 3.6, off: .9, door: 1});
  const o = {shadow: false, noAO: true, fine: 70}; return {avenue: both(A, {name: 'houses at 47th Avenue', max: 260, ...o}).filter(Boolean), halls: both(C, {name: 'Senior Center and clubhouse', max: 460, ...o}).filter(Boolean), senior: [[senior.x - 11.5, 41, senior.z + 15.7], [senior.x, 42, senior.z + 15.7], [senior.x - 11.5, 42, senior.z]]};
}
