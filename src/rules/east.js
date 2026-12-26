// THE BIKE'S RIDE BEYOND THE LAKE as rows of data: from the road by Blue Heron Lake down to the Japanese Tea Garden, across the plaza before the bandshell, along the promenade, past the Conservatory of Flowers, over Hippie Hill and onto the track of Kezar Stadium.
// It begins where the leap from Strawberry Hill comes down, and runs the way one rides: its meters are the world's meters. The same fields as park.js and climb.js, so that rules, body, camera, sound and the drawn ground can use it like any other.
//   const east = eastCourse(E)      E = the unpacked public/bake/east.bin (tools/bake-east.mjs)
import {clamp, mix, TUNING} from './feel.js';
import {Way} from './course.js';
import {box} from './park.js';
import {paces} from './climb.js';
import {rowsOf, sorted} from './lines.js';
import {EDGES} from './edges-east.js';
import {ss} from '../shared/frame.js';
/** waves of the earth, where the real ground rolls or a root lifts the path; raised crossings on the promenade: [from, how many, meters each, height of each crest, how] */
const WAVES = [[146, 1, 12, [.24], 'earth'], [226, 2, 14, [.28, .34], 'earth'], [352, 2, 15, [.42, .34], 'earth'], [700, 1, 13, [.24], 'earth'], [1118, 1, 11, [.22], 'hump'], [1254, 1, 11, [.20], 'hump'], [1392, 1, 11, [.22], 'hump'], [1846, 1, 11, [.22], 'hump'], [2002, 2, 14, [.36, .44], 'earth'], [2206, 3, 15, [.38, .52, .40], 'earth'], [2286, 1, 14, [.34], 'earth'], [2482, 2, 14, [.36, .30], 'earth']];
/** how far from the middle the bike may go, by the ground it is on */
const ROOM = {'JFK Promenade': 5.4, 'Music Concourse': 4.6, 'Kezar Stadium, the track': 4.2, 'Blue Heron Lake Drive': 3.4, 'Hagiwara Tea Garden Drive': 3.2, 'Music Concourse Drive': 3.2, 'Conservatory of Flowers': 2.9};
/** where it is only as wide as it is: [from, to, meters to either side]. The arch of Kezar's gate */
export const ARCHES = [[2566, 2586, 1.9]];
export function eastCourse(E) {
  const way = new Way(E.X, E.Z, E.Y, 1), n = way.n, legAt = Array.from({length: n}, (_, s) => E.legs.findLast(g => g.starts_at_m <= s)), what = legAt.map(g => g.surface), half = box(box(legAt.map(g => g.half), 6), 6), hard = box(box(Float32Array.from(what, w => w === 'asphalt' ? 1 : 0), 3), 3), stairs = new Array(n).fill(false), zero = new Float64Array(n), radius = i => 1 / Math.max(1e-6, Math.abs(way.bend[clamp(i, 0, n - 1)]));
  Object.assign(way, {legs: E.legs, legAt, what, half, hard}); const {most, pace} = paces(way, what, stairs, radius, zero);
  const sets = WAVES.map(([s, m, gap, tall, how]) => ({s, n: m, gap, to: s + m * gap, tall, how, low: m === 1})), setAt = new Int16Array(n).fill(-1); sets.forEach((q, k) => { for (let s = q.s; s <= q.to; s++) setAt[s] = k; });
  const roller = s => { const k = setAt[clamp(Math.floor(s), 0, n - 1)], q = k < 0 ? null : sets[k]; return q && s >= q.s && s < q.to ? q : null; }, bump = s => { const q = roller(s); if (!q) return 0; const u = (s - q.s) / q.gap; return q.tall[Math.min(q.n - 1, Math.floor(u))] / 2 * (1 - Math.cos(2 * Math.PI * u)); };
  // good places to jump: the up side of every wave, and wherever the real ground falls away after a rise
  const climbs = sets.flatMap(q => Array.from({length: q.n}, (_, k) => ({at: q.s + q.gap * (k + .25), lift: 0, low: q.low, top: q.s + q.gap * (k + .5)}))); { const S = way.sin, soft = i => S[clamp(i + 9, 0, n - 1)] - S[clamp(i - 9, 0, n - 1)]; for (let s = 40; s < n - 90; s++) if (soft(s) > .045 && soft(s) >= soft(s - 6) && soft(s) >= soft(s + 6) && climbs.every(c => Math.abs(c.at - s) > 26)) climbs.push({at: s, lift: 0, low: false, top: s + 4}); climbs.sort((a, b) => a.at - b.at); }
  const at = (B, s) => { const i = s < 0 ? 0 : s >= n - 1 ? n - 2 : Math.floor(s); return mix(B[i], B[i + 1], clamp(s - i, 0, 1)); };
  const shape = (s, d) => { const h = at(half, s), e = Math.abs(d), earth = 1 - at(hard, s); return bump(s) * ss(h + 5, h + .2, e) + earth * (.06 * Math.exp(-(((e - h - .26) / .22) ** 2)) - .05 * Math.max(0, 1 - (e / h) ** 2)); };
  const free = box(box(legAt.map(g => ROOM[g.street] ?? g.half + 1.3), 8), 8), left = Float32Array.from(free), right = Float32Array.from(free);   /* (room.js looks at trunks, basins and benches and takes away what is not there) */
  return {id: 'east', kind: 'bike', way, n, left, right, roof: [], legs: E.legs, legAt, what, half, wide: free, bank: zero, banked: zero, radius, most, pace, sets, roller, bump, climbs, lips: climbs, stairs, shape, lines: sorted(rowsOf(EDGES)), profile: s => way.at(way.y, s), corners: [], cross: E.crossings.map(q => ({...q})), stretches: E.stretches, end: n - 4, at, here: m => m, there: s => s, sideOf: d => d, legless: false};
}
