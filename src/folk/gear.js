// WHAT PEOPLE CARRY IN THE PARK: a fiddle with two strings, a box with two levers and the little ship it steers, a book, a pad, field glasses, a thermos, a disc, steel balls, a child's first bike, lanterns of paper.
// Like props.js: each function returns a Solid in the space of one joint of its owner (J.A to J.D), or a thing with joints of its own.
import {J, D, HATS, DYE} from './body.js';
import {Solid} from './solid.js';
import {put, turn} from './bones.js';
import {hex, lerp, blend, shade, rnd, ss} from '../shared/frame.js';
const {sin, cos, PI, max, min, abs} = Math, TAU = PI * 2;

/** a fiddle with two strings, upright on the thigh: a small drum with a skin, a long bare neck, two pegs. Its foot is the joint. The bow lies along z at joint B */
export const erhu = () => {
  const s = new Solid().on(J.A).paint(0x6b2f1c, 'hard', {rough: .35}); s.tube([[0, .055, -.075, .002, .002], [0, .055, -.074, .046, .050], [0, .055, .050, .050, .055], [0, .055, .064, .046, .050]], 6); s.paint(0xe2d3ae, 'hard', {rough: .7}).tube([[0, .055, .0645, .045, .049], [0, .055, .0655, .002, .002]], 6);
  s.paint(0x4a2417, 'hard', {rough: .35}).tube([[0, .02, -.01, .013, .013], [0, .40, -.006, .0115, .0115], [0, .70, -.006, .0115, .0115], [0, .80, -.012, .014, .015], [0, .86, .004, .016, .014], [0, .875, .030, .010, .008]], 7, {up: [0, 0, 1]}); for (const [y, x] of [[.66, .07], [.73, -.07]]) s.rod([0, y, -.012], [x, y, -.05], .008, .012, 5);
  s.paint(0xd9d2c4, 'hard', {rough: .3}); for (const x of [-.006, .006]) s.rod([x, .085, .070], [x * .8, .74, .006], .0014, .0014, 3); s.paint(0x8f3b2c).box(-.012, .012, .505, .513, -.002, .034);
  s.on(J.B).paint(0x9a6b43, 'hard', {rough: .5}).tube([[0, .012, -.38, .004, .004], [0, .030, -.20, .0045, .0045], [0, .032, .10, .0045, .0045], [0, .006, .39, .005, .006]], 5).paint(0xe9e4d6, 'hard', {rough: .8}).box(-.004, .004, .000, .0016, -.375, .37); return s;
};
/** the box of somebody who steers a small ship from the shore: two levers, a long thin aerial */
export const remote = () => { const s = new Solid().on(J.A).paint(0x33373b, 'hard', {rough: .5}).box(-.105, .105, -.026, .026, -.066, .066); s.paint(0x8d9296, 'hard', {rough: .35}).box(-.088, .088, .0262, .0282, -.05, .046); s.paint(0x17191c); for (const x of [-.052, .052]) s.rod([x, .028, -.004], [x + .006, .056, .004], .0045, .0062, 6); s.paint(0xc8cbcd, 'hard', {rough: .25}).rod([.045, .02, .064], [.075, .22, .50], .0034, .0018, 5).ball(.075, .222, .503, .006, .006, .006, 5, 4); return s; };
/** field glasses: two short barrels, the eyes look along +z */
export const glasses = () => { const s = new Solid().on(J.A); for (const x of [-.034, .034]) s.paint(0x23262a, 'rubber', {rough: .6}).tube([[x, 0, -.055, .002, .002], [x, 0, -.054, .019, .019], [x, 0, -.025, .017, .017], [x * 1.12, 0, .02, .023, .023], [x * 1.16, 0, .066, .026, .026], [x * 1.16, 0, .067, .021, .021]], 9).paint(0x6d5a8c, 'glass', {rough: .1}).tube([[x * 1.16, 0, .0605, .021, .021], [x * 1.16, 0, .061, .001, .001]], 9); s.paint(0x23262a).box(-.026, .026, -.010, .012, -.028, .012); return s; };
/** an open book: two halves in a soft V, its spine along z, pages to the reader. Joint B is the page that turns */
export const book = (c = 0x9a3b2e) => {
  const s = new Solid().on(J.A), leaf = (x, up, z0, z1, k) => { const a = .30; return [[0, up, z0], [x * .55, up + .55 * abs(x) * a + k, z0], [x, up + abs(x) * a, z0], [x, up + abs(x) * a, z1], [x * .55, up + .55 * abs(x) * a + k, z1], [0, up, z1]]; };
  for (const e of [1, -1]) { const put = (P, col, look = 'hard') => { s.paint(col, look, {rough: .9}); const q = (a, b, c2, d) => e > 0 ? s.quad(P[a], P[b], P[c2], P[d]) : s.quad(P[b], P[a], P[d], P[c2]); q(5, 4, 1, 0); q(4, 3, 2, 1); }; put(leaf(e * .155, -.010, -.115, .115, .001), c); const top = leaf(e * .145, .008, -.106, .106, .010); put(top, 0xeee6d2); s.paint(0xd9cfb6, 'hard', {rough: 1}); s.box(min(e * .001, e * .144), max(e * .001, e * .144), -.004, .006, .1061, .1066); }
  s.on(J.B).paint(0xf1ead8, 'hard', {rough: .95}).quad([0, .012, .105], [.143, .012, .105], [.143, .012, -.105], [0, .012, -.105]); return s;
};
/** a sketch pad on the arm, a pencil in joint B. The drawing on it is a few soft strokes of the thing itself */
export const pad = (kind = 0) => {
  const s = new Solid().on(J.A).paint(0x5b4a3a, 'hard', {rough: .8}).box(-.15, .15, -.006, .000, -.11, .11).paint(0xefe9da, 'hard', {rough: .95}).box(-.142, .142, .0002, .006, -.102, .102); const ink = (a, b, w = .0035) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * w, nz = dx / l * w; s.quad([a[0] + nx, .0066, a[1] + nz], [b[0] + nx, .0066, b[1] + nz], [b[0] - nx, .0066, b[1] - nz], [a[0] - nx, .0066, a[1] - nz]); }; s.paint(0x57504a, 'hard', {rough: 1});
  if (kind) { ink([-.03, .07], [-.016, -.02]); ink([.03, .07], [.016, -.02]); ink([-.016, -.02], [.016, -.02]); ink([-.075, -.075], [.075, .035], .003); ink([-.07, .04], [.07, -.075], .003); ink([-.10, .072], [.11, .070], .0025); } else { for (const x of [-.06, -.022, .022, .06]) ink([x, .06], [x, -.035]); ink([-.08, -.04], [.08, -.04], .005); ink([-.09, .066], [.09, .066], .005); }
  s.on(J.B).paint(0xc9a03c, 'hard', {rough: .5}).rod([0, 0, 0], [.012, .15, -.05], .0035, .0035, 5).paint(0x2a2622).rod([-.0012, -.016, .005], [0, 0, 0], .0008, .0034, 5); return s;
};
/** a steel bottle with a cup for a lid */
export const thermos = (c = 0x3f6b5a, j = J.A) => new Solid().on(j).paint(0xb9bec1, 'hard', {rough: .25}).lathe([[.135, .002], [.134, .026], [.085, .030], [.080, .032]], 9).paint(c, 'hard', {rough: .3}).lathe([[.080, .035], [.070, .037], [-.125, .037], [-.130, .034], [-.131, .002]], 9);
/** a disc that flies: a flat lid with a rolled rim. The joint is its middle */
export const disc = (c = 0xf3ecd6) => new Solid().on(0).paint(c, 'hard', {rough: .35, fuzz: .1}).lathe([[.012, .001], [.0125, .050], [.0095, .100], [.002, .121], [-.009, .124], [-.0125, .119], [-.002, .108], [.007, .05], [.0072, .001]], 18).paint(0xe2552b, 'hard', {rough: .5}).lathe([[.0131, .036], [.0133, .046], [.0131, .056]], 18);
/** a basket for discs: joint 0 the pole with its yellow band and the tray, joint 1 the chains, which swing when they are hit */
export const BASKET = {top: 1.36, tray: .72, r: .30};
export const basket = () => {
  const s = new Solid(), {top, tray, r: R} = BASKET, steel = 0xd9dad6; s.on(0).paint(0xa9adad, 'hard', {rough: .4}).rod([0, -.3, 0], [0, top + .10, 0], .026, .024, 8); s.paint(0xffc93a, 'hard', {rough: .5, fuzz: .5}).net(4, 16, (i, j) => { const a = j / 16 * TAU, q = [.985, 1, 1, .985][i] * R; return [cos(a) * q, top + [.10, .095, -.045, -.05][i], sin(a) * q]; }).net(2, 16, (i, j) => { const a = -j / 16 * TAU, q = R * .965; return [cos(a) * q, top + (i ? -.05 : .10), sin(a) * q]; });
  s.paint(steel, 'hard', {rough: .3}); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .3; s.rod([0, top + .08, 0], [cos(a) * R * .97, top + .06, sin(a) * R * .97], .006, .006, 4); s.rod([0, tray - .10, 0], [cos(a) * R * 1.12, tray, sin(a) * R * 1.12], .007, .007, 4); }
  for (const [y, q, w] of [[tray + .13, 1.14, .009], [tray + .06, 1.14, .005], [tray, 1.12, .008], [tray - .055, .72, .005], [tray - .09, .36, .005]]) s.at(0, y, 0, 0, 0, PI / 2).hoop(0, 0, R * q, w, w, 16, 3).at(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, c = cos(a), z = sin(a); s.rod([c * R * 1.14, tray + .13, z * R * 1.14], [c * R * 1.12, tray, z * R * 1.12], .0035, .0035, 3).rod([c * R * 1.12, tray, z * R * 1.12], [c * R * .36, tray - .09, z * R * .36], .0035, .0035, 3); }
  // the chains: they hang in a soft bow from the ring to the pole
  s.on(1).paint(0xb9bdbf, 'hard', {rough: .25}); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, c = cos(a), z = sin(a); s.tube([0, .25, .5, .75, 1].map(e => { const q = R * .93 * (1 - e) ** 1.5 + .035, y = -.06 - .46 * e; return [c * q, y, z * q, .0055, .0055]; }), 3); } return s;
};
/** an old wooden rail between short posts, along z: something low to perch on */
export const perch = (s, long = 3.4, high = .96) => { for (const z of [-long / 2 + .15, 0, long / 2 - .15]) s.paint(shade(hex(0x85786a), .84 + .3 * rnd(z * 9 + 40)), 'hard', {rough: .95, fold: .2}).box(-.055, .055, -.35, high - .035, z - .055, z + .055); s.paint(0x9a8c7a, 'hard', {rough: .95, fold: .25}).box(-.045, .045, high - .055, high, -long / 2, long / 2).paint(0x7d7162, 'hard', {rough: .95}).box(-.022, .022, high * .45, high * .45 + .09, -long / 2 + .1, long / 2 - .1); return s; };
/** one steel ball in the hand */
export const boule = () => new Solid().on(J.A).paint(0xb0b4b7, 'hard', {rough: .18}).ball(0, 0, 0, .044, .044, .044, 9, 7);
/** seven steel balls and the small wooden one they are thrown at, joints 0 to 7 */
export const boules = n => { const s = new Solid(); for (let k = 0; k < n; k++) { s.on(k).paint(k & 1 ? 0xb9bcbf : 0x9ea4a8, 'hard', {rough: .18}).ball(0, 0, 0, .044, .044, .044, 9, 7); } s.on(n).paint(0xd9843a, 'hard', {rough: .6}).ball(0, 0, 0, .022, .022, .022, 7, 5); return s; };
/** the first bike of a child, without pedals: frame at joint A (its front wheel's fork included), wheels at C (front) and D (back). reach = [front wheel, back wheel, height of the bar, bar ahead, seat] */
export const FIRST = {front: .29, back: -.26, r: .155, bar: [.57, .14], seat: .385};
export const firstBike = (c = 0x3f8f86) => {
  const F = FIRST, s = new Solid().on(J.A).paint(c, 'hard', {rough: .35}); s.tube([[0, .235, F.back + .03, .012, .012], [0, .295, -.05, .015, .017], [0, .36, .13, .016, .018], [0, .43, .195, .013, .013]], 6); for (const x of [-.034, .034]) s.rod([x, F.r, F.back], [x * .6, .282, -.06], .007, .008, 5).rod([x, F.r, F.front], [x * .8, .39, .202], .008, .008, 5); s.rod([0, .36, .207], [0, F.bar[0], F.bar[1]], .011, .010, 6); s.paint(0x2b2d30, 'hard', {rough: .8}).rod([-.17, F.bar[0] + .005, F.bar[1] - .02], [.17, F.bar[0] + .005, F.bar[1] - .02], .011, .011, 6); s.paint(0x2a2522, 'hard', {rough: .7}).at(0, F.seat, -.115).tube([[0, 0, -.085, .008, .010], [0, .004, -.07, .050, .020], [0, .002, .0, .042, .018], [0, -.004, .085, .016, .012], [0, -.004, .092, .004, .004]], 8); s.at().paint(c).rod([0, .29, -.085], [0, F.seat, -.105], .010, .010, 6);
  for (const j of [J.C, J.D]) { s.on(j).paint(0x202226, 'hard', {rough: .85}).hoop(0, 0, F.r - .014, .015, .016, 15, 5); s.paint(0xe2dccb, 'hard', {rough: .5}).hoop(0, 0, F.r - .032, .006, .010, 14, 3); for (let k = 0; k < 3; k++) s.at(0, 0, 0, 0, k * PI / 3).box(-.003, .003, -(F.r - .03), F.r - .03, -.008, .008); s.at(); } return s;
};
/** a lantern of paper on a stick: the stick at joint A runs forward from the hand, the lantern hangs at joint B below its end. kind 0 round, 1 tall. big: how many times the size of the small one */
export const LANTERN = {long: .52, tall: .92};
export const lantern = (c = 0xe8642c, kind = 0, long = LANTERN.long, big = 1) => paper(new Solid().on(J.A).paint(0xa8794a, 'hard', {rough: .7}).rod([0, 0, long > .6 ? -.24 : -.12], [0, 0, long], .009, .006, 5).on(J.B), c, kind, big);
/** the paper itself: it hangs from the point 0, 0, 0 of wherever s is now, or stands on the sand with its lower rim at .086 + 2 H below that */
export const paper = (s, c = 0xe8642c, kind = 0, big = 1, tassel = true) => {
  const H = (kind === 1 ? .17 : .118) * big, R = (kind === 1 ? .088 : .128) * big, rim = .044 * big; s.paint(0x3a2c22, 'hard', {rough: .8}).rod([0, 0, 0], [0, -.07, 0], .0016, .0016, 3).lathe([[-.066, .002], [-.066, rim], [-.078, rim + .002]], 10).lathe([[-.074 - 2 * H, rim], [-.086 - 2 * H, rim - .002], [-.086 - 2 * H, .002]], 10);
  // the paper: ribs of thin wire, warmer in the middle where the candle is. A soft tassel below
  const low = shade(hex(c), .66), mid = blend(hex(c), hex(0xffbe50), .55), n = big > 1.42 ? 15 : 9, S = big > 1.42 ? 20 : 12; s.paint(c, 'light', {rough: .9, fuzz: .2}).net(n, S, (i, j) => { const e = i / (n - 1), a = j / S * TAU, y = -.076 - 2 * H * e, k = kind === 1 ? 1 - .28 * (2 * e - 1) ** 6 - .10 * (2 * e - 1) ** 2 : sin(PI * (.115 + .77 * e)), r = R * k * (1 + (i & 1 ? .025 : -.03)); return [cos(a) * r, y, sin(a) * r, {c: blend(low, mid, sin(PI * e) ** 1.3 * (i & 1 ? 1 : .86))}]; });
  if (tassel) s.paint(blend(hex(c), hex(0x7b2f2b), .4), 'cloth', {rough: .9, fuzz: .5}).tube([[0, -.088 - 2 * H, 0, .004, .004], [0, -.105 - 2 * H, 0, .011, .011], [0, -.165 - 2 * H, 0, .014, .014], [0, -.172 - 2 * H, 0, .003, .003]], 6, {up: [0, 0, 1]}); return s;
};
/* ---- the stage of the last evening: three poles of driftwood behind the band, a string of paper lanterns between them, more lanterns on the sand. Its own frame: x to the players' left, z the way they look ----
   HUNG and STOOD: [x, y, z, color, 0 round 1 tall, how many times the small one]; the hung ones hang from the string and swing a little (joints 1 to 6), the others stand on the ground, each at its own height (joints 7 to 12) */
