// HOW FAR FROM THE MIDDLE OF THE TRAIL THE BIKE MAY RIDE, to the left and to the right, for every meter. Asked for by the person this game is for: more room from side to side.
// Beside the tread it is rough ground between the trees: up to the next trunk, bush, bank or water, narrowing softly before every one of them, so that nobody ever rides into anything.
//   trailRoom(park, glade, WOOD, [{s, d, r}]) → {left, right}   meters, both positive, in the park's own direction (0 is the summit). things = what else stands beside the way
import {clamp} from './feel.js';
import {TUNNELS} from '../park/tunnels.js';
const TRUNK = [.50, .45, .55, .45, .45, .30, .80, .90, .45, .75, .85, .35], ARMS = .80, BESIDE = 2.6, SLOPE = .15;   // half a trunk at size 1, half a handlebar and .45 m of air, how far beside the tread, meters inward per meter ahead
// bridges, tunnels, steps, the doorway and the two roads: [from, to, room]. There it is as wide as it is
const GATES = [[0, 24, 1.0], [812, 850, 1.75], [1326, 1372, 4.2], [1686, 1698, .9], [5172, 5208, 1.1]];
//   openTrail(park, glade, WOOD)  → before anything is planted or drawn: what grows too close steps back from the trail, so that it is wide nearly everywhere (both the game and the tests call it)
// trees that stood in the camera's view on the way up, and those that the park's own things (benches, kiosks, tunnels of leaves) have taken the place of
const FELLED = [13277, 19964, 3518, 12616, 17413, 13407, 13408, 13560, 14856, 14870, 14629, 7695, 5605, 5541, 5489, 3304, 3202, 6241, 8283, 8235, 11243, 11231, 11237, 12615, 13926, 13915, 15190, 15193, 16250, 16258, 17399];
const AIR = 1.55;   // meters of free ground beside the tread, at least
/** all plants near the line: calls each(index, meter, meters beside the middle, half a trunk) once for every one of them */
function beside(park, glade, WOOD, far, each) {
  const w = park.way, cell = 16, map = new Map(), key = (x, z) => Math.floor(x / cell) * 8192 + Math.floor(z / cell), best = new Map(); for (let i = 0; i < WOOD.x.length; i++) if (WOOD.size[i]) { const k = key(WOOD.x0 + WOOD.x[i] / 8 + 8192, WOOD.z0 + WOOD.z[i] / 8 + 8192); if (!map.has(k)) map.set(k, []); map.get(k).push(i); }
  for (let s = 0; s < park.n; s += 4) { const X = w.x[s] + 8192, Z = w.z[s] + 8192; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const i of map.get(key(X + a * cell, Z + b * cell)) ?? []) { const q = best.get(i); if (q !== undefined && Math.abs(q - s) < 60) continue; best.set(i, s); const [m, d] = glade.near(WOOD.x0 + WOOD.x[i] / 8, WOOD.z0 + WOOD.z[i] / 8, s); if (Math.abs(m - s) <= 40 && Math.abs(d) <= far) each(i, m, d, TRUNK[WOOD.kind[i]] * WOOD.size[i] / 120); } }
}
export function openTrail(park, glade, WOOD, felled = FELLED) {
  for (const i of felled) WOOD.size[i] = 0; const P = {}, list = []; beside(park, glade, WOOD, 8.5, (i, s, d, r) => list.push([i, s, d, r])); let moved = 0;
  for (const [i, s, d, r] of list) { const h = park.half[clamp(Math.round(s), 0, park.n - 1)], want = (h > 2.4 ? h - .6 : h + AIR) + r + ARMS + .55 * ((i * 7919 % 97) / 97); if (Math.abs(d) >= want) continue;   // each a little further or nearer, or they would stand in a row
    park.way.point(s, want * (d < 0 ? -1 : 1), P); if (Math.abs(glade.near(P.x, P.z, Math.round(s))[1]) < want - .5) { WOOD.size[i] = 0; continue; }   // on the inside of a sharp bend there is no such place
    WOOD.x[i] = Math.round((P.x - WOOD.x0) * 8); WOOD.z[i] = Math.round((P.z - WOOD.z0) * 8); moved++; }   // (its height comes from the ground, world/woods.js)
  return moved;
}
export function trailRoom(park, glade, WOOD, things = [], gates = GATES, tunnels = TUNNELS) {   // gates and tunnels belong to one line: another one brings its own (rules/east.js)
  const n = park.n, w = park.way, left = new Float32Array(n), right = new Float32Array(n), side = [left, right], road = s => park.half[s] > 2.4; for (let s = 0; s < n; s++) left[s] = right[s] = park.wide ? park.wide[s] : road(s) ? park.half[s] - .7 : park.half[s] + BESIDE;
  const block = (s0, d, r) => { const A = d < 0 ? left : right, free = Math.max(.35, Math.abs(d) - r - ARMS), long = r + .9; for (let s = Math.max(0, Math.floor(s0 - long)); s <= Math.min(n - 1, s0 + long); s++) if (free < A[s]) A[s] = free; };
  if (WOOD) { const cell = 16, map = new Map(), key = (x, z) => Math.floor(x / cell) * 8192 + Math.floor(z / cell); for (let i = 0; i < WOOD.x.length; i++) if (WOOD.size[i]) { const k = key(WOOD.x0 + WOOD.x[i] / 8 + 8192, WOOD.z0 + WOOD.z[i] / 8 + 8192); if (!map.has(k)) map.set(k, []); map.get(k).push(i); }
    const seen = new Set(); for (let s = 0; s < n; s += 4) { const X = w.x[s] + 8192, Z = w.z[s] + 8192; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const i of map.get(key(X + a * cell, Z + b * cell)) ?? []) { if (seen.has(i * 4096 + (s >> 5))) continue; seen.add(i * 4096 + (s >> 5)); const x = WOOD.x0 + WOOD.x[i] / 8, z = WOOD.z0 + WOOD.z[i] / 8, [q, d] = glade.near(x, z, s); if (Math.abs(q - s) > 40 || Math.abs(d) > 7.5) continue; const r = TRUNK[WOOD.kind[i]] * WOOD.size[i] / 120; if (Math.abs(d) - r < .45) continue; block(q, d, r); } } }
  for (const o of things) block(o.s, o.d, o.r);
  // too steep to the side, or water: not there
  const P = {}; for (let s = 0; s < n; s += 2) for (const k of [0, 1]) { const A = side[k], g = k ? 1 : -1, h = park.half[s]; let y = null; for (let d = h; d <= A[s] + .01; d += .5) { w.point(s, d * g, P); const now = glade.at(s, d * g, P.x, P.z); if (y !== null && Math.abs(now - y) > .34) { A[s] = Math.max(h * .7, d - .6); if (s + 1 < n) A[s + 1] = Math.min(A[s + 1], A[s]); break; } y = now; } }
  for (const [a, b, m] of gates) for (let s = a; s <= Math.min(n - 1, b); s++) { left[s] = Math.min(left[s], m); right[s] = Math.min(right[s], m); }
  for (const [a, b] of tunnels) for (let s = Math.max(0, a - 2); s <= Math.min(n - 1, b + 2); s++) for (const A of side) A[s] = Math.min(A[s], park.half[s] + 1.2);   // under the arches of leaves: as far as the bushes, not into them
  for (const A of side) { for (let s = 1; s < n; s++) A[s] = Math.min(A[s], A[s - 1] + SLOPE); for (let s = n - 2; s >= 0; s--) A[s] = Math.min(A[s], A[s + 1] + SLOPE); const S = A.slice(); for (let s = 0; s < n; s++) { let t = 0, m = 0; for (let k = -3; k <= 3; k++) { const j = clamp(s + k, 0, n - 1); t += S[j]; m++; } A[s] = Math.min(S[s], t / m); } }
  return {left, right};
}
