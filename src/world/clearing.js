// THE CLEARING UNDER SUTRO TOWER, drawn: the path of fine gravel between the tower's legs, the fallen blue gum on the western rim, the concrete feet of the tower. Where things lie: src/rules/yard.js.
//   makeClearing(yard, TOWER)      the hill's own floor makes room for the path by itself (yard.press in src/world/hill.js)
import * as THREE from 'three/webgpu';
import {ribbon} from './floor.js';
import {groundM, meshOf} from '../trail/ground.js';
import {driftwood} from '../shore/things.js';
import {Kit, frame, bx, post} from '../shared/kit.js';
import {kitMesh} from '../shared/paint.js';
import {rnd, ss, lerp, hex} from '../shared/base.js';
const {sin, cos, PI, min, max, abs} = Math;
const across = h => [0, .24 * h, .5 * h, .77 * h, .93 * h, h, h + .13, h + .3, h + .55, h + .95, h + 1.6, h + 2.5];
export function makeClearing(yard, TOWER) {
  const {land, gum: G} = yard, out = [], f = [sin(G.th), -cos(G.th)], r = [cos(G.th), sin(G.th)], on = (a, b, up = 0) => { const x = G.x + f[0] * a + r[0] * b, z = G.z + f[1] * a + r[1] * b; return [x, yard.ground(x, z) + up, z]; };   // a: in front of the trunk, b: along it to the right
  // the path begins where the asphalt has run out, and dives under it
  for (const o of ribbon(land, {from: 3, to: yard.n - 1.5, along: .5, across, piece: 24, kind: s => [0, ss(3, 6, s), 0, 0], drop: s => .30 * ss(6.5, 3.5, s)})) { const m = meshOf(o, groundM, 'path under the tower'); m.userData.max = 260; out.push(m); }
  /* the tree: seven meters of a blue gum that the wind laid down long ago. Its roots are to the south, where the hill is higher; gray and smooth as driftwood now */
  const D = driftwood(), line = t => { const b = lerp(G.long[0], -G.long[1], t), y = lerp(yard.ground(G.x, G.z), on(0, b)[1], .5 * ss(1.2, 5, abs(b))), p = on(.10 * sin(t * 3.1 + .5) - .05, b); return [p[0], y + G.seat, p[2]]; }, P = Array.from({length: 17}, (_, i) => { const t = i / 16, q = .365 + .035 * sin(t * 4 + 1.2) + .13 * ss(.80, 1, t) - .035 * ss(.10, 0, t), o = line(t); return [o[0], o[1] - q + .02 + .10 * ss(.55, 1, t), o[2], q]; });
  D.trunk(P, {sides: 14, seed: 5, rough: .045});
  { const root = P.at(-1), dir = (al, side, up) => [-r[0] * al + f[0] * side, up, -r[1] * al + f[1] * side], grow = (o, t, l, r0, s, m = 5) => { const Q = [], bend = (rnd(s * 3) - .5) * 1.4; for (let j = 0; j < m; j++) { const u = j / (m - 1), a = t + bend * u, v = dir(.12 * u + .35 * u * u * l, cos(a) * u * l, sin(a) * u * l * .95 + .04 * sin(u * 6 + s)); Q.push([o[0] + v[0], o[1] + v[1], o[2] + v[2], r0 * (1 - .66 * u)]); } D.trunk(Q, {sides: 6, seed: s, rough: .2}); return Q; };
    for (let k = 0; k < 19; k++) { const t = k * 2.39996 + 1.1, low = sin(t) < -.25, s0 = dir(-.06, cos(t) * .30, sin(t) * .30), q = grow([root[0] + s0[0], root[1] + s0[1], root[2] + s0[2]], t, (.42 + .80 * rnd(k + 540) ** 1.4) * (low ? .5 : 1), .05 + .075 * rnd(k + 570), 560 + k); if (rnd(k + 630) < .65) grow(q[2].slice(0, 3), t + (rnd(k + 9) < .5 ? .9 : -.8), .30 + .25 * rnd(k), .03, 590 + k, 4); }
    // two stubs of limbs, one of them reaches up beside the seat like the arm of a chair; a limb that broke off lies in front
    const stub = (t, a, b, h, r0, s) => { const o = P[Math.round(t * 16)], Q = []; for (let j = 0; j <= 4; j++) { const u = j / 4; Q.push([o[0] + (f[0] * a + r[0] * b) * u, o[1] + .14 + h * u ** .85, o[2] + (f[1] * a + r[1] * b) * u, r0 * (1 - .42 * u)]); } D.trunk(Q, {sides: 8, seed: s, rough: .1}); }; stub(.50, -.30, -.42, .78, .115, 610); stub(.74, .22, -.30, .46, .09, 611); stub(.06, -.20, .10, .22, .10, 612);
    for (const [a, b, l, q, th, s] of [[3.4, -3.6, 2.6, .085, .5, 620], [2.7, 3.0, 1.1, .045, -.8, 621], [-1.6, -4.4, 1.6, .06, 1.3, 622], [4.6, .6, .8, .03, 2.0, 623], [-2.3, 1.9, .9, .035, .2, 624]]) { const Q = []; for (let j = 0; j <= 4; j++) { const u = j / 4 - .5, p = on(a + sin(th) * u * l, b + cos(th) * u * l + .10 * sin(u * 5)); Q.push([p[0], p[1] + q * .5, p[2], q * (1.15 - .7 * abs(u))]); } D.trunk(Q, {sides: 7, seed: s, rough: .12}); } }
  const wood = D.done('the fallen gum'); wood.userData.max = 420; out.push(wood);
  /* the tower stands on three blocks of concrete, gray and rounded by the rain, a small round foot under every bar */
  { const K = new Kit(), c = hex(0x8f8a82), light = hex(0xa39e95), r0 = 45.7 / Math.sqrt(3); for (const a of [PI, PI - 2.0944, PI + 2.0944]) { const x = TOWER.x + cos(a) * r0, z = TOWER.z + sin(a) * r0, u = [cos(a), 0, sin(a)], v = [u[2], 0, -u[0]]; let y = -1e9, low = 1e9; for (const i of [-2, 2]) for (const j of [-2, 2]) { const h = land.raw(x + u[0] * i + v[0] * j, z + u[2] * i + v[2] * j); y = max(y, h); low = min(low, h); } const F = frame([x, y + .24, z], v, u), w = 2.05, e = .10;
      bx(K, F, -w, w, low - y - .8, 0, -w, w, c); K.quad(F.P(w, low - y - .8, -w), F.P(-w, low - y - .8, -w), F.P(-w, 0, -w), F.P(w, 0, -w), c); bx(K, F, -w + e, w - e, 0, e, -w + e, w - e, light); for (const i of [-1.05, 1.05]) for (const j of [-1.05, 1.05]) post(K, {P: (p, q, s) => F.P(p + i, q, s + j)}, .44, .36, e, e + .34, light, 0, 12), K.quad(F.P(i - .24, e + .34, j + .24), F.P(i + .24, e + .34, j + .24), F.P(i + .24, e + .34, j - .24), F.P(i - .24, e + .34, j - .24), light); }
    const m = kitMesh(K.pack(), {name: 'feet of the tower', max: 700}); if (m) out.push(m); }
  return {meshes: out, on, wood};
}
void THREE;
