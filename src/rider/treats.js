// BREAKS ON THE LOG: a drink, a snack. Everything about them is in this file: the things (stiff parts in the mesh of the board or the bike, so there is no new mesh and no new program),
// where both hands go and when, and what trunk, head and mouth do meanwhile.
//   body.treat('drink' | 'snack' | 'all')     'all': one after the other with a pause. Asked for while another one runs: that one is put away at once, quickly but not hastily. The same once more: the next sip or bite
//   body.treating = null | {what, t, long, then: what comes next while this is put away, leaps: how often t has jumped, mouth: {x, y, z, th}, hand: {x, y, z}, open, smile}     meters of the world; one lasting object, new numbers in every picture
//   hand: the mouth of the can, the top of the burrito. open, smile: what the mouth does (the face itself belongs to kit.js)
import * as THREE from 'three/webgpu';
import {look, rod, curve, read, METAL, V, RAD, clamp, v3, m4, mt, moved, turned, add, add2, add3, dot, cro, unit, qof, qmix} from './kit.js';
import {ss, lerp} from '../shared/frame.js';
import {woodOf, FLAT} from './log.js';
const {sin, cos, abs, min, max, PI, sqrt, atan2, hypot} = Math, TAU = PI * 2;
/** from rest to rest without any jerk, as a hand moves */
const soft = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); }, hump = (t, a, b) => t > a && t < b ? sin((t - a) / (b - a) * PI) ** 2 : 0, bell = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));

// ---- the things. Each stands on its own origin, y is its long axis
const CAN = {r: .033, h: .122}, WRAP = {r: .031, h: .155, fold: .078, top: [.148, .124, .099]};
/** a steady little disorder for foil, paper and dough */
const rough = (a, b) => sin(a * 3 + b * 5.1) * .5 + sin(a * 7 - b * 11.3 + 1.7) * .3 + sin(a * 13 + b * 23 + .6) * .2;
/** a turned shape with a look of its own for each ring. rows: [y, radius, look]; wild: how uneven */
const pot = (rows, wild = 0) => [rows.length, (i, th) => { const [y, r] = rows[i], k = r > .001 ? 1 + wild * rough(th, y * 60) : 1; return [sin(th) * r * k, y, cos(th) * r * k]; }];
export function things(ride) {
  const put = (part, rows, nv, lk, wild) => ride.add(part, pot(rows, wild), nv, i => rows[i][2] ?? lk);
  // the can: cream, a small orange sun twice around, two blue waves below it
  { const cream = 0xf1e6cd, sunny = look(cream, {rough: .38, two: 0xe8722f, paint: (x, y, z) => { const a = atan2(x, z) + .87, d = (a - PI * Math.round(a / PI)) * CAN.r; return .0155 - hypot(d, y - .078); }}), wavy = look(cream, {rough: .38, two: 0x2f6f9f, paint: (x, y, z) => { const s = .0030 * sin(atan2(x, z) * 6); return max(.0034 - abs(y - .043 - s), .0034 - abs(y - .029 - s)); }}), hole = look(0xb9bec4, {rough: .3, metal: 1, two: 0x101114, paint: (x, y, z) => .0072 - hypot(x * .8, z - .0125)});
    const rows = [[.0015, 1e-4, METAL], [.0015, .018, METAL], [0, .0235, METAL], [.0025, .0268, METAL], [.0085, .0318, METAL], [.0120, CAN.r, METAL], [.0125, CAN.r, wavy]]; for (let i = 0; i <= 13; i++) rows.push([.0155 + i * .00305, CAN.r, wavy]); for (let i = 0; i <= 14; i++) rows.push([.0585 + i * .0029, CAN.r, sunny]);
    rows.push([.1050, .0327, sunny], [.1055, .0326, METAL], [.1090, .0308, METAL], [.1140, .0276, METAL], [.1185, .0263, METAL], [.1212, .0270, METAL], [.1220, .0262, METAL], [.1205, .0248, METAL], [.1185, .0236, hole], [.1185, .0190, hole], [.1185, .0140, hole], [.1185, .0090, hole], [.1185, .0045, hole], [.1185, 1e-4, hole]); put('can', rows, 56);
    ride.add('can', rod(V(0, .1192, -.002), V(0, .1200, -.0165), .0042, .0050), 8, METAL); }
  // the burrito: foil below, foil above that gets pulled down, the turned-down collar of foil, and the rolled dough: whole, after one bite, after two
  { const foil = look(0xd2d5da, {rough: .30, metal: 1}), R = WRAP.r, F = WRAP.fold, dough = look(0xe7cf9c, {rough: .85, two: 0xb07b42, paint: (x, y, z) => (rough(atan2(x, z) * 1.3, y * 95) - .42) * .012}), filled = look(0x74432a, {rough: .7, two: 0x7f9b45, paint: (x, y, z) => (rough(x * 210, z * 190 + y * 90) - .15) * .006}), cream = look(0x74432a, {rough: .6, two: 0xe9ddc4, paint: (x, y, z) => (rough(x * 260 + 2, z * 230 + 1) - .30) * .006});
    put('wrap', [[.006, 1e-4], [.001, .010], [.004, .021], [.012, .0275], [.024, .0302], [.036, R], [.048, R], [.060, R], [.070, R], [F, R * 1.01], [F + .001, R * .97]], 26, foil, .045);
    put('cap', [[0, R], [.010, R * 1.01], [.022, R], [.034, R * .99], [.046, R * .97], [.056, .0278], [.064, .0215], [.069, .0130], [.074, .0080], [.080, .0095], [.082, 1e-4]], 26, foil, .06);
    ride.add('cuff', [7, (i, th) => { const u = i / 6, torn = .5 + .5 * rough(th * .9, 2.2), long = .022 + .020 * torn, r = R * 1.005 + .0135 * sin(min(1, u * 1.35) * PI / 2) + .0022 * rough(th * 2, u * 9) * (i ? 1 : 0), y = .0045 * sin(min(1, u * 2.4) * PI) - long * u * u; return [sin(th) * r, y, cos(th) * r]; }], 30, foil); ride.add('cuff', [7, (i, th) => { const u = 1 - i / 6, torn = .5 + .5 * rough(th * .9, 2.2), long = .022 + .020 * torn, r = R * .985 + .0135 * sin(min(1, u * 1.35) * PI / 2) + .0022 * rough(th * 2, u * 9) * (i < 6 ? 1 : 0), y = .0045 * sin(min(1, u * 2.4) * PI) - .0008 - long * u * u; return [sin(th) * r, y, cos(th) * r]; }], 30, foil);
    WRAP.top.forEach((T, k) => { const r = .0288, rows = [[F - .012, r]]; for (let y = F - .002; y < T - (k ? .003 : .014); y += .0075) rows.push([y, r]); if (!k) rows.push([T - .012, r * .985], [T - .005, r * .90], [T - .0005, r * .66], [T + .0006, r * .34], [T - .0018, 1e-4]); else rows.push([T, r * .99], [T + .0008, r * .93], [T - .0022, r * .88, filled], [T - .0065, r * .62, k > 1 ? cream : filled], [T - .0090, r * .34, filled], [T - .0095, 1e-4, cream]); ride.add('bite' + k, [rows.length, (i, th) => { const [y, q] = rows[i], end = clamp((y - F) / (T - F)), bitten = k ? .0045 * sin(th * 5 + k * 2) * ss(.6, 1, end) - .004 * cos(th - 1.1) * ss(.6, 1, end) : .0018 * rough(th, 3) * end, w = 1 + .022 * rough(th, y * 40); return [sin(th) * q * w, y + bitten, cos(th) * q * w]; }], 26, i => rows[i][2] ?? dough); }); }
}

