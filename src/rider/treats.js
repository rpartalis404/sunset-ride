// BREAKS ON THE LOG: a drink, a smoke, a snack. Everything about them is in this file: the things (stiff parts in the mesh of the board or the bike, so there is no new mesh and no new program),
// where both hands go and when, what trunk, head and mouth do meanwhile, and the numbers from which the game draws smoke, ember and flame.
//   body.treat('drink' | 'smoke' | 'snack' | 'all')     'all': one after the other with pauses. Asked for while another one runs: that one is put away at once, quickly but not hastily. The same once more: the next sip, drag or bite
//   body.treating = null | {what, t, long, then: what comes next while this is put away, leaps: how often t has jumped, mouth: {x, y, z, th}, hand: {x, y, z}, fire: {x, y, z}, ember, puff, flame, lit, open, smile}     meters of the world; one lasting object, new numbers in every picture
//   hand: the glowing tip, the mouth of the can, the top of the burrito. fire: the top of the lighter. lit: the tip smokes by itself. open, smile: what the mouth does (the face itself belongs to kit.js)
import * as THREE from 'three/webgpu';
import {look, turn, rod, pipe, curve, read, METAL, V, RAD, clamp, v3, m4, mt, moved, turned, add, add2, add3, dot, cro, unit, qof, qmix} from './kit.js';
import {ss, lerp} from '../shared/frame.js';
import {woodOf, FLAT} from './log.js';
const {sin, cos, abs, min, max, PI, sqrt, atan2, hypot} = Math, TAU = PI * 2;
/** from rest to rest without any jerk, as a hand moves */
const soft = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); }, hump = (t, a, b) => t > a && t < b ? sin((t - a) / (b - a) * PI) ** 2 : 0, bell = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));

