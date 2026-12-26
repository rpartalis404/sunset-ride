// HIPPIE HILL, THE MEADOW BELOW IT AND THE WAY TO THE STADIUM (ride 1960 to 2720): short worn grass, two old trunks that everybody sits on, benches that look over the meadow, lamps, bushes at the foot of the gate.
import {Craft, rnd} from '../park/craft.js';
import {both} from '../park/stuff.js';
import {facing} from '../shared/kit.js';
import {lamp, log} from '../park/small.js';
import {longBench, bin} from './planes.js';
import {inKezarThings} from './kezar.js';
const {PI, hypot, floor, abs} = Math;
/** the trunks: [middle, meters to the right, length, radius, seed]. rules/edges-east.js has the same: one can ride along them */
export const TRUNKS = [[2139, 3.3, 7.6, .27, 12], [2263, -3.35, 6.8, .26, 31]];
export function makeLawns(world, way, {halos}) {
  const {roads} = world, ground = way.ground, K = new Craft(), Q = new Craft(), seats = [], bushes = [], taken = [];
  for (const [s, d, L, r, seed] of TRUNKS) { const [x, z] = way.xz(s, d), [xa, za] = way.xz(s - L / 2, d), [xb, zb] = way.xz(s + L / 2, d); log(K, ground, x, z, Math.atan2(xb - xa, -(zb - za)), L, r, seed, {moss: .12, stubs: 1}); }
  // benches beside the way with the meadow at their back: they look at the setting sun
  for (const [s, d, L] of [[2196, -3.6, 3.6], [2277, -3.6, 3.6], [2352, -3.7, 3.6], [2516, -4.2, 4.2]]) { const [x, z] = way.xz(s, d), look = way.th(s) - Math.sign(d) * PI / 2, C = s < 2420 ? K : Q; if (roads.at(x, z) < .4) continue; const y = longBench(C, facing(x, ground(x, z), z, look), L, floor(s), ground) + ground(x, z); seats.push({x, y, z, L, look, s, d}); taken.push([x, z, 2]); }
  for (const s of [2193.4, 2512.9]) { const [x, z] = way.xz(s, s < 2400 ? -3.75 : -4.35); if (roads.at(x, z) > .4) bin(s < 2420 ? K : Q, facing(x, ground(x, z), z, way.th(s))); }
  for (const [s, d] of [[2182, -3.4], [2332, 3.4], [2368, 3.4], [2404, -3.4], [2434, 3.6], [2488, -3.9], [2536, 4.2], [2536, -4.2]]) { const [x, z] = way.xz(s, d); if (roads.at(x, z) > .4 && !inKezarThings(x, z)) { halos.push(lamp(s < 2420 ? K : Q, facing(x, ground(x, z), z, way.th(s)), 0, 3.5)); taken.push([x, z, .5]); } }
  // bushes at the gate and along the iron fence
  for (let i = 0; i < 90 && bushes.length < 26; i++) { const e = i % 2 ? 1 : -1, x = 3004 + 14 * rnd(i * 5 + 1), z = -876.2 + e * (9.4 + 17 * rnd(i * 7 + 2)), size = .55 + .35 * rnd(i * 11 + 3), r = 1.2 * size, [s, d] = way.near(x, z); if (roads.at(x, z) < r || inKezarThings(x, z) || abs(d) < way.half(s) + r + 1.2 || taken.some(q => hypot(q[0] - x, q[1] - z) < (r + q[2]) * .86)) continue; taken.push([x, z, r]); bushes.push([i % 3 ? 'rhodo1' : 'rhodo2', x, z, size]); }
  const near = o => o.filter(Boolean); return {hill: near(both(K, {name: 'Hippie Hill', max: 170, fine: 50, shadow: true})), gate: near(both(Q, {name: 'way to the stadium', max: 150, fine: 50, shadow: true})), seats, bushes};
}
