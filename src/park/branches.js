// THE SIDE PATHS: where a path of the real park leaves the trail it does so here, too, runs off between the trees and goes on as far as one can see. They cost no draw and no triangle: they are painted into the picture that knows the roads
// (src/world/roads.js), so the ground shows them, plants keep off them, and everything that asks roads.at() stands beside them.
//   const branches = paintPaths(roads, way)       before anything of the park is built          → {on(x, z): is this a side path, not a street, count, meters}
//   streetAt(roads)(x, z)                         roads.at without the side paths, for whoever looks for the edge of a street
import * as ROADS from '../world/roads.js';
import {PATHS} from './paths.js';
import {PARK_END} from '../world/region.js';
const {hypot, min, max, floor, ceil, round, exp, abs} = Math, T = ROADS.roadT, data = T.image.data, W = T.image.width, H = T.image.height, X0 = ROADS.X0, Z0 = ROADS.Z0, M = ROADS.M, THIN = M > 1 ? M * .5 + .25 : 0;   // the frame of that picture: M meters to a point. A path narrower than its points would fall into pieces
const ASPHALT = 204, EARTH = 240, OUT = 3, code = sd => max(0, min(255, round((sd + 8) * 15.9375))), isPath = o => data[o + 2] === ASPHALT || data[o + 2] === EARTH;   // streets have kinds of 40 to 200 there; the ground's shader reads 204 as asphalt without lines, 240 as earth (EARTH in roads.js)
export const onPath = (x, z) => { const i = floor((x - X0) / M), j = floor((z - Z0) / M); return i >= 0 && j >= 0 && i < W && j < H && isPath((j * W + i) * 4); };
/** meters to the edge of a side path, 9 where there is none */
export const nearPath = (x, z) => { const i = floor((x - X0) / M), j = floor((z - Z0) / M), o = (j * W + i) * 4; return i >= 0 && j >= 0 && i < W && j < H && isPath(o) ? data[o] / 15.9375 - 8 : 9; };
export const streetAt = roads => (x, z) => onPath(x, z) ? 9 : roads.at(x, z);
/** Crossover Drive beside the trail is a road for each direction, two lanes wide and with white dashes: the pack of the roads has it as narrow as a street of houses, with a yellow line */
function widen(roads) {
  for (const w of roads.ways) if (w.name === 'Crossover Drive') { w.kind = 3; w.half = max(w.half, 3.4); const {p, half} = w, r = half + 7.5; for (let k = 0; k < p.length - 2; k += 2) { const ax = p[k], az = p[k + 1], dx = p[k + 2] - ax, dz = p[k + 3] - az, q = dx * dx + dz * dz || 1, i0 = max(0, ceil((min(ax, ax + dx) - r - X0) / M - .5)), i1 = min(W - 1, floor((max(ax, ax + dx) + r - X0) / M - .5)), j0 = max(0, ceil((min(az, az + dz) - r - Z0) / M - .5)), j1 = min(H - 1, floor((max(az, az + dz) + r - Z0) / M - .5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + (i + .5) * M - ax, z = Z0 + (j + .5) * M - az, t = max(0, min(1, (x * dx + z * dz) / q)), d = hypot(x - t * dx, z - t * dz), c = code(d - half), o = (j * W + i) * 4; if (d - half > 7.5 || c > data[o] || c === data[o] && data[o + 2] !== 40) continue; data[o] = c; data[o + 1] = max(0, min(255, round(((z * dx - x * dz < 0 ? -d : d) + 4) * 31.875))); data[o + 2] = w.kind * 40; data[o + 3] = round(half * 25); } } }
}
export function paintPaths(roads, way) {
  let count = 0, meters = 0; widen(roads);
  for (const [kind, w20, joins, qx, qz, ...rest] of PATHS) { const earth = kind > 0; if (earth && !ROADS.EARTH) continue; const p = [[qx / 4, qz / 4]]; for (let i = 0, x = qx, z = qz; i < rest.length; i += 2) p.push([(x += rest[i]) / 4, (z += rest[i + 1]) / 4]);
    const from = [0]; for (let i = 1; i < p.length; i++) from.push(from[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const long = from.at(-1), w = max(w20 / 20, THIN), blue = earth ? EARTH : ASPHALT; count++; meters += long;
    // where it leaves the trail it is trodden wide
    const half = u => w + (joins & 1 ? 1.15 * exp(-max(0, u - 1.7) / 1.5) : 0) + (joins & 2 ? 1.15 * exp(-max(0, long - u - 1.7) / 1.5) : 0);
    for (let k = 1; k < p.length; k++) { const [ax, az] = p[k - 1], dx = p[k][0] - ax, dz = p[k][1] - az, q = dx * dx + dz * dz || 1, l = Math.sqrt(q), r = max(half(from[k - 1]), half(from[k])) + OUT, i0 = max(0, ceil((min(ax, ax + dx) - r - X0) / M - .5)), i1 = min(W - 1, floor((max(ax, ax + dx) + r - X0) / M - .5)), j0 = max(0, ceil((min(az, az + dz) - r - Z0) / M - .5)), j1 = min(H - 1, floor((max(az, az + dz) + r - Z0) / M - .5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + (i + .5) * M - ax, z = Z0 + (j + .5) * M - az, t = max(0, min(1, (x * dx + z * dz) / q)), d = hypot(x - t * dx, z - t * dz), h = half(from[k - 1] + t * l), sd = d - h; if (sd > OUT) continue; const o = (j * W + i) * 4, was = data[o] / 15.9375 - 8; if (sd >= was || !isPath(o) && was < 1.5) continue;   // a street keeps its edge and its gutter
        data[o] = code(sd); data[o + 1] = max(0, min(255, round(((z * dx - x * dz < 0 ? -d : d) + 4) * 31.875))); data[o + 2] = blue; data[o + 3] = round(h * 25); } } }
  // the trail's own tread lies above them: they end at its edge
  for (let s = 0; s < PARK_END; s++) { const [ax, az] = way.xz(s, 0), [bx, bz] = way.xz(s + 1, 0), dx = bx - ax, dz = bz - az, q = dx * dx + dz * dz || 1, h = way.half(s), r = h + 1.6; for (let j = ceil((min(az, bz) - r - Z0) / M - .5); j <= (max(az, bz) + r - Z0) / M - .5; j++) for (let i = ceil((min(ax, bx) - r - X0) / M - .5); i <= (max(ax, bx) + r - X0) / M - .5; i++) { const o = (j * W + i) * 4; if (!(o >= 0) || !isPath(o)) continue; const x = X0 + (i + .5) * M - ax, z = Z0 + (j + .5) * M - az, t = max(0, min(1, (x * dx + z * dz) / q)), v = code(h + .05 - hypot(x - t * dx, z - t * dz)); if (v > data[o]) data[o] = v; } }
  T.needsUpdate = true; return {on: onPath, near: nearPath, count, meters: round(meters)};
}
