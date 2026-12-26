// BY THE SOUTHERN WINDMILL the path climbs the old dune (meters 5,176 to 5,196). For feet there is a flight of sleepers on the side of the sea, held by pegs, each tread worn hollow, with a rail to hold on to; the wheels have the bare earth beside it, and that is where the trail goes.
import {CONCRETE, WOOD, STONE, rnd, lerp, shade} from './craft.js';
import {poleRail} from './small.js';
export const STEPS = {foot: 5196.2, top: 5175.4, near: 1.62, out: 3.0};
const EARTH = [.33, .245, .155], OLD = [.175, .125, .085], {abs, max, min, sin, PI} = Math;
export function rampSteps(K, way) {
  const D = K.d, {near: a, out: b} = STEPS, mid = (a + b) / 2, G = (s, d) => { const [x, z] = way.xz(s, d); return way.ground(x, z); }, P = (s, d, y) => { const [x, z] = way.xz(s, d); return [x, y, z]; };
  // a new sleeper lies wherever the slope has risen by one step
  const edge = [STEPS.foot]; let y = G(STEPS.foot, mid); for (let s = STEPS.foot; s > STEPS.top; s -= .04) if (G(s, mid) - y >= .175 || edge.at(-1) - s > 2.2) { edge.push(s); y = G(s, mid); }
  for (let k = 0; k + 1 < edge.length; k++) {
    const q = k * 17 + 5, r = i => rnd(q + i) - .5, s0 = edge[k], s1 = edge[k + 1], top = max(G(s1, a), G(s1, mid), G(s1, b)) + .012 + .012 * r(0), low = min(G(s0, a), G(s0, b)) - .14, c = shade(OLD, .74 + .5 * rnd(q + 3)), wide = .175 + .03 * r(4);
    K.beam(P(s0 - .06 + .05 * r(1), a - .05 + .10 * r(5), (low + top) / 2 + .010 * r(6)), P(s0 - .06 + .05 * r(2), b + .06 + .10 * r(7), (low + top) / 2 + .012 * r(8)), wide, top - low, c, WOOD);
    K.net(4, 3, (i, j) => { const t = i / 4, f = j / 3; return P(lerp(s0 - .14, s1 - .02, f), lerp(b, a, t), top - .010 - .030 * sin(t * PI) ** 2 * (1 - f * .6) - .008 * rnd(q + i * 5 + j)); }, (i, j) => shade(EARTH, .80 + .30 * rnd(q + i * 7 + j * 3) - (j === 3 ? .20 : 0) - (i === 0 || i === 4 ? .12 : 0)), CONCRETE);
    for (const [d, e] of [[a, -1], [b, 1]]) { const s2 = [s0, s1], l = s2.map(s => G(s, d) - .12), A = P(s0, d, l[0]), B = P(s1, d, l[1]), C = P(s1, d, top - .014), E = P(s0, d, top - .014); if (e < 0) K.quad(A, B, C, E, shade(OLD, .82), WOOD, shade(OLD, 1.15)); else K.quad(B, A, E, C, shade(OLD, .82), WOOD, shade(OLD, 1.15)); }
    for (const d of [a + .16 + .1 * rnd(q + 9), b - .18 - .1 * rnd(q + 10)]) D.tube([P(s0 + .055, d, low), P(s0 + .050, d, top + .035 + .02 * r(11))], [.034, .028], 6, shade(OLD, 1.2), WOOD);
    if (rnd(q + 12) < .5) D.stone(P(lerp(s0, s1, .3 + .5 * rnd(q + 13)), lerp(a, b, rnd(q + 14)), top - .012), [.030, .018, .026], q, q, shade(EARTH, 1.4), STONE, {detail: 0, cuts: 3});
  }
  poleRail(K, way, STEPS.top + .8, STEPS.foot + .4, () => b + .30, .88); return edge.length - 1;
}