// ---- hands. A frame is a wrist, a turn (z: where the fingers point, y: where the palm looks), how closed the fingers are and how high the elbow
class Frame { p = V(); q = new THREE.Quaternion(); curl = .5; elbow = 0; }
const UPW = V(0, 1, 0), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), PALM = .020;
const aim = (q, n, d) => { const x = cro(n, d); return q.setFromRotationMatrix(m4().makeBasis(x, n, d)); }, square = (n, u) => unit(add(n, u, -dot(n, u)));
/** s: 1 the left hand, -1 the right one. The hand around something long: c its middle, u its long axis (toward the thumb), n from the palm to it, r how thick; along: how far from the wrist it lies, up: how much its middle is above the middle of the hand */
const grip = (o, s, c, u, n, r, along = .078, up = 0) => { n = square(n, u); const d = cro(u, n); if (s < 0) { d.x = -d.x; d.y = -d.y; d.z = -d.z; } o.p.copy(add3(c, n, -(r + PALM), d, -along, u, -up)); aim(o.q, n, d); return o; };
/** the same backwards: where a thing is that lies like this in the real hand. Its own x looks back to the wrist, z to the palm */
const held = (T, i, r, along = .078, up = 0, half = 0) => { const s = i ? -1 : 1, a = T.rider.arm[i], n = a.palm, d = a.dir, u = cro(n, d); if (s < 0) { u.x = -u.x; u.y = -u.y; u.z = -u.z; } const c = add3(T.rider.J.wrist[i], n, r + PALM, d, along, u, up - half); return m4().makeBasis(v3(-s * d.x, -s * d.y, -s * d.z), u, v3(-n.x, -n.y, -n.z)).setPosition(c); };
/** an open hand: wrist, fingers, palm */
const flat = (o, p, d, n, curl, elbow = 0) => { d = unit(d); o.p.copy(p); aim(o.q, square(n, d), d); o.curl = curl; o.elbow = elbow; return o; };
/** the side of the thumb */
const thumb = (s, n, d) => s > 0 ? cro(n, d) : cro(d, n);
/** TIPS: a thin thing in the tips of the fingers. Measured with the hand of kit.js: how far from the wrist along the fingers, to the palm's side, to the thumb's side */
const TIPS = {along: .085, deep: .061, up: .040};
/** the wrist of a hand whose finger tips are at c */
const reach = (o, s, c, k, d, n, curl, elbow) => { d = unit(d); n = square(n, d); o.p.copy(add3(c, d, -k.along, n, -k.deep, thumb(s, n, d), -k.up)); aim(o.q, n, d); o.curl = curl; o.elbow = elbow; return o; };

