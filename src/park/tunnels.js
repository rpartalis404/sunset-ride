// WHERE THE WOODS CLOSE OVER THE TRAIL: shrubs from both sides that meet over the path, as they do in the real park, and always end where something worth seeing stands in the light. Pure numbers (thicket.js draws them, tools ask them, too).
//   TUNNELS: [first meter, last meter, how closed 0..1, what the rider sees when he comes out of it on the way up]
//   plan(way, roads, wet) -> [{kind: 0 arch | 1 wall, s, d, x, z, y, size, c, n: how it is turned, tint, seed}]       inTunnel(s, more) -> true between the shrubs
import {rnd} from '../shared/frame.js';
export const TUNNELS = [
  [5076, 5140, 1.0, 'the playing fields'], [4330, 4408, 1.0, '47th Avenue'], [4176, 4262, .8, 'light between two woods'], [4046, 4140, 1.0, 'the Chain of Lakes'], [3744, 3806, .9, 'a bend in the sun'], [3622, 3706, 1.0, 'the bison'],
  [3100, 3192, 1.0, 'Spreckels Lake'], [2798, 2888, 1.0, 'a clearing'], [2574, 2690, .9, '30th Avenue'], [2366, 2462, 1.0, 'the disc golf'], [2206, 2272, .9, 'Marx Meadow and the cross'], [1788, 1876, 1.0, 'Lloyd Lake'], [1476, 1574, .8, 'the highway bridge'], [1266, 1308, 1.0, 'the waterfall'], [118, 206, .9, 'the last bend below the summit']];
export const inTunnel = (s, more = 0) => TUNNELS.some(([a, b]) => s > a - more && s < b + more);
/** 0 outside, 1 in the middle: how deep one is in a tunnel, softly over eight meters at its mouths */
export const deep = s => { for (const [a, b, k] of TUNNELS) if (s > a - 4 && s < b + 4) return k * Math.min(1, Math.max(0, Math.min(s - a + 4, b + 4 - s) / 8)); return 0; };
export const FOOT = 2.42, REACH = 3.95;   // the foot stands this far outside the tread; an arch of size 1 reaches this far over it
export function plan(way, roads, wet = () => -9) {
  const all = []; for (const [a, b, closed] of TUNNELS) for (const side of [-1, 1]) { let k = 0; for (let s = a + (side > 0 ? 1.1 : 0); s < b; k++) { const id = Math.round(a) * 7 + k * 31 + (side > 0 ? 9001 : 0), r = i => rnd(id * 13 + i), half = way.half(s), end = Math.min(s - a, b - s), arch = r(1) < closed, out = half + FOOT + (arch ? .30 * r(2) : .15 + .9 * r(2)), d = side * out, [x, z] = way.xz(s, d), y = way.ground(x, z), rise = way.line(s) - y; s += arch ? 2.2 + .8 * r(3) : 1.8 + .7 * r(3);
    if (roads.at(x, z) < .9 || wet(x, z) > -.7 || Math.abs(way.near(x, z)[1]) < half + FOOT - .5 || rise > 1.7) continue;
    // toward the path, a little to one side; near the mouth the shrubs are lower, so that the light comes in
    const [mx, mz] = way.xz(s, 0), l = Math.hypot(mx - x, mz - z) || 1, turn = (r(4) - .5) * .5, ix = (mx - x) / l, iz = (mz - z) / l, c = Math.cos(turn), n = Math.sin(turn), low = .80 + .20 * Math.min(1, end / 7), size = arch ? (out / REACH) * (.98 + .13 * r(5)) * low + Math.max(0, rise) * .12 : (.86 + .34 * r(5)) * low;
    all.push({kind: arch ? 0 : 1, s, d, x, z, y: y - .10, size, c: ix * c - iz * n, n: -(iz * c + ix * n), tint: r(6), seed: .05 + .9 * r(7)}); } }
  return all;
}