// ---- the things. Each stands on its own origin, y is its long axis
const CAN = {r: .033, h: .122}, ROLL = .070, LIGHT = .076, TIN = {r: .026, h: .013}, WRAP = {r: .031, h: .155, fold: .078, top: [.148, .124, .099]};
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
  // hand-rolled: thinner at the mouth, a little bent and never quite round. Its burning end is a part of its own, so it can wander as the paper gets shorter
  { const paper = look(0xf3ecdc, {rough: .95}); ride.add('roll', pipe([[0, 0, 0, .0027], [.0006, .022, .0004, .0031], [-.0005, .046, .0007, .0037], [.0004, ROLL, 0, .0042]], 10), 9, paper); ride.add('ash', pipe([[0, -.0012, 0, .0043], [.0002, .0026, .0001, .0041], [-.0003, .0058, .0003, .0028]], 6), 8, look(0x4a4340, {rough: 1, two: 0x9a938c, paint: (x, y, z) => rough(atan2(x, z), y * 300) * .002})); }
  // a plain lighter: a slim box with a metal head and a small wheel
  { const box = (rows, l) => ride.add('lighter', [rows.length + 2, (i, th) => { let [y, a, b] = rows[clamp(i - 1, 0, rows.length - 1)]; if (!i || i > rows.length) a = b = 1e-4; const c = cos(th), s = sin(th); return [Math.sign(s) * abs(s) ** .45 * a, y, Math.sign(c) * abs(c) ** .45 * b]; }], 20, l); box([[0, .0112, .0052], [.0015, .0122, .0062], [.0560, .0122, .0062], [.0575, .0116, .0056]], look(0xd9a441, {rough: .25})); box([[.0575, .0112, .0052], [.0700, .0112, .0052], [LIGHT, .0050, .0046]], METAL); ride.add('lighter', rod(V(.0065, .0700, -.0042), V(.0065, .0700, .0042), .0052), 10, look(0x3a3c40, {rough: .5, metal: .8})); }
  // the small round tin and its lid (hinged at the back)
  { const steel = look(0xa9a79c, {rough: .42, metal: .9}), inside = look(0x5c564c, {rough: .8}); put('tin', [[.0004, 1e-4], [0, .0230], [.0012, .0256], [.0020, TIN.r], [.0095, TIN.r], [.0095, .0250], [.0022, .0246, inside], [.0020, .0120, inside], [.0020, 1e-4, inside]], 30, steel); const lid = look(0x7d3f2c, {rough: .4, metal: .3, two: 0xb78a4c, paint: (x, y, z) => .0010 - abs(hypot(x, z) - .0185)}); put('lid', [[-.0002, 1e-4, inside], [-.0002, .0248, inside], [-.0030, .0262, lid], [-.0030, .0270, lid], [.0020, .0270, lid], [.0036, .0256, lid], [.0036, .0205, lid], [.0036, .0165, lid], [.0038, .0080, lid], [.0038, 1e-4, lid]], 30, lid); }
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
/** how far the skin of this very head (face, hair, helmet or hood) reaches in the direction d, close to the line through p. So can, roll and burrito find the mouth of every rider and the roll lies on the hair, not in it or beside it */
const reaches = (rider, p, d, near) => { const K = rider.kit.parts, A = rider.skin.V, v = V(), h = V(); let most = 0; for (let k = 0; k < A.length; k += 12) if (A[k + 3] < .5 && (A[k + 7] === K.head || A[k + 7] === K.hair)) { const s = v.set(A[k], A[k + 1], A[k + 2]).dot(d); if (s > most && h.copy(v).addScaledVector(d, -s).distanceTo(p) < near) most = s; } return most; };
const aim = (q, n, d) => { const x = cro(n, d); return q.setFromRotationMatrix(m4().makeBasis(x, n, d)); }, square = (n, u) => unit(add(n, u, -dot(n, u)));
/** s: 1 the left hand, -1 the right one. The hand around something long: c its middle, u its long axis (toward the thumb), n from the palm to it, r how thick; along: how far from the wrist it lies, up: how much its middle is above the middle of the hand */
const grip = (o, s, c, u, n, r, along = .078, up = 0) => { n = square(n, u); const d = cro(u, n); if (s < 0) { d.x = -d.x; d.y = -d.y; d.z = -d.z; } o.p.copy(add3(c, n, -(r + PALM), d, -along, u, -up)); aim(o.q, n, d); return o; };
/** the same backwards: where a thing is that lies like this in the real hand. Its own x looks back to the wrist, z to the palm */
const held = (T, i, r, along = .078, up = 0, half = 0) => { const s = i ? -1 : 1, a = T.rider.arm[i], n = a.palm, d = a.dir, u = cro(n, d); if (s < 0) { u.x = -u.x; u.y = -u.y; u.z = -u.z; } const c = add3(T.rider.J.wrist[i], n, r + PALM, d, along, u, up - half); return m4().makeBasis(v3(-s * d.x, -s * d.y, -s * d.z), u, v3(-n.x, -n.y, -n.z)).setPosition(c); };
/** an open hand: wrist, fingers, palm */
const flat = (o, p, d, n, curl, elbow = 0) => { d = unit(d); o.p.copy(p); aim(o.q, square(n, d), d); o.curl = curl; o.elbow = elbow; return o; };
/** between index and middle finger: m the mouth end, q from there to the tip, d where the fingers point. The tip looks out of the back of the hand */
const NIP = {along: .131, deep: .021, up: .022, from: .028}, nip = (o, m, q, d) => { d = square(d, q); const n = v3(-q.x, -q.y, -q.z), a = cro(d, n), g = add(m, q, NIP.from); o.p.copy(add3(g, d, -NIP.along, n, -NIP.deep, a, -NIP.up)); aim(o.q, n, d); return o; };
/** the side of the thumb */
const thumb = (s, n, d) => s > 0 ? cro(n, d) : cro(d, n);
/** PINCH: a thin thing between the tips of thumb and index finger, hand nearly closed (1.15); it lies across the fingers, its mouth end on the thumb's side. TIPS: in the tips of longer fingers (.70), in line with them. Measured with the hand of kit.js: how far from the wrist along the fingers, to the palm's side, to the thumb's side */
const PINCH = {along: .057, deep: .072, up: .036, curl: 1.15, n: .53, a: .85, from: .046}, TIPS = {along: .085, deep: .061, up: .040, curl: .70, from: .012, d: .93, n: .368};
/** the wrist of a hand whose finger tips are at c */
const reach = (o, s, c, k, d, n, curl, elbow) => { d = unit(d); n = square(n, d); o.p.copy(add3(c, d, -k.along, n, -k.deep, thumb(s, n, d), -k.up)); aim(o.q, n, d); o.curl = curl; o.elbow = elbow; return o; };
/** the right hand holds a roll whose mouth end is m and whose tip points along q; up: where the fingers point */
const pinch = (o, m, q, up, elbow) => { const k = PINCH, d = square(up, q), e = cro(d, q); return reach(o, -1, add(m, q, k.from), k, d, add2(v3(0, 0, 0), q, -k.n, e, k.a), k.curl, elbow); };
const OPEN = {along: .112, deep: .026};   // OPEN: something flat on the open palm

