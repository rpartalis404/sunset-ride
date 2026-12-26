// THE MARBLE DOORWAY from a mansion that burned in 1906, alone at the water's edge (meter 1692). Eight Ionic columns, a carved beam, a coffered ceiling, steps that go down into the lake. The trail leads through it.
import {Craft, MARBLE, MOSSY, STONE, CLOTH, rnd, lerp, clamp01, ss, shade, blend} from './craft.js';
import {both, mirror} from './stuff.js';
export const DOOR = 1692, OPEN = 1.72;
const W0 = [.76, .735, .69], WARM = [.70, .66, .585], DEEP = [.42, .395, .36];
/** a carved band around a rectangle: prof = [[how far out, height], ...] from below */
const band = (K, F, U, W, prof, c, m = MARBLE, tint = null) => { for (let k = 0; k + 1 < prof.length; k++) { const [a, y0] = prof[k], [b, y1] = prof[k + 1], P = F.P, q = (u0, w0, u1, w1, o) => K.quad(P(u0 * (U + a), y0, w0 * (W + a)), P(u1 * (U + a), y0, w1 * (W + a)), P(u1 * (U + b), y1, w1 * (W + b)), P(u0 * (U + b), y1, w0 * (W + b)), tint ? tint(k) : c, m); q(-1, 1, 1, 1); q(1, 1, 1, -1); q(1, -1, -1, -1); q(-1, -1, -1, 1); } };
/** one Ionic column, y0 to y1, its volutes to the front and the back */
function column(K, F, u, w, y0, y1, seed) {
  const G = {...F, P: (a, y, b) => F.P(u + a, y0 + y, w + b)}, H = y1 - y0, c = shade(blend(W0, WARM, rnd(seed)), .95 + .08 * rnd(seed + 9)), r0 = .188, r1 = .160, top = H - .235;
  K.box(G, -.262, .262, 0, .085, -.262, .262, c, MARBLE); K.lathe(G, [[.255, .085], [.262, .11], [.255, .137], [.222, .145], [.206, .165], [.210, .186], [.226, .192], [.232, .209], [.224, .226], [.196, .234], [.192, .262]], 20, c, MARBLE);
  const n = 9; K.net(20, n, (i, j) => { const f = j / n, r = lerp(r0, r1, f ** 1.7) + .004 * Math.sin(Math.PI * f), a = i / 20 * Math.PI * 2; return G.P(Math.cos(a) * r, lerp(.262, top, f), -Math.sin(a) * r); }, c, MARBLE, {closed: true});
  K.lathe(G, [[.160, top], [.178, top + .012], [.178, top + .030], [.160, top + .038], [.160, top + .075], [.205, top + .11], [.222, top + .145]], 20, c, MARBLE);
  // the scrolls: a roll on either side, narrow in its middle, a spiral on each end
  const y = top + .118, R = .108; for (const s of [-1, 1]) { const L = [-.205, -.12, 0, .12, .205].map(z => G.P(s * .212, y, z)); K.tube(L, [R, R * .82, R * .68, R * .82, R], 16, shade(c, .93), MARBLE);
    for (const f of [-1, 1]) { const P = [], Q = [], N = 30; for (let k = 0; k <= N; k++) { const t = k / N, a = Math.PI / 2 + s * f * 0 - s * t * Math.PI * 4.6, r = R * .93 * (1 - t) ** .85 + .012; P.push(G.P(s * .212 + Math.cos(a) * r, y + Math.sin(a) * r, f * .207)); Q.push(.0165 * (1 - t * .55)); } K.tube(P, Q, 5, c, MARBLE); K.stone(G.P(s * .212, y, f * .209), [.021, .021, .012], 0, 5, c, MARBLE, {detail: 0, cuts: 0, dark: .9}); } }
  K.box(G, -.215, .215, top + .145, top + .200, -.200, .200, c, MARBLE); K.box(G, -.255, .255, top + .195, H, -.235, .235, c, MARBLE);
}
/** the ground between the podiums stays, though the lake reaches round them */
export const keepDoor = way => { const F = way.gate(DOOR, 0, 0), {o, r, n} = F; return (x, z) => { const X = x - o[0], Z = z - o[2]; return Math.abs(X * r[0] + Z * r[2]) < 2 && Math.abs(X * n[0] + Z * n[2]) < 1.75; }; };
export function makeDoor(way, lakes) {
  const Y = lakes.lloyd.y, y0 = way.line(DOOR), F = way.gate(DOOR, 0, y0), P = F.P, K = new Craft(), D = K.d, U = 3.38, W = 1.14, H = 3.62;
  for (const s of [-1, 1]) { const a = s < 0 ? -3.72 : OPEN - .02, b = s < 0 ? -OPEN + .02 : 3.72;
    // two steps of worn marble carry each pair of columns, a rough footing under them goes down into the water
    K.box(F, a + .05, b - .05, -1.7, .0, -1.50, 1.50, [.40, .375, .335], s < 0 ? .6 : MOSSY); K.box(F, a, b, 0, .17, -1.56, 1.56, W0, MARBLE); K.box(F, s < 0 ? a + .16 : a + .10, s < 0 ? b - .10 : b - .16, .17, .34, -1.40, 1.40, blend(W0, WARM, .5), MARBLE);
    for (const u of [2.14, 3.08]) for (const w of [-.88, .88]) column(K, F, s * u, w, .34, H, Math.round(u * 10 + w * 3 + s * 40) + 60);
    // broken pieces of the house, half sunk in the grass
    for (let k = 0; k < 5; k++) { const u = s * (4.2 + 1.9 * rnd(k * 7 + s)), w = (rnd(k * 7 + s + 1) - .5) * 5, q = P(u, 0, w), g = way.ground(q[0], q[2]); if (lakes.wet(q[0], q[2]) > .8) continue; K.stone([q[0], g + .05, q[2]], [.20 + .22 * rnd(k), .14 + .08 * rnd(k + 3), .18 + .12 * rnd(k + 5)], rnd(k + s) * 3, 700 + k + s, shade(WARM, .85), MARBLE, {cuts: 12, deep: .5}); } }
  // steps down into the lake
  for (let k = 0; k < 3; k++) K.box(F, -3.72 - .40 * (k + 1), -3.70 - .40 * k, -1.7, [.035, -.075, -.2][k], -1.40 - .05 * k, 1.40 + .05 * k, blend(W0, WARM, .3 + .2 * k), MARBLE);
  // the beam: three bands, a plain frieze, teeth, the cornice, a low wall set back on top
  band(K, F, U, W, [[-.10, H], [.0, H], [.0, H + .11], [.022, H + .112], [.022, H + .235], [.044, H + .237], [.044, H + .36], [.085, H + .40], [.085, H + .43], [.02, H + .432], [.02, H + .74], [.06, H + .78], [.06, H + .795], [.06, H + .885], [.17, H + .89], [.33, H + .90], [.335, H + .99], [.36, H + 1.01], [.43, H + 1.075], [.44, H + 1.10], [.10, H + 1.13], [-.06, H + 1.135], [-.06, H + 1.33], [-.04, H + 1.335], [-.04, H + 1.375], [-.10, H + 1.39]], W0);
  K.box(F, -U + .05, U - .05, H + 1.36, H + 1.385, -W + .05, W - .05, WARM, MARBLE);
  const tooth = (u, w, a, b) => { if (rnd(Math.round(u * 50 + w * 90) + 900) < .05) return; D.box(F, u - a, u + a, H + .797, H + .884, w - b, w + b, W0, MARBLE); }; for (let k = 0; k <= 50; k++) { const u = lerp(-U - .09, U + .09, k / 50); for (const s of [-1, 1]) tooth(u, s * (W + .10), .042, .045); } for (let k = 1; k < 17; k++) { const w = lerp(-W - .09, W + .09, k / 17); for (const s of [-1, 1]) tooth(s * (U + .10), w, .045, .042); }
  // a wreath over the middle of the frieze on both sides, worn soft
  for (const s of [-1, 1]) for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, c = Math.cos(a), v = Math.sin(a); D.stone(P(c * .125, H + .585 + v * .125, s * (W + .035)), [.030, .022, .020], -a, k, shade(W0, .92), MARBLE, {detail: 0, cuts: 0, dark: .75}); }
  // the ceiling over the way: three deep coffers with a rose in each, and flat stone over the columns
  const yc = H + .02, cof = [-1.12, 0, 1.12]; const q = (u0, u1, w0, w1, y, c) => K.quad(P(u0, y, w0), P(u1, y, w0), P(u1, y, w1), P(u0, y, w1), c, MARBLE); const h = .43, d = .72; let e = -U + .05; for (const u of cof) { q(e, u - h, -W, W, yc, WARM); q(u - h, u + h, -W, -d, yc, WARM); q(u - h, u + h, d, W, yc, WARM); q(u - h, u + h, -d, d, yc + .20, DEEP); e = u + h;
    for (const [a, b, c, f] of [[u - h, -d, u - h, d], [u + h, d, u + h, -d], [u - h, d, u + h, d], [u + h, -d, u - h, -d]]) K.quad(P(c, yc, f), P(a, yc, b), P(a, yc + .20, b), P(c, yc + .20, f), shade(WARM, .8), MARBLE); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; D.stone(P(u + Math.cos(a) * .10, yc + .185, Math.sin(a) * .10), [.06, .02, .035], -a, k, W0, MARBLE, {detail: 0, cuts: 0, dark: .9}); } } q(e, U - .05, -W, W, yc, WARM);
  // the threshold: worn slabs level with the earth, so that a wheel rolls over them without a sound
  const n = 16; for (let r = 0; r < 4; r++) { const w0 = -1.42 + r * .72, w1 = w0 + .70; for (let c = 0; c < 3; c++) { const u0 = -1.69 + c * 1.135 + .01, u1 = u0 + 1.11; K.net(4, 2, (i, j) => { const p = P(lerp(u0, u1, i / 4), 0, lerp(w1, w0, j / 2)); p[1] = Math.max(way.ground(p[0], p[2]) + .016, Y + .03); return p; }, shade(blend(W0, DEEP, .25 + .35 * rnd(r * 3 + c + 30)), .92), MARBLE); } }
  // a vine has climbed the pair away from the water
  for (let v = 0; v < 9; v++) { const u0 = 3.08 + (rnd(v * 5) - .5) * .5, s = v % 2 ? 1 : -1, high = 1.6 + 2.9 * rnd(v * 5 + 1); for (let k = 0; k < 44; k++) { const f = k / 43, a = v * 2.4 + f * 5 + (rnd(v * 99 + k + 3) - .5) * .9, u = u0 + Math.cos(a) * .22 + (f * high > H - .3 ? .1 : 0), y = .3 + f * high, w = s * .88 + Math.sin(a) * .23 + (y > H ? s * .34 : 0), r = .050 + .055 * rnd(v * 99 + k), t = rnd(v * 99 + k + 5) * 6.28, c = blend([.045, .085, .024], [.12, .17, .045], rnd(v * 99 + k + 8)), p = (x, z, o) => P(u + Math.cos(t) * x * r + Math.sin(t) * o * r, y + z * r, w + Math.sin(t) * x * r - Math.cos(t) * o * r); D.quad(p(0, -1.2, .8), p(.95, -.1, .3), p(0, .8, 0), p(-.95, -.1, .3), c, CLOTH); } }
  const made = both(K, {name: 'marble doorway', max: 420, shadow: true, fine: 60}); return {meshes: made, mirror: mirror(made[0], Y, 200), F, y: y0};
}
