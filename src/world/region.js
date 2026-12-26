// THE GROUND beside a line: heights from the survey every 4 m, and along the line the road or trail itself, smooth and wide enough to ride. One function for wheels, plants, camera and the drawn ground.
//   const land = makeRegion(T, way, section)     T = unpacked hill.bin or park.bin
//   land.raw(x, z)  the survey          land.near(x, z) → [s, d], meters along the line and to its right          land.at(s, d, x, z) or land.ground(x, z)  the ground
// section = {core(s, d): height above the way's own height, inner(s), outer(s): between these distances from the middle the road melts into the land}
import {ss, westOf, northOf, clamp01} from '../shared/frame.js';
import {edge} from '../shore/ground.js';
import {inKezar, onGravel} from '../rules/grounds.js';
export function makeRegion(T, way, section, to = way.n) {
  const {H, x0, z0, step: S, nx, nz, low, unit} = T, n = Math.min(way.n, to);
  // soft curves through the survey: no facet on any slope
  const raw = (x, z) => { let u = (x - x0) / S, v = (z - z0) / S; u = u < 1 ? 1 : u > nx - 2.01 ? nx - 2.01 : u; v = v < 1 ? 1 : v > nz - 2.01 ? nz - 2.01 : v; const i = Math.round(u), j = Math.round(v), a = u - i, b = v - j, w0 = .5 * (.5 - a) ** 2, w1 = .75 - a * a, w2 = .5 * (.5 + a) ** 2, k = j * nx + i, r = q => H[q - 1] * w0 + H[q] * w1 + H[q + 1] * w2; return (r(k - nx) * .5 * (.5 - b) ** 2 + r(k) * (.75 - b * b) + r(k + nx) * .5 * (.5 + b) ** 2) * unit + low; };
  // the nearest place on the line, by a coarse grid and a short search
  const C = 8, bw = Math.ceil(nx * S / C) + 1, bh = Math.ceil(nz * S / C) + 1, bin = new Int16Array(bw * bh).fill(-1), far = new Float32Array(bw * bh).fill(1e9);
  for (let s = 0; s < n; s += 3) { const X = way.x[s], Z = way.z[s], i = Math.floor((X - x0) / C), j = Math.floor((Z - z0) / C); for (let b = -20; b <= 20; b++) for (let a = -20; a <= 20; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= bw || v >= bh) continue; const d = (x0 + (u + .5) * C - X) ** 2 + (z0 + (v + .5) * C - Z) ** 2, k = v * bw + u; if (d < far[k]) { far[k] = d; bin[k] = s; } } }
  const LOOK = 24, E = new Float64Array(LOOK * 2 + 4), U = new Float64Array(LOOK * 2 + 4), out = [0, 0, 0], near = (x, z, hint = -1) => {
    let c = hint; if (c < 0) { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); c = i < 0 || j < 0 || i >= bw || j >= bh ? -1 : bin[j * bw + i]; if (c < 0) { out[0] = 0; out[1] = 999; out[2] = way.y[0]; return out; } }
    let best = 1e18, s = 0, d = 0; const X = way.x, Z = way.z, from = Math.max(0, c - LOOK), end = Math.min(n - 2, c + LOOK);   // far enough to see around the sharpest corner
    for (let k = from; k <= end; k++) { const dx = X[k + 1] - X[k], dz = Z[k + 1] - Z[k], q = dx * dx + dz * dz || 1; let u = ((x - X[k]) * dx + (z - Z[k]) * dz) / q; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = x - X[k] - u * dx, ez = z - Z[k] - u * dz, e = ex * ex + ez * ez; E[k - from] = e; U[k - from] = k + u; if (e < best) { best = e; s = k + u; d = ez * dx - ex * dz; } }
    // inside a corner two places on the line are equally near. The answer slides from one to the other, or the ground would have a step there
    let w = 0, m = 0, h = 0; const rate = 1.6 / (1 + 1.2 * Math.sqrt(best)); for (let k = from; k <= end; k++) { const q = (E[k - from] - best) * rate; if (q < 11) { const v = Math.exp(-q), t = U[k - from], j = t | 0; w += v; m += v * t; h += v * (way.y[j] + ((way.y[j + 1] ?? way.y[j]) - way.y[j]) * (t - j)); } } s = m / w;
    out[0] = s; out[1] = Math.sqrt(best) * (d < 0 ? -1 : 1); out[2] = h / w; return out; };   // out[2]: the line's height there, blended the same way
  const at = (s, d, x, z, line = way.at(way.y, s)) => { const e = Math.abs(d), a = section.inner(s), b = section.outer(s); if (e >= b) return raw(x, z); const y = line + section.core(s, d); return e <= a ? y : y + (raw(x, z) - y) * ss(a, b, e); };
  const ground = (x, z, hint) => { const q = near(x, z, hint); return at(q[0], q[1], x, z, q[2]); }, P = {}, onLine = (s, d) => { way.point(s, d, P); return [P.x, at(s, d, P.x, P.z), P.z]; };
  return {T, way, n, raw, near, at, ground, onLine, section};
}
/** the hill, meters 0 to 2782 of the skateboard's line: road with a low crown, curb and sidewalk; on the stairs a smooth slope as wide as the steps */
export const hillRegion = (T, way, half, stairs, steps = []) => { const fine = s => { for (const f of steps) if (s > f.from && s < f.to) return f.fine(s); return 0; }; const soft = (A, w) => Float32Array.from(A, (_, i) => { let t = 0; for (let k = -w; k <= w; k++) t += A[Math.max(0, Math.min(A.length - 1, i + k))]; return t / (2 * w + 1); }), H = soft(half, 3), S = soft(stairs.map(Number), 3), h = s => way.at(H, s), st = s => way.at(S, s);
  const land = makeRegion(T, way, {core: (s, d) => -.10 * Math.min(1, (d / h(s)) ** 2) * (1 - st(s)) + fine(s), inner: s => h(s) + 4.3 - 3.7 * st(s), outer: s => h(s) + 12 - 5 * st(s)}, 2826);
  // curbs: 15 cm, none on the stairs
  land.rise = (s, d) => { const e = Math.abs(d) - h(s); return e < -.06 ? 0 : (.15 * ss(-.06, .06, e) + .02 * Math.min(1, Math.max(0, e) / 4)) * (1 - st(s)) * ss(h(s) + 8, h(s) + 5, Math.abs(d)) * ss(-.5, 3.5, s); }; land.half = h; land.wild = (s, d) => Math.abs(d) > h(s) + 4.8 ? 1 : 0; return land; };