const POLES = [[-1.9, -3.9, 2.78], [.75, -4.5, 3.0], [3.7, -3.4, 2.74]], SAG = .34, along = (k, t) => { const a = POLES[k], b = POLES[k + 1]; return [lerp(a[0], b[0], t), lerp(a[2], b[2], t) - .06 - 4 * t * (1 - t) * SAG, lerp(a[1], b[1], t)]; };
const HUNG = [[0, .17, 0xf4c46a, 0, 1.45], [0, .50, 0xe8582a, 0, 1.75], [0, .83, 0xf0a43c, 1, 1.5], [1, .17, 0xe0604e, 0, 1.6], [1, .50, 0xf4c46a, 0, 1.8], [1, .83, 0xee8a2c, 1, 1.5]].map(([k, t, ...o]) => [...along(k, t), ...o]);
const STOOD = [[-1.12, 0, .42, 0xf0a43c, 1, 1.9], [-.15, 0, .74, 0xe8582a, 0, 1.5], [1.0, 0, .50, 0xf4c46a, 0, 1.7], [2.72, 0, -.50, 0xee8a2c, 1, 2.0], [-2.15, 0, -2.55, 0xe0604e, 0, 1.6], [1.15, 0, -3.35, 0xf0a43c, 1, 1.8]].map(q => [q[0], .088 + 2 * (q[4] ? .17 : .118) * q[5], q[2], ...q.slice(3)]);
export const STAGE = {lamps: [...HUNG, ...STOOD], hung: HUNG.length};
export const stage = () => {
  const s = new Solid(), wood = 0x9c9080; POLES.forEach(([x, z, h]) => s.on(0).paint(wood, 'hard', {rough: .92}).tube([[x + .05, -.7, z - .02, .001, .001], [x + .05, -.7, z - .02, .056, .050], [x + .02, .5, z + .015, .048, .052], [x - .015, 1.5, z - .012, .043, .040], [x, h - .03, z, .033, .035], [x + .01, h + .10, z + .01, .024, .022], [x + .01, h + .11, z + .01, .002, .002]], 7, {up: [0, 0, 1]}));
  s.paint(0x1d1a19, 'hard', {rough: .8}); for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) s.rod(along(k, i / 12), along(k, (i + 1) / 12), .0065, .0065, 4); STAGE.lamps.forEach(([, , , c, kind, big], i) => paper(s.on(i + 1), c, kind, big, i < STAGE.hung)); return s;
};
/** a = the thing that stands there: a.high[i] how much higher or lower than the middle of the stage the sand lies below lantern i */
export const stagePose = (a, t) => { put(0, 0, 0, 0); turn(0, 0, 0, 0); for (let i = 0; i < STAGE.lamps.length; i++) { const q = STAGE.lamps[i]; put(i + 1, q[0], q[1] + a.high[i], q[2]); if (i < STAGE.hung) turn(i + 1, i * 1.3, .045 * sin(t * 1.15 + i * 1.9), .05 * sin(t * .93 + i * 2.7)); else turn(i + 1, i * 2.1, 0, 0); } };
/** a cap that can be lifted: the same shape as the one people wear, but it hangs on joint D (poses.js puts that on the head). p: who wears it; his hair is 'bald' or 'crop', so that it fits */
export const looseCap = (p, c = 'navy') => {
  const {spec, D: d} = p, hs = (spec.head ?? 1) * 1.10, eye = d[D.eye] - d[D.head], z0 = .018 * hs, B = HATS.cap.split('|').map(q => q.split(' ').map(x => x / 1000)), ct = cos(-.10), st = sin(-.10), col = hex(DYE[c] ?? c); return new Solid().on(J.D).paint(col, 'cloth', {rough: .92, fuzz: .55, fold: .1}).net(B.length, 14, (i, j) => { const t = j / 14 * TAU, [y0, a, b] = B[i], f = max(0, sin(t)); let y = y0, x = cos(t) * a, z = sin(t) * b - .010; if (i > 4 && i < 7) { const out = ss(.55, .85, f) * .074; z += out; y -= out * .20; if (i === 6) y -= .004; } return [x * hs * 1.02, eye + (y * ct - z * st + .006) * hs, z0 + (y * st + z * ct) * hs * 1.02, {c: i === 8 ? shade(col, .5) : i > 3 ? shade(col, .86) : col, u: j / 28, v: y, dark: i > 6 ? .5 : 0}]; });
};
/** a rake: the stick goes up from the joint like that of a broom */
export const rake = () => { const s = new Solid().on(J.A).paint(0xb98f5c, 'hard', {rough: .7}).rod([0, .05, 0], [0, 1.34, 0], .013, .013, 6).paint(0x57624f, 'hard', {rough: .5}).box(-.19, .19, .035, .062, -.012, .012); for (let k = 0; k < 9; k++) s.rod([-.18 + k * .045, .045, .0], [-.18 + k * .045, -.005, .045], .0045, .003, 4); return s; };