// ---- the places a hand goes to. T: the treats, o: the frame to fill. All of them follow the body: the mouth and the knees move
const AT = {
  start(T, o, i) { const f = T.first[i]; o.p.copy(f.p); o.q.copy(f.q); o.curl = f.curl; o.elbow = f.elbow; },
  lap(T, o, i) { const s = i ? -1 : 1; flat(o, T.thigh(i, -s * .012, .106, .138), T.along(i, -s * .24, .077, .959), T.along(i, s * .10, -.974, .049), i ? .24 : .20, .03); },
  // drink
  can(T, o) { grip(o, -1, T.canAt(), UPW, T.way(.93, 0, .36), CAN.r); o.curl = .50; o.elbow = -.05; },
  sun(T, o) { grip(o, -1, T.by(-.165, 1.045, .075), T.way(.06, .985, .16), T.way(.88, 0, -.47), CAN.r); o.curl = .50; o.elbow = .12; },
  sip(T, o) { const a = T.tilt * RAD, u = T.head(.10, cos(a), -sin(a)), e = T.head(0, -sin(a), -cos(a)), x = T.head(1, 0, 0), low = add2(T.lips, T.head(0, 1, 0), -.0065, T.head(0, 0, 1), -.0030); unit(u); grip(o, -1, add2(low, u, -CAN.h / 2, e, -.0262), u, add2(v3(0, 0, 0), x, .64, e, .77), CAN.r, .078, -.004); o.curl = .50; o.elbow = .30 + .004 * T.tilt; },
  knee(T, o) { grip(o, -1, T.thigh(1, .010, .113, .098), T.way(.03, 1, .03), T.way(.96, 0, -.28), CAN.r); o.curl = .50; o.elbow = -.05; },
  // smoke
  ear(T, o) { pinch(o, T.earAt(), T.behind(), T.head(.22, .94, -.10), .10); },
  set(T, o) { pinch(o, add(T.lips, T.head(0, 0, 1), -.006), unit(T.head(-.02, -.10, .995)), T.head(.34, .93, -.10), .02); },
  shield(T, o) { const c = add(T.lips, T.head(-.022, -.026, .128), 1), n = T.head(.42, .02, -.90), d = unit(T.head(.74, .60, .28)); flat(o, add2(c, d, -.088, n, -PALM), d, n, .36, .06); },
  pocket(T, o) { if (T.wet) { const d = T.out(), n = v3(0, -1, 0); if (T.t < 10) { grip(o, 1, T.lightAt(), cro(n, d), n, .012, .062, .030); o.curl = .70; } else flat(o, add2(T.tinOn(), d, -OPEN.along, n, -OPEN.deep), d, n, .42); o.elbow = .04; return; }
    flat(o, T.by(.282, .665, -.335), T.way(-.10, -.62, -.77), T.way(-1, 0, .13), .62, .12); },
  fire(T, o) { const u = unit(T.head(-.05, 1, -.10)), top = add(T.lips, T.head(0, -.037, .066), 1); grip(o, 1, add(top, u, -LIGHT / 2), u, T.head(-.84, 0, -.54), .012, .062, .030); o.curl = .82; o.elbow = .06; },
  puff(T, o) { nip(o, add(T.lips, T.head(0, 0, 1), -.006), unit(T.head(-.10, -.10, .99)), T.head(.40, .90, .1)); o.curl = .20; o.elbow = .02; },
  low(T, o) { flat(o, T.thigh(1, .006, .112, .113), T.along(1, .24, .036, .955), T.along(1, .40, -.904, .038), .22, -.02); },
  belly(T, o) { const d = unit(T.way(-.86, .10, .50)), n = square(T.way(-.10, 1, -.16), d); flat(o, add2(T.tinAt(), d, -OPEN.along, n, -OPEN.deep), d, n, .30, .02); },
  stub(T, o) { const k = T.press, u = unit(T.way(.42, -.80, .42)), tip = add2(T.tinAt(), UPW, .003 + .026 * (1 - k), T.way(-.004, 0, .004), 1), n = T.way(.86, .34, -.30); const b = square(n, u), d = unit(add2(v3(0, 0, 0), u, TIPS.d, b, -TIPS.n)), m = unit(add2(v3(0, 0, 0), u, TIPS.n, b, TIPS.d)), g = add(tip, u, -(T.length() - TIPS.from)); reach(o, -1, g, TIPS, d, m, TIPS.curl, .12); },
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
  smoke: {long: 17.4, right: [[.12, .92, 'ear', .15, .07], [1.08, 1.72, 'set', .01, .035, .05], [1.95, 2.35, 'shield', 0, .02], [3.45, 3.85, 'puff', -.01, .02], [3.95, 4.85, 'low', 0, .04], [6.0, 6.85, 'puff', .01, .04], [8.05, 8.95, 'low', 0, .05], [11.2, 12.0, 'puff', .01, .03], [12.75, 13.5, 'low', 0, .04], [14.55, 15.25, 'stub', .06, .04]], left: [[.15, .95, 'lap', .07, .02], [1.05, 1.65, 'pocket', .05, .06], [1.80, 2.38, 'fire', .02, .04], [3.45, 4.15, 'pocket', .01, .05], [4.30, 4.95, 'lap', .05, .06], [13.45, 14.05, 'pocket', .05, .06], [14.15, 14.80, 'belly', .11, .06], [16.15, 16.80, 'pocket', .10, .07]], end: [16.25, 17.3, .03, .13],
    tip: '0 0, 1.5 1, 2.6 3, 3.6 1, 6.9 -1, 8.2 -5, 10.6 2, 12.4 -3, 14.2 0, 15.2 2, 17 0', bend: '0 0, .9 -5, 1.9 0, 2.6 6, 3.3 4, 4.4 -4, 6.7 -2, 8.0 -13, 8.9 -12, 11 3, 11.9 0, 12.6 -9, 13.2 -8, 14.4 0, 15.2 5, 16.2 4, 17.3 0', twist: '0 0, .9 -5, 1.9 0, 4.6 -3, 6.9 0, 9 -4, 12 0, 13.5 -3, 15.2 1, 17.3 0', turn: '0 0, .5 -16, 1.0 -10, 1.7 0, 4.2 -12, 5.6 -8, 6.7 0, 8.6 0, 9.4 14, 10.8 18, 11.8 0, 13.2 0, 13.6 8, 14.4 10, 15.0 6, 16.0 6, 17.0 0', nod: '0 0, .6 -4, 1.6 -2, 2.4 -17, 3.0 -15, 3.7 -4, 4.5 -14, 5.6 2, 6.7 0, 8.0 5, 8.9 7, 10.6 12, 11.7 0, 12.6 4, 13.3 9, 14.3 9, 14.9 -40, 16.0 -40, 16.8 0', open: '0 0, 1.5 0, 1.7 .22, 2.0 .08, 3.4 .08, 3.8 .3, 4.3 .15, 4.8 0, 6.6 0, 6.8 .15, 8.0 .12, 8.2 0, 8.8 0, 9.1 .45, 10.4 .35, 11.0 .05, 11.8 0, 12.0 .15, 12.6 .1, 12.8 0', smile: '0 0, 4.4 0, 5.0 .4, 6.4 .2, 11.0 .4, 11.8 0, 13.9 0, 14.4 .9, 15.5 .5, 17.3 0'},
  snack: {long: 11.6, right: [[.12, .90, 'food', .23, .06], [1.05, 1.75, 'peel', .06, .05], [3.15, 3.75, 'bite', .01, .03], [4.25, 4.95, 'show', 0, .03], [6.75, 7.30, 'bite', .01, .02], [7.80, 8.35, 'show', 0, .02], [8.80, 9.50, 'food', .06, .06], [9.72, 10.15, 'wipe', .09, .03]], left: [[.10, .90, 'lap', .07, .02], [1.20, 1.80, 'foil', .05, .06], [3.05, 3.65, 'crumbs', -.02, .06], [4.30, 5.0, 'lap', .02, .05], [6.65, 7.25, 'crumbs', .02, .05], [7.95, 8.65, 'lap', .02, .05]], end: [10.70, 11.5, .15, .05],
    tip: '0 0, .7 -2, 1.8 -3, 3.7 5, 4.3 3, 5.2 -4, 7.2 5, 7.8 2, 9 -1, 11.4 0', bend: '0 0, .6 -4, 1.7 -8, 3.2 -2, 3.75 9, 4.15 7, 5.0 -9, 6.4 -10, 7.25 8, 7.75 6, 8.5 -8, 9.4 -5, 11.4 0', twist: '0 0, .7 -16, 1.7 0, 4.5 0, 8.6 0, 9.3 -15, 10.2 0, 11.4 0', turn: '0 0, .42 -62, .85 -56, 1.5 -4, 3.1 -4, 3.7 0, 4.9 0, 5.4 8, 6.0 5, 6.7 0, 8.3 0, 8.9 -56, 9.35 -50, 10.0 -12, 10.7 -6, 11.4 0', nod: '0 0, .45 -36, .85 -34, 1.6 -32, 3.05 -30, 3.6 -9, 4.1 -7, 4.7 -22, 5.2 2, 6.3 3, 6.75 -14, 7.25 -8, 7.7 -7, 8.3 4, 8.9 -34, 9.4 -30, 9.9 -24, 10.6 -18, 11.3 0', open: '0 0', smile: '0 0, 4.6 0, 5.2 .8, 6.3 .7, 6.9 .1, 8.0 .2, 8.8 .8, 11.5 0'},
};
const BODY = ['tip', 'bend', 'twist', 'turn', 'nod', 'open', 'smile']; for (const k in PLAN) for (const c of BODY) { const q = PLAN[k][c]; PLAN[k][c] = line(c === 'turn' || c === 'nod' ? '.11 0' + q.slice(3) : q); }   // the eyes go first: they are read a tenth of a second ahead
/** the smoke: how much paper is left, when the tip glows, when smoke comes out of the mouth. The snack: when it bites, how the foil comes down in two pulls */
const LEFT = line('0 1, 2.6 1, 3.3 .95, 6.8 .90, 8.0 .74, 12.0 .68, 12.7 .56, 14.9 .52, 15.6 .42'), GLOW = line('0 0, 2.65 0, 2.95 .9, 3.35 .85, 3.7 .35, 6.8 .28, 7.1 .9, 7.9 1, 8.15 .4, 11.9 .28, 12.15 .9, 12.6 1, 12.85 .4, 15.0 .28, 15.45 0'), BITES = [3.95, 7.50], PEELS = [[1.90, 2.30], [2.52, 2.94]], TWIST = [15.28, 16.0], DROP = 16.05, SHUT = [16.02, 16.24], FLAME = [2.45, 3.35];

