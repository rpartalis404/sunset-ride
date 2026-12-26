// BACK YARDS THAT TOUCH THE STREET. Behind every corner house lies its yard, and the Sunset closes it with a stucco wall or a board fence, a gate in it and something green looking over.
//   yards(land, lots, kitAt)      closes the gaps along Kirkham and returns the trees behind them [[a, d, kind]]
//   closeGap(K, land, a0, a1, d, s, seed, back0, back1)     one piece: from a0 to a1 at d, s = side of the road (1 north), back = how far the wall turns back at each end
import {lerp, shade, blend, rnd, W, hex} from '../shared/frame.js';
import {frame, bx} from '../shared/kit.js';
import {A43, SUNSET, RS} from '../world/land.js';
import {colorAt, GREEN, BLOOM, DOOR, shrub} from './fronts.js';
import {openGarden} from './kirkham.js';
const WALK = 12.2, WOODS = [0x8a6a4e, 0x9a8a78, 0x74563f, 0xa58f76].map(hex);
const inside = (P, a, d) => { let odd = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [x, y] = P[i], [u, v] = P[j]; if ((y > d) !== (v > d) && a < (u - x) * (d - y) / (v - y) + x) odd = !odd; } return odd; };
export function closeGap(K, land, a0, a1, d, s, seed, back0 = 0, back1 = 0) {
  const r = k => rnd(seed * 37 + k), len = a1 - a0, fence = r(1) < .55, high = fence ? 1.85 + .3 * r(2) : 1.7 + .5 * r(2), c = fence ? WOODS[r(3) * 4 | 0] : shade(colorAt(a0, d, seed), .97), n = Math.max(1, Math.round(len / 2.3)), gate = len > 3.4 ? Math.floor(r(4) * n) : -1, top = blend(c, [.62, .59, .55], .4), D = K.d, g = land.ground;
  const piece = (A, B, y, door, turn) => {      // A, B = [a, d], one straight piece with its top level
    const p = W(A[0], A[1], y), q = W(B[0], B[1], y), l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (l < .05) return; const R = [(q[0] - p[0]) / l, 0, (q[2] - p[2]) / l], F = frame(p, R, [-R[2], 0, R[0]]), P = F.P;
    if (fence) { bx(K, F, 0, l, -.7, high, -.05, 0, shade(c, .74), 2); for (let u = 0, k = 0; u < l - .02; u += turn ? .33 : .165, k++) { const v = Math.min(u + (turn ? .31 : .155), l), z = k & 1 ? .012 : .032, t = shade(c, .86 + .28 * rnd(seed + k * 3 + (A[0] * 9 | 0))); if (door && u > l / 2 - .5 && u < l / 2 + .48) continue; D.quad(P(u, -.06, z), P(v, -.06, z), P(v, high - .02, z), P(u, high - .02, z), shade(t, .78), 2, t); } bx(D, F, 0, l, high, high + .05, -.09, .07, shade(c, 1.08), 2); bx(K, F, -.02, .10, -.4, high + .10, -.05, .075, shade(c, .8), 2); bx(D, F, 0, l, .22, .32, .03, .055, shade(c, .8), 2); }   // boards, a cap, a post at each joint and a plinth board
    else { bx(K, F, 0, l, -.7, high, -.2, 0, c); K.quad(P(0, -.7, .012), P(l, -.7, .012), P(l, .42, .012), P(0, .42, .012), shade(c, .72), 0, shade(c, .86)); bx(K, F, -.03, l + .03, high, high + .09, -.25, .06, top, 2); }
    if (door) { const u = l / 2, m = fence ? shade(c, .9) : DOOR[r(5) * 6 | 0], z = fence ? .02 : .03; bx(D, F, u - .58, u - .48, 0, high + .16, -.02, .09, fence ? shade(c, .7) : top, 2); bx(D, F, u + .48, u + .58, 0, high + .16, -.02, .09, fence ? shade(c, .7) : top, 2); K.quad(P(u - .48, .04, z), P(u + .48, .04, z), P(u + .48, high - .03, z), P(u - .48, high - .03, z), shade(m, .7), 2, m); for (let k = 0; k < 4; k++) D.quad(P(u - .44 + k * .235, .12, z + .012), P(u - .26 + k * .235, .12, z + .012), P(u - .26 + k * .235, high - .12, z + .012), P(u - .44 + k * .235, high - .12, z + .012), shade(m, .82), 2, shade(m, 1.1)); bx(D, F, u + .33, u + .40, .95, 1.07, z, z + .06, hex(0x3a3836), 2); }
  };
  const left = s > 0 ? a1 : a0, right = s > 0 ? a0 : a1;      // seen from the road
  for (let k = 0; k < n; k++) { const x = lerp(left, right, k / n), y = lerp(left, right, (k + 1) / n), h = Math.max(g(x, d), g(y, d)); piece([x, d], [y, d], h, k === gate); }
  const bl = s > 0 ? back1 : back0, br = s > 0 ? back0 : back1; if (bl > .4) piece([left, d + s * bl], [left, d], g(left, d), false, true); if (br > .4) piece([right, d], [right, d + s * br], g(right, d), false, true);
  if (r(6) < .5) { const u = lerp(a0 + .8, a1 - .8, r(7)), col = GREEN[r(8) * 5 | 0], bl2 = r(9) < .55 ? BLOOM[r(10) * 5 | 0] : shade(col, 1.6), wide = Math.min(3.8, len - 1.0); for (let k = 0; k < 9; k++) { const e = (k + .5) / 9 - .5, x = u + e * wide + (r(20 + k) - .5) * .3, z = .34 + .26 * r(30 + k), top1 = (1 - (2 * e) ** 2) * .30; if (x < a0 + .3 || x > a1 - .3) continue; shrub(D, W(x, d + s * (.30 + .12 * r(40 + k)), g(x, d) + high + top1 - .14), z * 1.3, z * .85, z, shade(col, .82 + .3 * r(70 + k)), bl2, seed + k); } for (let k = 0; k < 4; k++) { const x = u + (r(60 + k) - .5) * wide * .72, z = .15 + .10 * r(80 + k); if (x < a0 + .3 || x > a1 - .3) continue; shrub(D, W(x, d - s * .05, g(x, d) + high - .12 - .16 * r(90 + k)), z * 1.4, z * 1.5, z * .8, shade(col, 1.05), bl2, seed + 40 + k); } }
  return high;
}
export function yards(land, lots, kitAt) {
  const trees = [], near = lots.filter(b => b.h >= 2.2 && Math.abs(b.cd) < 62);
  for (const s of [1, -1]) {
    let from = null; const shut = to => {
      const a0 = from, a1 = to; from = null; const len = a1 - a0; if (len < 1.2 || len > 27 || openGarden(a0, a1, s) || s < 0 && a0 > -1366 && a1 < -1330) return;   // the open corner of 19th Avenue: charging posts for cars (furniture.js)
     
      const edge = (a, w) => { let m = 99; for (const b of near) if (b.a0 < a + w + .8 && b.a1 > a + w - .8 && b.cd * s > 0) for (const p of b.P) if (Math.abs(p[0] - a) < 9 && (p[0] - a) * w >= -.8) m = Math.min(m, p[1] * s); return m; }, e0 = edge(a0, -1), e1 = edge(a1, 1), free0 = e0 > 40, free1 = e1 > 40, d = Math.max(WALK + .05, Math.min(e0, e1, 15.6)); if (free0 && free1) return;
      const seed = Math.round(a0 * 3 + 9000 + s * 7), K = kitAt((a0 + a1) / 2, s * 14); closeGap(K, land, a0, a1, d * s, s, seed, free0 ? 9 : Math.min(5, e0 - d), free1 ? 9 : Math.min(5, e1 - d));
      const r = k => rnd(seed * 11 + k); if (len > 5.5 && r(1) < .8) trees.push([lerp(a0 + 2, a1 - 2, r(2)), s * (d + 3 + 3 * r(3)), r(4) < .22 ? 2 : r(4) < .4 ? 1 : 0]); if (len > 11 && r(5) < .7) trees.push([lerp(a0 + 2, a1 - 2, 1 - r(2)), s * (d + 5 + 3 * r(6)), 0]);
    };
    for (let a = Math.ceil(land.a0) + 30; a < 1506; a += .5) {
      const v = land.aveAt(a), out = Math.min(Math.abs(a - v) - (Math.abs(v + 1328.4) < 2 ? 10.4 : 6.1), Math.abs(a - SUNSET) - RS), street = out < 4.7, hit = street || near.some(b => b.cd * s > 0 && b.a0 < a && b.a1 > a && [1.2, 3.2, 5.2, 7.5].some(o => inside(b.P, a, s * (WALK + o)))) || Math.abs(a - A43) < 11;
      if (hit) { if (from !== null) shut(a); } else if (from === null) from = a;
    }
    if (from !== null) shut(1506);
  }
  return trees;
}