// ---- the places a hand goes to. T: the treats, o: the frame to fill. All of them follow the body: the mouth and the knees move
const AT = {
  start(T, o, i) { const f = T.first[i]; o.p.copy(f.p); o.q.copy(f.q); o.curl = f.curl; o.elbow = f.elbow; },
  lap(T, o, i) { const s = i ? -1 : 1; flat(o, T.thigh(i, -s * .012, .106, .138), T.along(i, -s * .24, .077, .959), T.along(i, s * .10, -.974, .049), i ? .24 : .20, .03); },
  // drink
  can(T, o) { grip(o, -1, T.canAt(), UPW, T.way(.93, 0, .36), CAN.r); o.curl = .50; o.elbow = -.05; },
  sun(T, o) { grip(o, -1, T.by(-.165, 1.045, .075), T.way(.06, .985, .16), T.way(.88, 0, -.47), CAN.r); o.curl = .50; o.elbow = .12; },
  sip(T, o) { const a = T.tilt * RAD, u = T.head(.10, cos(a), -sin(a)), e = T.head(0, -sin(a), -cos(a)), x = T.head(1, 0, 0), low = add2(T.lips, T.head(0, 1, 0), -.0065, T.head(0, 0, 1), -.0030); unit(u); grip(o, -1, add2(low, u, -CAN.h / 2, e, -.0262), u, add2(v3(0, 0, 0), x, .64, e, .77), CAN.r, .078, -.004); o.curl = .50; o.elbow = .30 + .004 * T.tilt; },
  knee(T, o) { grip(o, -1, T.thigh(1, .010, .113, .098), T.way(.03, 1, .03), T.way(.96, 0, -.28), CAN.r); o.curl = .50; o.elbow = -.05; },
  // snack
  bite(T, o) { const k = T.bites, u = unit(T.head(.05, .60, -.80)), e = T.head(0, -.80, -.60), y = WRAP.top[k] - T.deep; grip(o, -1, add(T.lips, u, WRAP.h / 2 - y), u, add2(v3(0, 0, 0), T.head(1, 0, 0), .78, e, .62), WRAP.r, .078, .034); o.curl = .47; o.elbow = .16; },
  food(T, o) { grip(o, -1, T.foodAt(), T.way(.35, 0, .94), v3(0, -1, 0), WRAP.r, .078, .034); o.curl = .47; o.elbow = .06; },
  peel(T, o) { grip(o, -1, T.by(-.030, .850, -.010), T.way(.03, .945, -.33), T.way(.84, 0, -.54), WRAP.r, .078, .034); o.curl = .47; o.elbow = .06; },
  show(T, o) { grip(o, -1, T.by(-.055, .845, .035), T.way(.05, .965, -.24), T.way(.88, 0, -.47), WRAP.r, .078, .034); o.curl = .47; o.elbow = .02; },
  foil(T, o) { reach(o, 1, T.foilAt(), TIPS, T.way(-.62, .34, .70), T.way(-.74, -.10, -.66), .74, .16); },
  crumbs(T, o) { const c = add(T.lips, T.way(.030, -.205, .070), 1), d = T.way(-.86, .06, .50); flat(o, add(c, d, -.085), d, T.way(.05, 1, -.10), .30, .04); },
  wipe(T, o) { flat(o, T.thigh(1, .004, .123 - .006 * T.rub, .236 - .117 * T.rub), T.along(1, .12, -.121, .990), T.along(1, .05, -1.018, -.046), .16, .02); },
};