/** the park: groove, soft shoulders, banks and rollers; six meters beyond the tread it is the woods' own floor */
export const PARK_END = 5246;   // from this meter of the trail on, the ground is the beach's own
export const parkRegion = (T, course, shore = null) => { const land = makeRegion(T, course.way, {core: course.shape, inner: s => course.at(course.half, s) + .4, outer: s => course.at(course.half, s) + (course.what[Math.floor(s)] === 'asphalt' ? 9 : 6)}); land.half = s => course.at(course.half, s); land.wild = () => 1;
  if (shore) { const raw = land.raw, at = land.at, sea = (x, z) => { const a = westOf(x, z), d = northOf(x, z), k = ss(-2, 5, a - edge(d)); return [a, d, k]; };
    land.raw = (x, z) => { const [a, d, k] = sea(x, z); return k <= 0 ? raw(x, z) : k >= 1 ? shore.at(a, d) : raw(x, z) + (shore.at(a, d) - raw(x, z)) * k; };
    land.at = (s, d, x, z, line) => { if (s < PARK_END) return at(s, d, x, z, line); const h = course.at(course.half, s), y = shore.at(westOf(x, z), northOf(x, z)) + course.bump(s) * ss(h + 1.6, h + .1, Math.abs(d)), k = clamp01((s - PARK_END) / 16); return k >= 1 ? y : at(s, d, x, z, line) * (1 - k) + y * k; };
    land.ground = (x, z, hint) => { const q = land.near(x, z, hint); return land.at(q[0], q[1], x, z, q[2]); }; const P = {}; land.onLine = (s, d) => { course.way.point(s, d, P); return [P.x, land.at(s, d, P.x, P.z), P.z]; };
    for (let s = PARK_END; s < course.n; s++) { const k = clamp01((s - PARK_END) / 16), x = course.way.x[s], z = course.way.z[s]; course.way.y[s] += (shore.at(westOf(x, z), northOf(x, z)) - course.way.y[s]) * k; } course.way.slopes(); } course.base = (x, z, s) => land.ground(x, z, Math.round(s)) - course.bump(s); course.rise = (x, z, s) => course.bump(s); return land; };
/** the park beyond the lake: tea garden, plaza, promenade, meadow, stadium (rules/east.js). The survey's own ground, the ways smoothed into it */
export const eastRegion = (T, course) => { const land = makeRegion(T, course.way, {core: course.shape, inner: s => course.at(course.half, s) + .4, outer: s => course.at(course.half, s) + (course.what[Math.floor(s)] === 'asphalt' ? 9 : 6)}); land.half = s => course.at(course.half, s); land.wild = (s, d, x, z) => inKezar(x, z) > -17 || onGravel(x, z) > -.5 ? 0 : 1; course.base = (x, z, s) => land.ground(x, z, Math.round(s)) - course.bump(s); course.rise = (x, z, s) => course.bump(s); course.land = land; return land; };