/* ---- the small ship: hull and mast at joint 0 (its water line), the big sail at 1 (turns around the mast), the small one at 2 ---- */
export const SHIP = {long: 1.14, mast: 1.62, foot: [.10, .20], jib: [.52, .10]};
export const ship = (red = 0x7c2f2a, keel = 0xe9e2d2, cloth = 0xf1ebdc) => {
  const L = SHIP.long, s = new Solid().on(0), wide = u => .118 * Math.sqrt(max(0, 1 - (abs(u - .44) / .56) ** 2.3)), hull = hex(red), low = hex(keel), rows = [0, .03, .10, .22, .36, .50, .64, .76, .87, .95, 1];
  s.paint(0x7c2f2a, 'hard', {rough: .25, fuzz: .1}).net(rows.length, 9, (i, j) => { const u = rows[i], a = PI + j / 9 * PI, w = max(.004, wide(u)), deck = .075 + .045 * (2 * u - 1) ** 2, deep = .055 * sin(PI * min(1, u * 1.02 + .04)) + .01, x = cos(a) * w, y = sin(a) < -.02 ? deck + (sin(a)) * (deck + deep) : deck; return [x, y, (u - .5) * L, {c: y < .012 ? low : hull}]; }, false);
  s.paint(0xb98a57, 'hard', {rough: .4}); for (let i = 0; i + 1 < rows.length; i++) { const u = rows[i], v = rows[i + 1], y = q => .073 + .045 * (2 * q - 1) ** 2, z = q => (q - .5) * L; s.quad([-wide(u), y(u), z(u)], [-wide(v), y(v), z(v)], [wide(v), y(v), z(v)], [wide(u), y(u), z(u)]); } s.paint(0xe9e2d2, 'hard', {rough: .5}).box(-.045, .045, .085, .118, -.20, .02);
  s.paint(0xd8d2c4, 'hard', {rough: .3}).rod([0, .08, SHIP.foot[0]], [0, SHIP.mast, SHIP.foot[0] - .03], .008, .005, 6); s.paint(0x8a8f92).rod([0, .10, .55], [0, SHIP.mast * .84, SHIP.foot[0] - .02], .0018, .0018, 3).rod([0, .10, -.55], [0, SHIP.mast * .99, SHIP.foot[0] - .03], .0018, .0018, 3);
  // sails with belly: rows from the boom to the top, thin at the end
  const sail = (j, y0, y1, chord, z0, back, c, n = 9) => { s.on(j).paint(c, 'hard', {rough: .85, fuzz: .3}); const P = (i, k) => { const e = i / (n - 1), u = k / 4, w = chord * (1 - e) ** .82 * (1 + .18 * sin(PI * e)), y = lerp(y0, y1, e); return [.17 * w * sin(PI * u) * (1 - .4 * e) , y, z0 + back * e - u * w]; }; for (const f of [1, -1]) s.net(n, 4, (i, k) => { const p = P(i, f > 0 ? k : 4 - k); return [p[0] + f * .0012, p[1], p[2], {c: i % 3 === 2 ? shade(hex(c), .93) : hex(c)}]; }, false); };
  sail(1, .20, SHIP.mast * .97, .56, 0, -.03, cloth); s.paint(0xc8a36a, 'hard', {rough: .5}).rod([0, .185, .0], [0, .185, -.58], .007, .006, 5); sail(2, .15, SHIP.mast * .80, .40, 0, -.36, cloth, 8);
  // joint 3: the water it turns up, two thin white lines from the bow that open behind it
  s.on(3).paint(0xe9efec, 'hard', {rough: .9, fuzz: .2}); for (const x of [-1, 1]) { const P = [[.012, .56, .016], [.10, .30, .022], [.20, -.10, .020], [.31, -.62, .016], [.44, -1.25, .004]]; for (let i = 0; i + 1 < P.length; i++) { const [a, b, w] = P[i], [c, d, v] = P[i + 1], q = [[x * a, .006, b], [x * c, .006, d], [x * (c + v), .006, d], [x * (a + w), .006, b]]; s.quad(...(x > 0 ? q : [q[3], q[2], q[1], q[0]])); } } return s;
};
export const shipRest = (() => { const R = new Float64Array(93); R.set([0, 0, 0, 0, 0, SHIP.foot[0] - .01, 0, 0, SHIP.jib[0]]); return R; })();
/** a skateboard in the hand of somebody who rests: held by its upper truck it hangs down beside the leg, the wheels outward (pose 'bag'). side: 1 in the left hand, -1 in the right one */
export const skateboard = (side = -1, wood = 0xb98a58, wheel = 0xe9dfc8) => {
  const s = new Solid().on(J.A), g = -.034 * side, T = [[.205, .034, .040], [.190, .028, .072], [.130, .010, .098], [.060, 0, .101], [-.150, -.003, .102], [-.360, 0, .101], [-.430, .010, .098], [-.490, .028, .072], [-.505, .034, .040]], row = (x, w) => T.map(([y, k, half]) => [g - side * k + x, y, half * w]);
  // the grip lies toward the leg, the painted wood with the wheels looks out
  for (const [x, c, out] of [[-side * .006, 0x232326, -side], [side * .006, wood, side]]) { const P = row(x, 1); s.paint(c, 'hard', {rough: out === side ? .45 : .95}); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], q = [[a[0], a[1], -a[2]], [a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], -b[2]]]; if (out > 0) s.quad(q[0], q[1], q[2], q[3]); else s.quad(q[3], q[2], q[1], q[0]); } }
  { s.paint(0x8a5a3a, 'hard', {rough: .6}); const A = row(-side * .006, 1), B = row(side * .006, 1); for (const e of [1, -1]) for (let i = 0; i + 1 < A.length; i++) { const z = p => [p[0], p[1], p[2] * e], q = [z(A[i]), z(B[i]), z(B[i + 1]), z(A[i + 1])]; if (e * side < 0) s.quad(...q); else s.quad(...q.reverse()); } }
  for (const y of [.055, -.355]) { s.paint(0xb9bcc0, 'hard', {rough: .3}).rod([g + side * .040, y, -.070], [g + side * .040, y, .070], .009, .009, 6).rod([g + side * .008, y, 0], [g + side * .040, y, 0], .020, .012, 6); s.paint(wheel, 'hard', {rough: .5}); for (const e of [-1, 1]) s.tube([[g + side * .044, y, e * .066, .002, .002], [g + side * .044, y, e * .067, .025, .025], [g + side * .044, y, e * .098, .026, .026], [g + side * .044, y, e * .099, .002, .002]], 8, {up: [0, 1, 0]}); }
  return s;
};