// ---- what happens when. A hand: [from, until, place, how high the way rises, how far it swings out, how far ahead]. The end: [from, until, how high the right and the left hand go on their way back over the knees]. The rest: numbers through time, "second value"
const line = s => curve(s.split(',').map(k => k.trim().split(/\s+/).map(Number)));
const PLAN = {
  drink: {long: 7.9, right: [[.12, .95, 'can', .23, .06], [1.12, 1.88, 'sun', .02, .03], [2.12, 2.72, 'sip', .01, .03], [3.72, 4.50, 'knee', .01, .05], [5.75, 6.50, 'can', .06, .07]], left: [[.10, .90, 'lap', .07, .02]], end: [6.72, 7.75, .21, .05],
    tip: '0 0, .7 -2, 1.6 -6, 3.2 -10, 4.3 -7, 5.3 -8, 6.3 0, 7.7 0', bend: '0 0, .6 -3, 1.6 -8, 2.6 -10, 3.3 -14, 4.3 -5, 5.0 -9, 5.6 -7, 6.4 -4, 7.8 0', twist: '0 0, .7 -15, 1.6 -3, 2.6 2, 4.3 1, 5.6 0, 6.3 -14, 7.3 0', turn: '0 0, .42 -62, .85 -56, 1.45 -6, 1.7 0, 3.6 3, 5.3 2, 5.85 -56, 6.35 -48, 7.0 0', nod: '0 0, .45 -36, .85 -34, 1.5 3, 1.95 3, 2.5 15, 3.05 24, 3.35 23, 4.0 5, 5.1 4, 5.9 -34, 6.4 -30, 7.1 0', open: '0 0, 2.3 0, 2.6 .35, 3.4 .35, 3.7 .1, 4.2 0, 4.7 .25, 5.3 0', smile: '0 0, 1.2 0, 1.7 .7, 2.3 .2, 3.6 .1, 4.4 .8, 6.0 .6, 7.8 0'},
  snack: {long: 11.6, right: [[.12, .90, 'food', .23, .06], [1.05, 1.75, 'peel', .06, .05], [3.15, 3.75, 'bite', .01, .03], [4.25, 4.95, 'show', 0, .03], [6.75, 7.30, 'bite', .01, .02], [7.80, 8.35, 'show', 0, .02], [8.80, 9.50, 'food', .06, .06], [9.72, 10.15, 'wipe', .09, .03]], left: [[.10, .90, 'lap', .07, .02], [1.20, 1.80, 'foil', .05, .06], [3.05, 3.65, 'crumbs', -.02, .06], [4.30, 5.0, 'lap', .02, .05], [6.65, 7.25, 'crumbs', .02, .05], [7.95, 8.65, 'lap', .02, .05]], end: [10.70, 11.5, .15, .05],
    tip: '0 0, .7 -2, 1.8 -3, 3.7 5, 4.3 3, 5.2 -4, 7.2 5, 7.8 2, 9 -1, 11.4 0', bend: '0 0, .6 -4, 1.7 -8, 3.2 -2, 3.75 9, 4.15 7, 5.0 -9, 6.4 -10, 7.25 8, 7.75 6, 8.5 -8, 9.4 -5, 11.4 0', twist: '0 0, .7 -16, 1.7 0, 4.5 0, 8.6 0, 9.3 -15, 10.2 0, 11.4 0', turn: '0 0, .42 -62, .85 -56, 1.5 -4, 3.1 -4, 3.7 0, 4.9 0, 5.4 8, 6.0 5, 6.7 0, 8.3 0, 8.9 -56, 9.35 -50, 10.0 -12, 10.7 -6, 11.4 0', nod: '0 0, .45 -36, .85 -34, 1.6 -32, 3.05 -30, 3.6 -9, 4.1 -7, 4.7 -22, 5.2 2, 6.3 3, 6.75 -14, 7.25 -8, 7.7 -7, 8.3 4, 8.9 -34, 9.4 -30, 9.9 -24, 10.6 -18, 11.3 0', open: '0 0', smile: '0 0, 4.6 0, 5.2 .8, 6.3 .7, 6.9 .1, 8.0 .2, 8.8 .8, 11.5 0'},
};
const BODY = ['tip', 'bend', 'twist', 'turn', 'nod', 'open', 'smile']; for (const k in PLAN) for (const c of BODY) { const q = PLAN[k][c]; PLAN[k][c] = line(c === 'turn' || c === 'nod' ? '.11 0' + q.slice(3) : q); }   // the eyes go first: they are read a tenth of a second ahead
/** when it bites, how the foil comes down in two pulls */
const BITES = [3.95, 7.50], PEELS = [[1.90, 2.30], [2.52, 2.94]];

