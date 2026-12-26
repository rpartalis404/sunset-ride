// The bike's line through Golden Gate Park as rows of data: the way, what the ground is made of, how wide the tread is, how far the bends are banked, and every roller. No three.js.
import {clamp, mix, RAD, TUNING, STEP, rollStep, mayRide, bendSpeed} from './feel.js';
import {Way} from './course.js';
import {rnd, ss, lerp} from '../shared/frame.js';
import {TUNNELS} from '../park/tunnels.js';
const K = TUNING.bike;
export const box = (A, w) => { const n = A.length, o = new Float32Array(n); let s = 0; for (let k = -w; k <= w; k++) s += A[clamp(k, 0, n - 1)]; for (let i = 0; i < n; i++) { o[i] = s / (2 * w + 1); s += A[Math.min(n - 1, i + w + 1)] - A[Math.max(0, i - w)]; } return o; };
const wave = (s, p, k) => { const i = Math.floor(s / p), u = ss(0, 1, s / p - i); return lerp(rnd(i * 7 + k), rnd(i * 7 + 7 + k), u); };
// (the way's heights are smoothed over about ten meters: what is shorter than that is ours, the rollers)
// half the width of the tread for each kind of ground (twice made wider: more room from side to side was asked for)
const WIDE = {gravel: 1.85, asphalt: 2.2, chips: 1.7, dirt: 1.55, sand: 1.75, steps: 1.25}, ROAD = {842: 3.2, 1090: 3.2, 819: 2.1, 1329: 5.4, 1429: 1.9, 5308: 5, 5285: 3};
export function wayOfPark(L) {
  const q = L.park, way = new Way(L.parkX, L.parkZ, box(box(L.parkY, 4), 4), 2), n = way.n; way.legs = q.legs; way.legAt = Array.from({length: n}, (_, s) => q.legs.findLast(g => g.starts_at_m <= s));
  way.what = way.legAt.map(g => g.stairs ? 'steps' : /asphalt/.test(g.surface) ? 'asphalt' : /chips/.test(g.surface) ? 'chips' : /gravel|compacted/.test(g.surface) ? 'gravel' : /sand/.test(g.surface) ? 'sand' : 'dirt');
  way.radius = i => 1 / Math.max(1e-6, Math.abs(way.bend[clamp(i, 0, n - 1)])); way.banked = Uint8Array.from({length: n}, (_, i) => { const r = way.radius(i); return way.what[i] === 'asphalt' || i > 1676 && i < 1704 ? 0 : r < 8 ? 20 : r < 15 ? 15 : r < 30 ? 8 : 0; });
  way.half = box(box(Array.from({length: n}, (_, s) => ROAD[way.legAt[s].starts_at_m] ?? WIDE[way.what[s]] + (way.what[s] === 'dirt' ? .22 * (wave(s, 23, 3) - .4) + .20 * Math.min(1, way.banked[s] / 15) : 0)), 4), 4);
  way.hard = box(box(Float32Array.from({length: n}, (_, s) => way.what[s] === 'asphalt' ? 1 : 0), 3), 3);   // 1 on asphalt, 0 on earth, and a soft change between them: a lip of seven centimeters would throw the bike
  way.bank = box(box(Array.from({length: n}, (_, s) => Math.tan(way.banked[s] * RAD) * Math.sign(way.bend[s])), 4), 4); return way;
}
let half = null; export const TREAD = s => half ? half[Math.min(half.length - 1, s)] : 1; export const setTread = h => { half = h; };
/** the whole course */
export function parkCourse(L) {
  const way = wayOfPark(L), n = way.n, {what, radius, banked} = way, A = TUNING.roller.high / 2, sets = [], G = TUNING.ground, stairs = way.legAt.map(g => !!g.stairs); setTread(way.half);
  // what the bends ahead allow, for every meter: the slowest you may be there so that you need not brake hard. The bike rides UP this line, from the log at its last meter to the summit at its first (climb.js), so ahead is toward smaller meters
  const most = Float32Array.from({length: n}, (_, i) => { let may = 99; for (let m = 0; m < 26; m++) { const j = Math.max(0, i - m); if (radius(j) < 60) may = Math.min(may, mayRide(bendSpeed(radius(j), banked[j], G[what[j]].grip), m - 1, K.before)); } return may; });
  // one ride without rollers tells how fast the trail is at every place
  const pace = new Float32Array(n); { let s = n - 1, v = 0; while (s > 0) { const i = Math.ceil(s); pace[i] = v; v = rollStep(v, -way.sin[i], K, {most: most[i], roll: G[what[i]].roll}); s -= Math.max(v, .05) * STEP; } }
  // rollers: three to five in a set, then a rest. One roller lasts one bar of the trail's tune at the speed the trail gives there: about 15 m on the flat, 19 m on a slope
  const calm = (a, b) => { for (let i = Math.floor(a); i <= b; i++) if (Math.abs(way.sin[clamp(i, 0, n - 1)]) > .155) return false; return true; };   // no waves of earth on a ramp: the bike rides up here
  for (let s = 60; s < n - 110; s += 5) { const m = 3 + sets.length % 3, gap = TUNING.roller.bar * (pace[s + 20] || 8); if (calm(s, s + m * gap) && (!sets.length || s > sets.at(-1).to + 45) && Array.from({length: Math.ceil(m * gap)}, (_, k) => s + k).every(i => radius(i) > 28 && !/asphalt|sand|steps/.test(what[i]))) sets.push({s, n: m, gap, to: s + m * gap}); }
  // where bends or roads leave no room for a set, one low hump by itself about every hundred meters: a root, a log, the back of a small bridge
  { const full = [{to: 10}, ...sets, {s: n - 70}]; for (let k = 1; k < full.length; k++) for (let s = full[k - 1].to + 80; s < full[k].s - 90; s += 5) { const gap = TUNING.roller.bar * (pace[Math.floor(s)] || 8); if (calm(s, s + gap) && Array.from({length: Math.ceil(gap)}, (_, j) => Math.floor(s) + j).every(i => radius(i) > 16 && !/sand|steps/.test(what[i]))) { sets.push({s, n: 1, gap, to: s + gap, low: true}); s += gap + 80; } } sets.sort((a, b) => a.s - b.s);
    // nobody waits longer than about twenty seconds: a hump in the middle of what is still too long
    const T = [0]; for (let s = 0; s < n; s++) T.push(T[s] + 1 / Math.max(1, pace[s] || 6)); for (let k = 1; k < sets.length; k++) { const a = sets[k - 1], b = sets[k]; if (T[Math.floor(b.s)] - T[Math.floor(a.to)] < 19) continue; const mid = (a.to + b.s) / 2; for (let j = 0; j < 60; j++) { const s = Math.round(mid + (j % 2 ? 1 : -1) * Math.ceil(j / 2)), gap = TUNING.roller.bar * (pace[s] || 8); if (s < a.to + 30 || s + gap > b.s - 30 || !calm(s, s + gap) || !Array.from({length: Math.ceil(gap)}, (_, i) => s + i).every(i => radius(i) > 13 && !/sand|steps/.test(what[i]))) continue; sets.push({s, n: 1, gap, to: s + gap, low: true}); break; } } sets.sort((a, b) => a.s - b.s); }
  // Natural, not a pump track (asked for on December 26: "more natural rollers", "GGP is already getting crazy with so many jumps"): two or three waves in a row instead of up to five, no two crests alike, and every third row goes unless somebody would then wait too long. They are waves of the earth itself.
  // Five single low ones in deep wood are a fallen trunk, half sunk in the ground; on asphalt they are speed humps, near the beach waves of sand.   how: 'earth' | 'log' | 'hump' | 'sand', tall: height of every crest in meters
  { const T = [0]; for (let s = 0; s < n; s++) T.push(T[s] + 1 / Math.max(1, pace[s] || 6)); const time = s => T[clamp(Math.floor(s), 0, n)]; for (let k = 1, since = 0; k < sets.length - 1; k++) { const q = sets[k]; since++; if (q.n > 1 && since >= 2 && time(sets[k + 1].s) - time(sets[k - 1].to) < 22) { sets.splice(k, 1); k--; since = 0; } }
    sets.forEach((q, k) => { const m = Math.min(q.n, 2 + k % 2); q.s += (q.n - m) * q.gap / 2; q.n = m; q.to = q.s + m * q.gap; });
    const wild = s => what[Math.round(s)] !== 'asphalt' && what[Math.round(s)] !== 'sand' && !TUNNELS.some(([a, b]) => s > a - 16 && s < b + 16), top = q => Math.round(q.s + q.gap / 2), logs = sets.filter(q => q.low && wild(top(q))), room = []; for (let k = 1; k < sets.length; k++) { const a = sets[k - 1].to, b = sets[k].s; if (b - a > 74) room.push([b - a, (a + b) / 2]); } room.sort((a, b) => b[0] - a[0]);
    for (const [, m] of room) { if (logs.length >= 5) break; for (let j = 0; j < 30; j++) { const s = Math.round(m + (j % 2 ? 1 : -1) * Math.ceil(j / 2)) - 6, gap = 12; if (!wild(s + 6) || !calm(s, s + gap) || !Array.from({length: gap}, (_, i) => s + i).every(i => radius(i) > 26 && !/asphalt|sand|steps/.test(what[i])) || logs.some(q => Math.abs(q.s - s) < 300)) continue; const q = {s, n: 1, gap, to: s + gap, low: true}; sets.push(q); logs.push(q); break; } } sets.sort((a, b) => a.s - b.s);
    for (const q of logs) q.how = 'log'; for (const q of sets) { q.how = what[top(q)] === 'asphalt' ? top(q) > 5300 ? 'sand' : 'hump' : q.how ?? 'earth'; q.tall = Array.from({length: q.n}, (_, k) => q.low ? q.how === 'earth' ? .26 + .14 * rnd(q.s + k) : A : .38 + .24 * rnd(q.s * 1.7 + k * 5)); } }
  const setAt = new Int16Array(n).fill(-1); sets.forEach((q, k) => { for (let s = Math.floor(q.s); s <= q.to; s++) if (setAt[s] < 0 || s >= q.s) setAt[s] = k; });
  const roller = s => { const k = setAt[clamp(Math.floor(s), 0, n - 1)], q = k < 0 ? null : sets[k]; return q && s >= q.s && s < q.to ? q : null; }, bump = s => { const q = roller(s); if (!q) return 0; const u = (s - q.s) / q.gap; return q.tall[Math.min(q.n - 1, Math.floor(u))] / 2 * (1 - Math.cos(2 * Math.PI * u)); };
  // climbs: the steepest place of each roller. Rise there and you come down on the back side
  const climbs = sets.flatMap(q => Array.from({length: q.n}, (_, k) => ({at: q.s + q.gap * (k + .25), lift: 0, low: !!q.low, top: q.s + q.gap * (k + .5)})));
  const at = (B, s) => { const i = s < 0 ? 0 : s >= n - 1 ? n - 2 : Math.floor(s); return mix(B[i], B[i + 1], clamp(s - i, 0, 1)); };
  // height of the tread above the way's own height, d meters to the right of its middle
  const shape = (s, d) => { const h = at(way.half, s), e = Math.abs(d), b = at(way.bank, s), q = -d * Math.sign(b || 1), earth = 1 - at(way.hard, s);
    const tilt = b ? Math.abs(b) * (Math.max(-h - .4, Math.min(q, h)) + 1.5 * Math.max(0, Math.min(q - h, .9))) * ss(h + 3.6, h + 1, q) : 0;
    return bump(s) * ss(h + 5.2, h + .2, e) + earth * (.075 * Math.exp(-(((e - h - .26) / .22) ** 2)) - .07 * Math.max(0, 1 - (e / h) ** 2)) + tilt; };
  // how far the bike may leave the middle: the tread, until room.js has looked at the trees. Under the bridges no jump goes higher than there is room for: [from, to, meters of jump]
  const left = Float32Array.from(way.half), right = Float32Array.from(way.half), roof = [[1322, 1376, 1.6], [1684, 1700, .9], [4520, 4532, 1.2], ...TUNNELS.map(([a, b]) => [a - 2, b + 2, 1.4])];
  return {id: 'park', kind: 'bike', way, n, left, right, roof, legs: L.park.legs, legAt: way.legAt, what, half: way.half, bank: way.bank, banked, radius, most, pace, sets, roller, bump, climbs, lips: climbs, stairs, shape, profile: s => way.at(way.y, s), corners: L.park.corners, cross: L.park.crossings, stretches: L.park.stretches, end: n - 4, at};
}
