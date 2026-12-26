// WHERE ONE WAITS FOR THE BUS: a shelter with a red roof like a wave on Fulton Street, and the plain stop at Blue Heron Lake: a pole with a yellow band, a red line on the road's edge, a bench, the water behind it.
//   STOP, in meters of the line and meters beside its middle (minus = the right hand of whoever rides up): the bus stands with its nose at 944 and its tail at 956.2, between the middle of the road and its edge at -3.2; line = the red edge; pole, bench, lamp; view = where the camera of the boarding scene looks through (from 939.6, -4.5 to the front door): nothing higher than half a meter grows or stands there; from, to = the piece of road where nothing of the park stands or drives
import {CONCRETE, PAINT, METAL, WOOD, LAMP, rnd, lerp, ss, shade, frame} from './craft.js';
import {stand} from './crossings.js';
const {sin, cos, PI} = Math, STEEL = [.42, .43, .43], RED = [.60, .055, .035], KERB = [.46, .055, .040], EARTH = [.315, .245, .165], SLEEPER = [.165, .118, .080], BAND = [.86, .56, .035];
export const STOP = {nose: 944, tail: 956.2, edge: -3.2, line: [942, 957], back: -5.0, pole: [943, -4.85], view: [937.5, 946.5], bench: [948, -4.6], lamp: [951.6, -5.6], from: 990, to: 930, name: 'Blue Heron Lake'};
/** the shelter. F: u along the curb, w toward the street; warm light comes from its roof */
export function shelter(K, F, glow, seed = 1) {
  const D = K.d, L = 1.95, wave = (u, w) => 2.50 + .17 * sin(u * 1.75 + .9) + .13 * (w + .1);
  for (const u of [-1.62, 0, 1.62]) { K.tube([F.P(u, -.3, -.52), F.P(u, 1.5, -.52), F.P(u, 2.28, -.44), F.P(u, wave(u, -.1) - .07, -.12), F.P(u, wave(u, .62) - .05, .62)], [.052, .050, .046, .040, .028], 8, STEEL, METAL); K.lathe({P: (a, y, b) => F.P(u + a, y, -.52 + b)}, [[.10, -.2], [.10, .02], [.055, .03]], 8, shade(STEEL, .8), METAL); }
  // the roof: red from above, glowing from below
  K.net(22, 3, (i, j) => { const u = lerp(-L, L, i / 22), w = lerp(-.78, .92, j / 3); return F.P(u, wave(u, w), w); }, (i, j) => shade(RED, .85 + .25 * rnd(i * 5 + j)), PAINT, {flip: true}); K.net(22, 3, (i, j) => { const u = lerp(-L, L, i / 22), w = lerp(-.78, .92, j / 3); return F.P(u, wave(u, w) - .035, w); }, (i, j) => [.95, .17 + .07 * sin(i * .57), .07], LAMP);
  for (const w of [-.78, .92]) K.tube(Array.from({length: 12}, (_, i) => { const u = lerp(-L, L, i / 11); return F.P(u, wave(u, w) - .018, w); }), .026, 5, STEEL, METAL); for (const u of [-L, L]) K.tube([F.P(u, wave(u, -.78) - .018, -.78), F.P(u, wave(u, .92) - .018, .92)], .026, 5, STEEL, METAL);
  // frames of the glass behind, a low rail, four seats
  for (const [a, b] of [[-1.62, 0], [0, 1.62]]) { for (const y of [.32, 2.02]) K.beam(F.P(a, y, -.52), F.P(b, y, -.52), .03, .05, STEEL, METAL); for (let k = 0; k < 5; k++) D.box(F, a + .10, b - .10, 1.18 + k * .07, 1.20 + k * .07, -.525, -.515, [.50, .53, .54], METAL); }
  for (let k = 0; k < 4; k++) { const u = -1.25 + k * .52; K.box(F, u - .20, u + .20, .44, .48, -.42, -.08, shade(RED, .9 + .1 * k), PAINT); K.box(F, u - .20, u + .20, .60, .84, -.46, -.43, shade(RED, .8 + .1 * k), PAINT); } K.beam(F.P(-1.5, .40, -.25), F.P(.6, .40, -.25), .06, .06, STEEL, METAL); for (const u of [-1.3, .4]) K.box(F, u - .03, u + .03, -.2, .42, -.28, -.22, STEEL, METAL);
  // at its end a picture in a lit case: a sun over the sea, a hill, a tower (drawn here, nobody's advertisement)
  const C = u => frame(F.P(u, 0, .06), F.n, [F.r[0] * Math.sign(u - 1.5), 0, F.r[2] * Math.sign(u - 1.5)]); K.box(F, 1.44, 1.60, .28, 2.10, -.58, .70, [.06, .06, .065], METAL);
  for (const side of [1.60, 1.44]) { const s = side > 1.5 ? 1 : -1, P = (a, y, o = .006) => F.P(side + s * o, y, .06 + a * s * -1), q = (a, b, y0, y1, c, c2 = c, o) => K.quad(P(a, y0, o), P(b, y0, o), P(b, y1, o), P(a, y1, o), c, LAMP, c2); q(-.55, .55, .92, 1.36, [1.0, .42, .16], [.86, .30, .34]); q(-.55, .55, 1.36, 2.0, [.86, .30, .34], [.22, .16, .42]); q(-.55, .55, .38, .92, [.05, .10, .20], [.30, .20, .24]); const n = 12; for (let i = 0; i < n; i++) { const a0 = PI * i / n, a1 = PI * (i + 1) / n; K.quad(P(.10, .92, .010), P(.10 + .22 * cos(a0), .92 + .22 * sin(a0), .010), P(.10 + .22 * cos(a1), .92 + .22 * sin(a1), .010), P(.10, .92, .010), [1.1, .80, .34], LAMP); } K.quad(P(-.55, .92, .012), P(-.05, .92, .012), P(-.22, 1.10, .012), P(-.55, 1.22, .012), [.09, .05, .11], LAMP); for (const a of [-.40, -.36]) q(a - .008, a + .008, 1.14, 1.62, [.09, .05, .11], [.09, .05, .11], .014); }
  // its light on the ground
  for (const [r, w] of [[2.1, .3], [1.1, .1]]) { const b = glow.p.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { glow.p.push(...F.P(a * r, .04, w + c * r * .62)); glow.u.push(a, c); } glow.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
}
/** the ground at the stop: as level as the road, so that nobody steps down who walks around the bus */
export const levelStop = way => (x, z, h, s, d) => { if (s < 938 || s > 961 || d > -3 || d < -6.6) return h; const k = ss(938.5, 941.5, s) * ss(960.5, 957.5, s) * ss(-6.5, -5.2, d); return lerp(h, way.line(s), k); };
/** the stop at the lake: all of it beside the road, nothing on it, nothing between the road's edge and d -3.6 */
export function busStop(K, way, signs, bench, lamp) {
  const [a, b] = STOP.line, e = STOP.edge, D = K.d, on = (s, d, y = 0) => { const p = way.on(s, d); p[1] = way.line(s) + y; return p; };
  // a red line on the road's edge, worn where the wheels stand
  for (let s = a; s < b; s++) K.net(1, 1, (i, j) => on(s + i, e + .015 + j * .17, .017), (i, j) => shade(KERB, .74 + .42 * rnd(s * 3 + i * 7 + j)), PAINT + .5);
  // a strip of trodden earth and fine gravel between the road and the bench, held by old sleepers
  K.net(30, 5, (i, j) => on(lerp(a - .3, b + .3, i / 30), lerp(e, STOP.back, j / 5) - (j === 0 ? .01 : 0), .013), (i, j) => shade(EARTH, .84 + .26 * rnd(i * 5 + j * 31) - (j === 0 ? .16 : 0) - .10 * (j > 1 && j < 4 && i % 7 < 2)), CONCRETE);
  for (let s = a - .3, k = 0; s < b + .2; s += 2.6, k++) { const j = q => .04 * (rnd(k * 7 + q) - .5); K.beam(on(s + .02, STOP.back - .06 + j(1), -.015), on(Math.min(b + .3, s + 2.57), STOP.back - .06 + j(2), -.015 + j(3) * .3), .15, .17, shade(SLEEPER, .8 + .45 * rnd(k * 3)), WOOD); }
  for (const s of [a - .36, b + .36]) K.beam(on(s, e - .12, -.03), on(s, STOP.back - .12, -.03), .13, .15, shade(SLEEPER, .9), WOOD); for (let i = 0; i < 26; i++) D.stone(on(lerp(a, b, rnd(i * 3)), lerp(e - .5, STOP.back + .05, rnd(i * 3 + 1) ** .6), .014), [.030 + .03 * rnd(i), .016, .026 + .02 * rnd(i + 9)], rnd(i) * 6, i, shade(EARTH, .8 + .7 * rnd(i + 4)), 0, {detail: 0, cuts: 3});
  // the pole with its yellow band; the sign hangs on the side away from the road and can be read from both ways
  const o = on(...STOP.pole), P = stand(o, way.th(STOP.pole[0])), Q = stand(o, way.th(STOP.pole[0]) + PI), IRON = [.20, .19, .175], black = [.05, .05, .05]; K.tube([P.P(0, -.4, 0), P.P(0, 3.05, 0)], .058, 10, IRON, METAL); K.lathe(P, [[.058, 3.05], [.045, 3.09], [.001, 3.10]], 10, IRON, METAL); K.lathe(P, [[.0635, 1.42], [.0635, 2.06]], 12, BAND, PAINT); for (const y of [1.38, 2.04]) K.lathe(P, [[.0645, y], [.0645, y + .05]], 12, black, PAINT); K.lathe(P, [[.15, 0], [.15, .02], [.075, .035]], 10, shade(IRON, 1.2), METAL);
  K.box(P, .05, .73, 2.29, 2.81, -.012, .012, black, METAL); signs.face(P, .39, 2.55, .0145, .325, .245, 'bus', .72); signs.face(Q, -.39, 2.55, .0145, .325, .245, 'bus', .72); for (const y of [2.36, 2.74]) K.box(P, -.07, .10, y - .018, y + .018, -.07, .07, black, METAL);
  bench(K, stand(on(...STOP.bench, .013), way.th(STOP.bench[0]) + PI / 2), 936, (x, z) => way.line(STOP.bench[0]) + .013); const L = STOP.lamp, light = lamp(K, stand(way.on(...L), way.th(L[0]) + PI / 2), 0);
  return {...STOP, light, floor: way.line(STOP.nose)};
}