/** when somebody wants something else in the middle of it. back: until then the hands just go the same way back, to `hold`, where the thing is still in its place; open: until then nothing can be left out, it only goes faster; home: here everything begins to go back to its place, `fast` times as fast; free: now the next can begin. more: from, until, where the next sip or bite begins */
const SOON = {drink: {hold: .92, back: .93, open: 0, home: 5.80, free: 6.64, fast: 1.2, more: [[3.75, 6.45, 2.10]]}, snack: {hold: .88, back: 1.86, open: 0, home: 8.85, free: 9.64, fast: 1.2, more: [[4.35, 6.70, 6.72], [7.85, 9.45, 6.72]]}};
const SLIP = 14, after = (d, v, s) => (d + (v + SLIP * d) * s) * Math.exp(-SLIP * s);   // what is left s seconds after a jump of d with the speed v
export class Treats {
  constructor(figure) {
    this.figure = figure; this.kit = figure.board.kit; this.first = [new Frame(), new Frame()]; this.A = new Frame(); this.B = new Frame(); this.now = [new Frame(), new Frame()]; this.line = []; this.seat = new THREE.Matrix4(); this.root = new THREE.Matrix4(); this.rq = new THREE.Quaternion(); this.lips = V(); this.was = V(); this.hq = new THREE.Quaternion(); this.keep = {};
    for (const n of ['can', 'wrap', 'cap', 'cuff', 'bite0', 'bite1', 'bite2']) this.keep[n] = new THREE.Matrix4(); this.vals = new Float64Array(7); this.vel = new Float64Array(7); this.off = new Float64Array(7); this.offV = new Float64Array(7); this.old = [new Frame(), new Frame()]; this.handV = [V(), V()]; this.gap = [V(), V()]; this.pushed = [V(), V()]; this.told = {what: '', t: 0, long: 0, then: '', leaps: 0, mouth: {x: 0, y: 0, z: 0, th: 0}, hand: {x: 0, y: 0, z: 0}, open: 0, smile: 0}; for (const n in this.keep) this.kit.place(n, HIDE);
    this.mouth = V(0, -.066, .115); this.fits = null; this.wood = FLAT; this.reset();
  }
  /** the rider of this moment: the game may put on another one */
  get rider() { return this.figure.rider; }
  /** once for each rider, as soon as the head has been drawn: where the lips are (J.mouth of the kit), from the middle of the head, in meters */
  fit() {
    const R = this.rider, F = R.skin.F, o = R.skin.oM + R.kit.parts.head * 12, s = hypot(F[o], F[o + 4], F[o + 8]); if (!s) return; this.fits = R;
    this.mouth.copy(R.J.mouth).sub(R.J.head).applyQuaternion(this.hq.copy(R.J.qh).conjugate());
  }
  reset() { this.what = ''; this.t = this.from = this.q = 0; this.wait = 0; this.busy = this.busyV = 0; this.line.length = 0; this.laid = 0; this.rests = {foil: 0, bites: 0}; this.fresh = true; this.tilt = 30; this.bites = this.foiled = 0; this.deep = .010; this.rub = 0; this.pull = 0; this.late = 0; this.second = this.again = false; this.slipT = 9; this.leapt = false; this.vals.fill(0); this.vel.fill(0); for (const g of this.rider.goal) g.w = 0; if (this.shown) for (const n in this.keep) this.kit.place(n, HIDE); this.shown = false; }
  ask(what) {
    if (what === 'all') this.line.push('drink', 'snack'); else if (!PLAN[what]) return;
    else if (this.what === what && !this.late) { this.line.length = 0; const L = SOON[what].more, q = L.find(([a, b]) => this.t >= a && this.t < b); if (q) this.jump(q[2]); else if (this.t >= L[0][0]) this.line.push(what); else this.again = true; }   // once more; asked for before the first one, it follows right after that
    else { this.line.length = 0; this.line.push(what); this.wait = 0; this.again = false; this.hurry(); }
    if (!this.what && this.line.length) { const T = this.told; T.what = this.line[0]; T.t = T.open = T.smile = 0; T.long = PLAN[T.what].long; }
  }
  /** something else is wanted: what is in the hands goes back to its place */
  hurry() { if (!this.what || this.late) return; const Q = SOON[this.what]; this.late = this.t < Q.back ? -1 : 1; if (this.late > 0 && this.t >= Q.open && this.t < Q.home) this.jump(Q.home); }
  /** the plan goes on at another moment; trunk, head and hands start from where they are, with the speed they have */
  jump(to) { this.off.set(this.vals); this.offV.set(this.vel); for (let i = 0; i < 2; i++) { const o = this.old[i], f = this.now[i]; o.p.copy(f.p); o.q.copy(f.q); o.curl = f.curl; o.elbow = f.elbow; } this.t = to; this.slipT = 0; this.leapt = true; this.told.leaps++; }
  /** what is going on, or about to: the game waits for its end */
  get next() { return this.what || this.line[0] || ''; }
  /** once per picture, before the pose is made. sat: seconds since sitting down. Gives back how much the quiet life on the log has to step back */
  step(dt, sat) {
    if (this.fits !== this.rider) this.fit(); this.dt = dt; this.sat = sat; if (this.what && this.t > .8) this.from = sat; this.q = sat < 0 ? sat : max(0, sat - this.from);                      // the quiet minute on the log begins anew after a break
    if (!this.what && this.line.length && sat > .75 && this.figure.hail.t > 1.7 && (this.wait -= dt) <= 0) this.begin(this.line.shift());
    if (this.what) {
      const P = PLAN[this.what], Q = SOON[this.what]; this.slipT += dt; if (this.late < 0) this.t -= dt * 2.4; else if (this.late && this.t < Q.open) { this.t += dt * 2.4; if (this.t >= Q.open) this.jump(Q.home); } else this.t += dt * (this.late ? Q.fast : 1); if (this.second && this.t > 1.02) { this.second = false; this.jump(6.35); } if (this.again && !this.late && this.t >= Q.more[0][0]) { this.again = false; if (this.t < Q.more[0][1]) this.jump(Q.more[0][2]); }
      if (this.late < 0 && this.t <= Q.hold) this.over(false); else if (this.t >= P.long || this.line.length && this.t >= Q.free) this.over(true);
    }
    const P = PLAN[this.what], to = P ? soft(0, .7, this.t) * (1 - soft(P.end[0], P.end[1], this.t)) : 0; { const w = 16.8, e = Math.exp(-w * dt), d = this.busy - to, j = this.busyV + w * d; this.busy = to + (d + j * dt) * e; this.busyV = (this.busyV - j * w * dt) * e; if (!P && this.busy < 1e-4) this.busy = this.busyV = 0; } return this.busy;
  }
  /** it is done and everything is in its place (or, done false: nothing had been taken yet). The next one begins in the same breath */
  over(done) {
    const w = this.what; if (w === 'snack' && done) { this.rests.foil = this.foiled; this.rests.bites = this.bites; } this.what = ''; this.late = 0; this.second = false;
    if (this.line.length) this.begin(this.line.shift(), true); else { this.wait = 3.2; this.vals.fill(0); this.vel.fill(0); for (const g of this.rider.goal) g.w = 0; }
  }
  begin(what, on = false) {
    this.what = what; this.t = 0; this.late = 0; this.second = false; this.bites = this.foiled = 0; if (what === 'snack') { this.bites = this.rests.bites; this.second = this.rests.foil > .9; } const R = this.rider, P = this.figure.P;
    for (let i = 0; i < 2; i++) { const f = this.first[i], a = R.arm[i]; f.p.copy(R.J.wrist[i]); aim(f.q, a.palm, a.dir); f.curl = P.curl[i]; f.elbow = P.elbow[i]; const n = this.now[i]; n.p.copy(f.p); n.q.copy(f.q); n.curl = f.curl; n.elbow = f.elbow; this.handV[i].set(0, 0, 0); } if (on) this.jump(0); else this.slipT = 9;
  }
  // places and directions: of the rider's seat, of the wood, of the head
  by(x, y, z) { return moved(v3(x, y + this.wood.seat, z), this.root); }
  way(x, y, z) { return turned(v3(x, y, z), this.rq); }
  on(x, y, z) { return moved(v3(x, y, z), this.seat); }
  /** on the thigh, however steep it is: side (+ left), up from the middle of the leg, back from the knee toward the hip; and a direction in the same terms: side, up, toward the knee */
  thigh(i, side, up, back) { const J = this.rider.J, k = J.knee[i], u = unit(add(J.hj[i], k, -1)); return add2(add(k, u, back), square(UPW, u), up, this.way(1, 0, 0), side); }
  along(i, side, up, ahead) { const J = this.rider.J, u = unit(add(J.knee[i], J.hj[i], -1)); return add2(v3(0, 0, 0).copy(this.way(1, 0, 0)).multiplyScalar(side), square(UPW, u), up, u, ahead); }
  head(x, y, z) { return turned(v3(x, y, z), this.hq); }
  canAt() { return this.on(-.285, this.wood.can + CAN.h / 2 + .002, .020); }
  foodAt() { return this.on(-.392, this.wood.food + WRAP.r, -.028); }
  foilAt() { const c = this.now[1], d = turned(v3(0, 0, 1), c.q), n = turned(v3(0, 1, 0), c.q), u = cro(d, n), top = add3(c.p, n, WRAP.r + PALM, d, .078, u, .034), k = this.pull; return add2(add(top, u, .062 - .088 * k), this.way(.034 + .022 * k, 0, .018 + .012 * k), 1, UPW, 0); }
  /** the numbers of this moment, then trunk, head and hands. p: the pose; root: where the rider sits, in the body's own space */
  move(p, root, log, o) {
    const R = this.rider, J = R.J, G = R.goal; this.root.copy(root); qof(root); this.rq.setFromRotationMatrix(root); this.hq.copy(J.qh); this.place(log, o);
    const l = this.mouth, m = add(J.head, turned(v3(l.x, l.y, l.z), J.qh), 1); if (this.fresh || m.distanceToSquared(this.was) > .01) this.was.copy(m); this.fresh = false; this.lips.copy(add2(m, m, 1, this.was, -1)); this.was.copy(m);       // the head of the last picture, moved on by as much as it moved before
    if (!this.what) return; const t = this.t, P = PLAN[this.what], w = 1 - soft(P.end[0], P.end[1], t), n = this.vals, s = this.slipT, dt = this.dt || 1 / 60;
    for (let i = 0; i < 7; i++) { const c = BODY[i], x = read(P[c], t + (i === 3 ? .10 : i === 4 ? .06 : 0)); if (this.leapt) this.off[i] -= x; const y = s < .8 ? x + after(this.off[i], this.offV[i], s) : x; this.vel[i] = (y - n[i]) / dt; n[i] = y; }
    p.pelvis[1] += n[0]; p.chest[1] += n[1]; p.chest[0] += n[2]; p.gaze[0] += n[3]; p.gaze[1] += n[4]; this.open = clamp(n[5]); this.smile = clamp(n[6]); { const g = log?.gaze; if (g?.k > 0) { const need = min(1, max(abs(n[3]), abs(n[4])) / 30) * this.busy * g.k; p.gaze[0] -= clamp(g.head, -46, 46) * need; p.gaze[1] -= g.nod * .6 * need; } }   // the player turns the head (log.js), except while the eyes are needed
    this[this.what + '_'](p, t);
    this.hand(P.right, 1, t, dt); this.hand(P.left, 0, t, dt); this.leapt = false; for (let i = 0; i < 2; i++) { const g = G[i], f = this.now[i]; g.w = w; g.p.copy(f.p); if (w < 1 && w > 1e-6) g.p.y += P.end[i ? 2 : 3] * sin(w ** .6 * PI) / w; g.d.set(0, 0, 1).applyQuaternion(f.q); g.n.set(0, 1, 0).applyQuaternion(f.q); p.curl[i] = lerp(p.curl[i], f.curl, w); p.elbow[i] = lerp(p.elbow[i], f.elbow, w); p.hold[i] = 0; p.hug[i] = 0; }
  }
  /** where hand i is now: what the plan says, and after a jump on a soft way there */
  hand(legs, i, t, dt) {
    const o = this.now[i], v = this.handV[i], x = o.p.x, y = o.p.y, z = o.p.z, s = this.slipT; this.goes(legs, i, t); const f = this.old[i], g = this.gap[i]; if (this.leapt) { g.copy(f.p).sub(o.p); this.pushed[i].copy(v); }
    if (s < .8) { const u = this.pushed[i], k = (1 + SLIP * s) * Math.exp(-SLIP * s); o.p.x += after(g.x, u.x, s); o.p.y += after(g.y, u.y, s); o.p.z += after(g.z, u.z, s); o.q.slerp(f.q, k); o.curl = lerp(o.curl, f.curl, k); o.elbow = lerp(o.elbow, f.elbow, k); } v.set((o.p.x - x) / dt, (o.p.y - y) / dt, (o.p.z - z) / dt); if (v.length() > 2) v.setLength(2);
  }
  /** the plan: at a place, or on its way from one to the next */
  goes(legs, i, t) {
    let k = legs.length - 1; while (k >= 0 && t < legs[k][0]) k--; const o = this.now[i]; if (k < 0) return AT.start(this, o, i); const [a, b, name, up, out, ahead = 0] = legs[k], x = soft(a, b, t); if (x >= 1) return AT[name](this, o, i);
    const A = this.A, B = this.B; AT[k ? legs[k - 1][2] : 'start'](this, A, i); AT[name](this, B, i); const h = sin((k ? x : x ** .55) * PI), side = i ? -1 : 1; o.p.copy(A.p).lerp(B.p, x); o.p.add(this.way(side * out * h, up * h, ahead * h)); o.q.slerpQuaternions(A.q, B.q, x); o.elbow = lerp(A.elbow, B.elbow, x); o.curl = lerp(A.curl, B.curl, x) - (this.opens(i, name, b) ? .26 * bell(t, a, lerp(a, b, .55), lerp(a, b, .85), b + .10) : 0);
  }
  /** a hand opens on its way to something it is going to take */
  opens(i, name, b) { return i ? (name === 'can' || name === 'food') && b < 2 : name === 'foil'; }