/** when somebody wants something else in the middle of it. back: until then the hands just go the same way back, to `hold`, where the thing is still in its place; open: until then nothing can be left out, it only goes faster; home: here everything begins to go back to its place, `fast` times as fast; free: now the next can begin. more: from, until, where the next sip, drag or bite begins */
const SOON = {drink: {hold: .92, back: .93, open: 0, home: 5.80, free: 6.64, fast: 1.2, more: [[3.75, 6.45, 2.10]]}, smoke: {hold: .90, back: 2.40, open: 4.22, home: 13.45, free: 16.90, fast: 2.2, more: [[4.35, 5.98, 6.0], [8.2, 11.18, 11.2], [12.8, 14.5, 11.2]]}, snack: {hold: .88, back: 1.86, open: 0, home: 8.85, free: 9.64, fast: 1.2, more: [[4.35, 6.70, 6.72], [7.85, 9.45, 6.72]]}};
const SLIP = 14, after = (d, v, s) => (d + (v + SLIP * d) * s) * Math.exp(-SLIP * s);   // what is left s seconds after a jump of d with the speed v
export class Treats {
  constructor(figure) {
    this.figure = figure; this.kit = figure.board.kit; this.first = [new Frame(), new Frame()]; this.A = new Frame(); this.B = new Frame(); this.now = [new Frame(), new Frame()]; this.line = []; this.seat = new THREE.Matrix4(); this.root = new THREE.Matrix4(); this.rq = new THREE.Quaternion(); this.lips = V(); this.was = V(); this.hq = new THREE.Quaternion(); this.keep = {};
    for (const n of ['can', 'roll', 'ash', 'lighter', 'tin', 'lid', 'wrap', 'cap', 'cuff', 'bite0', 'bite1', 'bite2']) this.keep[n] = new THREE.Matrix4(); this.vals = new Float64Array(7); this.vel = new Float64Array(7); this.off = new Float64Array(7); this.offV = new Float64Array(7); this.old = [new Frame(), new Frame()]; this.handV = [V(), V()]; this.gap = [V(), V()]; this.pushed = [V(), V()]; this.told = {what: '', t: 0, long: 0, then: '', leaps: 0, mouth: {x: 0, y: 0, z: 0, th: 0}, hand: {x: 0, y: 0, z: 0}, fire: {x: 0, y: 0, z: 0}, ember: 0, puff: 0, flame: 0, lit: 0, open: 0, smile: 0}; for (const n in this.keep) this.kit.place(n, HIDE);
    this.mouth = V(0, -.066, .115); this.ear = V(-.132, .014, -.018); this.fits = null; this.wood = FLAT; this.reset();
  }
  /** the rider of this moment: the game may put on another one */
  get rider() { return this.figure.rider; }
  /** once for each rider, as soon as the head has been drawn: where the lips are (J.mouth of the kit), and where the roll waits: behind the right ear, or (wetsuit) under the edge of the hood at the temple, like a pencil. Both from the middle of the head, in meters */
  fit() {
    const R = this.rider, F = R.skin.F, o = R.skin.oM + R.kit.parts.head * 12, s = hypot(F[o], F[o + 4], F[o + 8]), side = V(-1); this.wet = R.wet; if (!s) return; this.fits = R;
    this.mouth.copy(R.J.mouth).sub(R.J.head).applyQuaternion(this.hq.copy(R.J.qh).conjugate());
    if (R.earAt) this.ear.copy(R.earAt); else if (this.wet) this.ear.set(.002 - reaches(R, V(0, .018, .074), side, .008), .018, .076).multiplyScalar(s); else this.ear.set(-max(...[-.044, -.016, .012].map(z => reaches(R, V(0, .012, z), side, .011))) - .005, .010, -.016).multiplyScalar(s);
  }
  reset() { this.what = ''; this.t = this.from = this.q = 0; this.wait = 0; this.busy = this.busyV = 0; this.line.length = 0; this.laid = 0; this.rests = {foil: 0, bites: 0}; this.smoked = false; this.fresh = true; this.tilt = 30; this.press = 0; this.bites = this.foiled = 0; this.deep = .010; this.rub = 0; this.pull = 0; this.late = 0; this.second = this.again = false; this.slipT = 9; this.leapt = false; this.len = this.low = this.grown = 1; this.vals.fill(0); this.vel.fill(0); for (const g of this.rider.goal) g.w = 0; if (this.shown) for (const n in this.keep) this.kit.place(n, HIDE); this.shown = false; }
  ask(what) {
    if (what === 'all') this.line.push('drink', 'smoke', 'snack'); else if (!PLAN[what]) return;
    else if (this.what === what && !this.late) { this.line.length = 0; const L = SOON[what].more, q = L.find(([a, b]) => this.t >= a && this.t < b); if (q) { this.jump(q[2]); if (what === 'smoke') this.low = max(.30, this.low - .05); } else if (this.t >= L[0][0]) this.line.push(what); else this.again = true; }   // once more; asked for before the first one, it follows right after that
    else { this.line.length = 0; this.line.push(what); this.wait = 0; this.again = false; this.hurry(); }
    if (!this.what && this.line.length) { const T = this.told; T.what = this.line[0]; T.t = T.ember = T.puff = T.flame = T.open = T.smile = T.lit = 0; T.long = PLAN[T.what].long; }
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
      if (this.late < 0 && this.t <= Q.hold) this.over(false); else if (this.t >= P.long || this.line.length && this.t >= Q.free) this.over(true); if (this.what === 'smoke') { this.low = min(this.low, read(LEFT, this.t)); this.len += (this.low - this.len) * (1 - 2 ** (-dt / .09)); this.grown = min(1, this.grown + dt / .3); }
    }
    const P = PLAN[this.what], to = P ? soft(0, .7, this.t) * (1 - soft(P.end[0], P.end[1], this.t)) : 0; { const w = 16.8, e = Math.exp(-w * dt), d = this.busy - to, j = this.busyV + w * d; this.busy = to + (d + j * dt) * e; this.busyV = (this.busyV - j * w * dt) * e; if (!P && this.busy < 1e-4) this.busy = this.busyV = 0; } return this.busy;
  }
  /** it is done and everything is in its place (or, done false: nothing had been taken yet). The next one begins in the same breath */
  over(done) {
    const w = this.what; if (w === 'snack' && done) { this.rests.foil = this.foiled; this.rests.bites = this.bites; } if (w === 'smoke' && done) this.smoked = true; this.what = ''; this.late = 0; this.second = false;
    if (this.line.length) this.begin(this.line.shift(), true); else { this.wait = 3.2; this.vals.fill(0); this.vel.fill(0); for (const g of this.rider.goal) g.w = 0; }
  }
  begin(what, on = false) {
    this.what = what; this.t = 0; this.late = 0; this.second = false; this.bites = this.foiled = 0; if (what === 'snack') { this.bites = this.rests.bites; this.second = this.rests.foil > .9; } if (what === 'smoke') { this.grown = this.smoked ? 0 : 1; this.smoked = false; this.len = this.low = 1; } const R = this.rider, P = this.figure.P;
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
  tinAt() { return this.by(.040, .735, .040); }
  earAt() { const e = this.ear; return add2(this.rider.J.head, this.head(e.x, e.y, e.z), 1, this.behind(), -ROLL / 2); }
  behind() { return unit(this.wet ? this.head(.10, .18, .978) : this.head(-.22, -.17, .960)); }
  /** a wetsuit has no pockets: lighter and tin wait on the wood, on the left. The tin lies on its lid, so that a hand from above has it the right way up once the palm turns */
  lightAt() { return this.on(.315, this.wood.lighter + .0065, .045); }
  tinOn() { return this.on(.375, this.wood.tin + .0168, -.030); }
  out() { return this.way(.8, 0, .6); }
  foilAt() { const c = this.now[1], d = turned(v3(0, 0, 1), c.q), n = turned(v3(0, 1, 0), c.q), u = cro(d, n), top = add3(c.p, n, WRAP.r + PALM, d, .078, u, .034), k = this.pull; return add2(add(top, u, .062 - .088 * k), this.way(.034 + .022 * k, 0, .018 + .012 * k), 1, UPW, 0); }
  length() { return ROLL * (this.what === 'smoke' ? this.len : 1); }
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
  opens(i, name, b) { return i ? name === 'can' && b < 2 || name === 'food' && b < 2 || name === 'puff' && b < 4 : name === 'pocket' && b !== 4.15 && b !== 16.80 || name === 'foil'; }

  drink_(p, t) { this.tilt = 26 + 12 * ss(2.45, 2.75, t) + 10 * ss(2.85, 3.2, t) - 22 * ss(3.42, 3.75, t); for (const a of GULPS) { const k = hump(t, a, a + .34); p.gaze[1] -= 1.8 * k; p.chest[1] += 1.2 * k; p.breath[0] += .003 * k; } p.breath[0] += .012 * bell(t, 4.5, 5.0, 5.15, 5.7); p.chest[2] += 2.5 * bell(t, 1.2, 1.8, 2.0, 2.6); p.gaze[2] += 5 * bell(t, 4.2, 4.7, 5.2, 5.7); p.gaze[1] -= 5 * hump(t, 1.90, 2.25); }
  smoke_(p, t) {
    this.press = bell(t, TWIST[0], TWIST[0] + .16, TWIST[1] - .1, TWIST[1] + .04); p.breath[0] += .013 * bell(t, 6.9, 7.9, 8.7, 9.8) + .010 * bell(t, 12.0, 12.6, 13.1, 13.9) + .006 * bell(t, 3.0, 3.4, 3.7, 4.2); for (const a of RINGS) { const k = this.late ? 0 : hump(t, a, a + .24); this.open = max(this.open, .55 * k); p.gaze[1] -= 3 * k; p.hip[2] += .004 * k; p.chest[1] += 1.5 * k; }
    p.gaze[2] += 7 * bell(t, 13.9, 14.3, 14.6, 15.0) - 4 * bell(t, 8.6, 9.4, 10.4, 11.2);
  }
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
    // the smoke, the lighter, the tin
    let lit = 0, tip = null; const own = this.wet; if (own) { const n = v3(0, -1, 0), d = this.out(); K.lighter.makeBasis(v3(-d.x, -d.y, -d.z), cro(n, d), v3(0, 1, 0)).setPosition(add(this.lightAt(), cro(n, d), -LIGHT / 2)); K.tin.makeBasis(cro(n, d), n, d).setPosition(this.tinOn()); }
    if (w === 'smoke') {
      const at = ROLLM, L = this.length(), J = this.rider.J; const ear = v3(0, 0, 0).copy(this.earAt()), lips = add(R_mouth(this), this.head(0, 0, 1), -.006), out = unit(this.head(-.02, -.10, .995)); stick(at, ear, this.behind(), this.head(1, 0, 0));
      if (t > .90 && t < DROP) { const a = this.rider.arm[1], n = a.palm, d = a.dir, u = cro(d, n), W = J.wrist[1];
        if (t < 1.80) { const k = PINCH, q = unit(add2(v3(0, 0, 0), n, -k.n, u, -k.a)); stick(TMP, add(add3(W, d, k.along, n, k.deep, u, k.up), q, -k.from), q, d); mixed(at, TMP, ss(.90, .98, t)); }                                                            // from behind the ear, in the tips of the fingers
        if (t > 1.70 && t < 3.95) { stick(TMP, lips, out, this.head(1, 0, 0)); mixed(at, TMP, ss(1.70, 1.80, t)); }                                                                       // it hangs between the lips
        if (t >= 3.82) { const x = ss(14.60, 15.1, t), g1 = add3(W, d, NIP.along, n, NIP.deep, u, NIP.up), q1 = v3(-n.x, -n.y, -n.z), g2 = add3(W, d, TIPS.along, n, TIPS.deep, u, TIPS.up), q2 = unit(add2(v3(0, 0, 0), d, TIPS.d, n, TIPS.n)), q = unit(add2(v3(0, 0, 0), q1, 1 - x, q2, x)), g = add2(v3(0, 0, 0), g1, 1 - x, g2, x); stick(TMP, add(g, q, -lerp(NIP.from, TIPS.from, x)), q, d); mixed(at, TMP, ss(3.82, 3.95, t)); } }
      const c = this.rider.arm[0], tin = onPalm(c, J.wrist[0]), inTin = t > 13.98 && t < 16.88; if (t >= DROP) at.copy(tin).multiply(mt(-.004, .0055, -.014)).multiply(m4().makeRotationX(PI / 2 - .05));
      put.place('roll', t < 16.30 ? K.roll.copy(at).multiply(m4().makeScale(1, L / ROLL * max(.02, ss(0, 1, this.grown)), 1)) : K.roll.copy(HIDE)); lit = ss(2.7, 3.0, t) * (1 - ss(15.3, 15.6, t)); put.place('ash', t > 2.75 && t < 16.30 ? K.ash.copy(at).multiply(mt(0, L, 0)) : K.ash.copy(HIDE)); tip = moved(v3(0, L + .004, 0), at);
      const fire = held(this, 0, .012, .062, .030, LIGHT / 2), inHand = t > 1.62 && t < 4.18; put.place('lighter', own ? mixed(K.lighter, fire, ss(1.66, 1.74, t) * (1 - ss(4.10, 4.18, t))) : inHand ? K.lighter.copy(fire) : K.lighter.copy(HIDE)); if (inHand) { const f = moved(v3(0, LIGHT, 0), fire).applyMatrix4(m); T.fire.x = f.x; T.fire.y = f.y; T.fire.z = f.z; }
      if (own) tin.copy(mixed(K.tin, tin, ss(14.02, 14.10, t) * (1 - ss(16.78, 16.86, t)))); put.place('tin', own || inTin ? K.tin.copy(tin) : K.tin.copy(HIDE)); const a = -1.9 * ss(14.35, 14.7, t) * (1 - ss(...SHUT, t)); put.place('lid', own || inTin ? K.lid.copy(tin).multiply(mt(0, .0125, -.026)).multiply(m4().makeRotationX(a)).multiply(mt(0, 0, .026)) : K.lid.copy(HIDE));
    } else { for (const n of SMALL) put.place(n, HIDE); if (own) { put.place('lighter', K.lighter); put.place('tin', K.tin); put.place('lid', K.lid.copy(K.tin).multiply(mt(0, .0125, 0))); } if (!this.smoked) { const at = ROLLM; stick(at, this.earAt(), this.behind(), this.head(1, 0, 0)); put.place('roll', K.roll.copy(at)); } }
    // what the game needs to know
    if (!this.next) return; T.what = this.next; T.then = this.late ? this.line[0] ?? '' : ''; T.t = w ? t : 0; T.long = PLAN[T.what].long; T.open = w ? this.open : 0; T.smile = w ? this.smile : 0; const l = R_mouth(this), q = moved(l, m), f = turned(v3(0, 0, 1), this.rider.J.qh), g = m.elements, fx = g[0] * f.x + g[4] * f.y + g[8] * f.z, fz = g[2] * f.x + g[6] * f.y + g[10] * f.z; T.mouth.x = q.x; T.mouth.y = q.y; T.mouth.z = q.z; T.mouth.th = atan2(fx, -fz);
    const h = tip ? moved(tip, m) : T.what === 'drink' ? moved(v3(0, CAN.h, .012), K.can).applyMatrix4(m) : moved(v3(0, WRAP.top[this.bites], 0), K.wrap).applyMatrix4(m); T.hand.x = h.x; T.hand.y = h.y; T.hand.z = h.z; T.lit = lit; T.ember = w === 'smoke' ? read(GLOW, t) : 0; T.flame = w === 'smoke' ? bell(t, FLAME[0], FLAME[0] + .09, FLAME[1] - .06, FLAME[1]) : 0;
    T.puff = w === 'smoke' && !this.late ? max(.55 * bell(t, 3.95, 4.15, 4.5, 5.0), bell(t, 8.95, 9.3, 10.0, 11.0), .35 * bell(t, 12.85, 13.0, 13.1, 13.3), .8 * max(hump(t, RINGS[0], RINGS[0] + .24), hump(t, RINGS[1], RINGS[1] + .24), hump(t, RINGS[2], RINGS[2] + .24))) : 0;
  }
  /** a thing as it stands or lies by itself, turned the way the hand will find it */
  stand(to, c, u, n, s, half) { n = square(n, u); const d = cro(u, n), k = -s * s; to.makeBasis(v3(k * d.x, k * d.y, k * d.z), u, v3(-n.x, -n.y, -n.z)).setPosition(add(c, u, -half)); return to; }
}
const GULPS = [2.66, 3.10], RINGS = [13.30, 13.68, 14.08], BITE = ['bite0', 'bite1', 'bite2'], SMALL = ['roll', 'ash', 'lighter', 'tin', 'lid'], CANM = new THREE.Matrix4(), FOODM = new THREE.Matrix4(), ROLLM = new THREE.Matrix4(), TMP = new THREE.Matrix4();
const R_mouth = T => { const l = T.mouth, J = T.rider.J; return add(J.head, turned(v3(l.x, l.y, l.z), J.qh), 1); };
/** something thin from m along q; x: any direction beside it */
const stick = (to, m, q, x) => { x = square(x, q); return to.makeBasis(x, q, cro(x, q)).setPosition(m); };
/** something flat on the open palm; its own z looks to the fingertips */
const onPalm = (a, w) => m4().makeBasis(cro(a.palm, a.dir), a.palm, a.dir).setPosition(add2(w, a.dir, OPEN.along, a.palm, OPEN.deep));
/** a turns into b by the share k: only for the short moment in which a hand closes or opens, when both are nearly the same */
const mixed = (a, b, k) => { if (k >= 1) return a.copy(b); if (k <= 0) return a; const p = v3(0, 0, 0).setFromMatrixPosition(a).lerp(v3(0, 0, 0).setFromMatrixPosition(b), k), q = qmix(qof(a), qof(b), k); return a.makeRotationFromQuaternion(q).setPosition(p); };
/** a board or a bike that has the things in its own mesh */
export const laden = Board => class extends Board { done() { things(this); super.done(); } };
export {CAN, ROLL, LIGHT, TIN, WRAP, PLAN, soft, hump, bell};
