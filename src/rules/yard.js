// UNDER THE TOWER: the end of the bike's ride. From the last meter of the road a path of fine gravel leads between the tower's legs to a fallen blue gum on the western rim of the hill. Below it lie roofs, avenues and the sea.
// Plain numbers, no three.js: the rules ride over it, src/world/clearing.js draws it, the woods leave it free.
import {makeRegion} from '../world/region.js';
import {Way} from './course.js';
import {ss, lerp} from '../shared/frame.js';
const R = Math.PI / 180;
/** where the rider sits: on the trunk, eyes to the west. long: how far the trunk reaches to the right (north, where the path comes) and to the left, seat: its height */
export const GUM = {x: 3407.7, z: 424.6, th: 263 * R, long: [1.45, 5.2], seat: .50};
const END = [3412.9, 421.5, 252 * R], LAST = 3.4;             // here the wheels stop, and so much further the path runs, around the end of the trunk
/** the path as a way of its own, from the road's last meter. hill: the ground of the hill (skate.hill) */
export function makeYard(skate, side = 1.5) {
  const hill = skate.hill, a = skate.way.point(3, -side, {}), th = a.th + Math.PI, P = [[a.x, a.z], [a.x + Math.sin(th) * 20, a.z - Math.cos(th) * 20], [END[0] - Math.sin(END[2]) * 16, END[1] + Math.cos(END[2]) * 16], [END[0] + Math.sin(END[2]) * LAST, END[1] - Math.cos(END[2]) * LAST]];
  const at = u => [0, 1].map(k => (1 - u) ** 3 * P[0][k] + 3 * (1 - u) ** 2 * u * P[1][k] + 3 * (1 - u) * u * u * P[2][k] + u ** 3 * P[3][k]), X = [], Z = []; { let last = at(0), sum = 0, next = 0; for (let i = 0; i <= 4000; i++) { const p = at(i / 4000); sum += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; if (sum >= next) { X.push(p[0]); Z.push(p[1]); next++; } } }
  const way = new Way(X, Z, X.map((x, i) => hill.raw(x, Z[i])), 2), land = makeRegion(hill.T, way, {core: (s, d) => .03 - .05 * Math.max(0, 1 - (d / 1.3) ** 2), inner: s => 1.3, outer: s => 3.4}); const n = way.n, half = s => { const k = Math.max(0, s - (n - 4.6)) / 3.6; return (1.3 + .7 * ss(n - 16, n - 7, s)) * Math.sqrt(Math.max(.02, 1 - k * k)); }; land.half = half; land.rise = null;
  const away = (x, z) => x < 3396 || x > 3464 || z < 388 || z > 440, f = [Math.sin(GUM.th), -Math.cos(GUM.th)], r = [Math.cos(GUM.th), Math.sin(GUM.th)];
  return {way, n: way.n, land, gum: GUM, last: LAST, /** the ground around the trunk, for feet */ ground: (x, z) => land.ground(x, z),
    /** how deep the hill's own floor ducks under the path */
    press(x, z) { if (away(x, z)) return 0; const q = land.near(x, z), h = half(q[0]) + 2.5; return .42 * ss(h + .5, h - 1.6, Math.abs(q[1])) * ss(1, 5, q[0]); },
    /** may grass grow here? Not on the path, not under the trunk and not where feet stand */
    free(x, z) { if (away(x, z)) return true; const q = land.near(x, z), a = (x - GUM.x) * f[0] + (z - GUM.z) * f[1], b = (x - GUM.x) * r[0] + (z - GUM.z) * r[1]; if (Math.abs(q[1]) < half(q[0]) + .1) return false; return !(b > -GUM.long[1] - .2 && b < GUM.long[0] + .3 && Math.abs(a) < .42 || a > 0 && a < 1.45 && Math.abs(b) < .95 || Math.hypot(a - .6, b - GUM.long[0] - .5) < .9); }};
}
/** trees that must not stand here: on the path, around the trunk, and those whose tops would hide the evening. T: woods.bin with heights in meters, high(kind): how tall a tree of size 1 is */
export function fell(T, high, yard) {
  const eye = {x: GUM.x - Math.sin(GUM.th) * 4.4, z: GUM.z + Math.cos(GUM.th) * 4.4, y: yard.land.raw(GUM.x, GUM.z) + GUM.seat + 1.0}; let n = 0;
  for (let i = 0; i < T.count; i++) { const x = T.x0 + T.x[i] / 8, z = T.z0 + T.z[i] / 8; if (x < 2700 || x > 3470 || z < 200 || z > 760 || !T.size[i]) continue; const q = yard.land.near(x, z), top = T.y[i] + high(T.kind[i]) * T.size[i] / 120, dx = x - eye.x, dz = z - eye.z, r = Math.hypot(dx, dz), a = Math.atan2(dx, -dz), off = Math.atan2(Math.sin(a - GUM.th), Math.cos(a - GUM.th)) / R, small = T.kind[i] > 8;
    // low in the middle, where the sea is; to the sides taller and taller ones may stay and frame the picture
    const lid = -4.6 + 13 * ss(9, 27, off) + 13 * ss(-16, -31, off), hides = !small && Math.abs(off) < 34 && r < 640 && Math.atan2(top - eye.y, r) / R > lid && (Math.abs(off) < 29 || r < 30);
    if (hides || Math.abs(q[1]) < (small ? 2.4 : 5) || Math.hypot(x - GUM.x, z - GUM.z) < (small ? 4.2 : 9) || !small && Math.hypot(x - GUM.x + 10, z - GUM.z) < 13) { T.size[i] = 0; n++; } }
  return n;
}
void lerp;