  drink_(p, t) { this.tilt = 26 + 12 * ss(2.45, 2.75, t) + 10 * ss(2.85, 3.2, t) - 22 * ss(3.42, 3.75, t); for (const a of GULPS) { const k = hump(t, a, a + .34); p.gaze[1] -= 1.8 * k; p.chest[1] += 1.2 * k; p.breath[0] += .003 * k; } p.breath[0] += .012 * bell(t, 4.5, 5.0, 5.15, 5.7); p.chest[2] += 2.5 * bell(t, 1.2, 1.8, 2.0, 2.6); p.gaze[2] += 5 * bell(t, 4.2, 4.7, 5.2, 5.7); p.gaze[1] -= 5 * hump(t, 1.90, 2.25); }
  snack_(p, t) {
    if (this.late) return; const k = this.pull = t < PEELS[0][1] + .02 ? soft(...PEELS[0], t) * .62 : t < PEELS[1][0] ? lerp(.62, .34, soft(PEELS[0][1] + .02, PEELS[1][0], t)) : lerp(.34, 1, soft(...PEELS[1], t)); this.foiled = max(this.rests.foil, .5 * soft(...PEELS[0], t), .5 + .5 * soft(...PEELS[1], t) - (t < PEELS[1][0] ? .5 : 0)); this.bites = max(this.bites, t > BITES[1] ? 2 : t > BITES[0] ? 1 : 0); this.deep = .012; this.rub = .5 - .5 * cos(clamp((t - 10.15) / .22, 0, 4) * PI); if (k < 0) return;
    for (const b of BITES) { const near = t - b; if (near > -.8 && near < 1.2) { this.open = max(this.open, .95 * bell(near, -.46, -.22, -.10, .06)); const tug = hump(t, b - .04, b + .22); p.gaze[1] += 3.5 * tug; p.chest[1] -= 2 * tug; if (near >= 0) this.deep = lerp(.012, -.030, ss(0, .20, near)) - (this.bites && near < 1.2 ? 0 : 0); } }
    const chew = bell(t, 4.15, 4.4, 6.0, 6.6) + bell(t, 7.72, 8.0, 9.6, 10.2); if (chew) { const c = .5 + .5 * sin(t * 2 * PI * 1.55); this.open = max(this.open, chew * (.05 + .16 * c)); p.gaze[1] += chew * .8 * c; } p.gaze[1] -= 7 * (hump(t, 5.15, 5.62) + .8 * hump(t, 5.66, 6.1)); p.gaze[2] += 4 * bell(t, 5.0, 5.4, 6.0, 6.5);
  }
  /** where the wood is: told by the game from the first moment, else where the rider sits */
  place(log, o) { this.wood = woodOf(log); if (log?.name === 'bus') return; /* the bus waits: nobody unpacks on the road */ const at = log?.place; if (at && o) { const dx = at.x - o.x, dz = at.z - o.z; this.seat.makeRotationY(o.th - at.th).setPosition(dx * o.fz - dz * o.fx, at.y - o.y, dx * o.fx + dz * o.fz); this.seat.multiply(mt(0, 0, -.42)); this.laid = 1; } else if (this.sat > -.15 && !this.laid) { this.seat.copy(this.root).multiply(mt(0, log?.seat ?? .5, -.42)); this.laid = 1; } }

  /** after the pose: every thing to its place, and the numbers for the game. m: the body's own space in the world */
  carry(m) {
    if (!this.laid) return; this.shown = true; this.hq.copy(this.rider.J.qh); const T = this.told, w = this.what, t = this.t, K = this.keep, put = this.kit;
    // the can
    { const at = CANM.makeTranslation(0, 0, 0); this.stand(at, this.canAt(), UPW, this.way(.93, 0, .36), -1, CAN.h / 2); if (w === 'drink') { const k = ss(.93, 1.05, t) * (1 - ss(6.50, 6.62, t)); if (k > 0) mixed(at, held(this, 1, CAN.r, .078, -.004 * bell(t, 2.1, 2.7, 3.7, 4.5), CAN.h / 2), k); } put.place('can', K.can.copy(at)); }
    // the burrito
    { const at = FOODM; this.stand(at, this.foodAt(), this.way(.35, 0, .94), v3(0, -1, 0), -1, WRAP.h / 2); let foil = 0, k = 0; if (w === 'snack') { foil = this.foiled; k = this.bites; const h = ss(.88, 1.0, t) * (1 - ss(9.50, 9.62, t)); if (h > 0) mixed(at, held(this, 1, WRAP.r, .078, .034, WRAP.h / 2), h); } else { foil = this.rests.foil; k = this.rests.bites; } put.place('wrap', K.wrap.copy(at)); const fold = m4().copy(at).multiply(mt(0, WRAP.fold, 0)), s = 1 - foil; put.place('cap', s > .02 ? K.cap.copy(fold).multiply(m4().makeScale(1, s, 1)) : K.cap.copy(HIDE)); put.place('cuff', foil > .02 ? K.cuff.copy(fold).multiply(m4().makeScale(lerp(.97, 1, foil), max(.05, foil), lerp(.97, 1, foil))) : K.cuff.copy(HIDE)); for (let i = 0; i < 3; i++) put.place(BITE[i], i === k && foil > .02 ? K[BITE[i]].copy(at) : K[BITE[i]].copy(HIDE)); }
    // what the game needs to know
    if (!this.next) return; T.what = this.next; T.then = this.late ? this.line[0] ?? '' : ''; T.t = w ? t : 0; T.long = PLAN[T.what].long; T.open = w ? this.open : 0; T.smile = w ? this.smile : 0; const l = R_mouth(this), q = moved(l, m), f = turned(v3(0, 0, 1), this.rider.J.qh), g = m.elements, fx = g[0] * f.x + g[4] * f.y + g[8] * f.z, fz = g[2] * f.x + g[6] * f.y + g[10] * f.z; T.mouth.x = q.x; T.mouth.y = q.y; T.mouth.z = q.z; T.mouth.th = atan2(fx, -fz);
    const h = T.what === 'drink' ? moved(v3(0, CAN.h, .012), K.can).applyMatrix4(m) : moved(v3(0, WRAP.top[this.bites], 0), K.wrap).applyMatrix4(m); T.hand.x = h.x; T.hand.y = h.y; T.hand.z = h.z;
  }
  /** a thing as it stands or lies by itself, turned the way the hand will find it */
  stand(to, c, u, n, s, half) { n = square(n, u); const d = cro(u, n), k = -s * s; to.makeBasis(v3(k * d.x, k * d.y, k * d.z), u, v3(-n.x, -n.y, -n.z)).setPosition(add(c, u, -half)); return to; }
}
const GULPS = [2.66, 3.10], BITE = ['bite0', 'bite1', 'bite2'], CANM = new THREE.Matrix4(), FOODM = new THREE.Matrix4();
const R_mouth = T => { const l = T.mouth, J = T.rider.J; return add(J.head, turned(v3(l.x, l.y, l.z), J.qh), 1); };
/** a turns into b by the share k: only for the short moment in which a hand closes or opens, when both are nearly the same */
const mixed = (a, b, k) => { if (k >= 1) return a.copy(b); if (k <= 0) return a; const p = v3(0, 0, 0).setFromMatrixPosition(a).lerp(v3(0, 0, 0).setFromMatrixPosition(b), k), q = qmix(qof(a), qof(b), k); return a.makeRotationFromQuaternion(q).setPosition(p); };
/** a board or a bike that has the things in its own mesh */
export const laden = Board => class extends Board { done() { things(this); super.done(); } };
export {CAN, WRAP, PLAN, soft, hump, bell};
