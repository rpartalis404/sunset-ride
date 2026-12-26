// What every rider shares, on the board, the bike and the wave: a new pose begins at once while the rest of the old one fades, hands and cloth hang on springs behind the body,
// the eyes go first, something small happens every few seconds, and a wave of the hand. Nothing in here creates anything while riding.
import * as THREE from 'three/webgpu';
import {RAD, V, v3, q4, m4, mm4, mt, mx, my, add, dot, turned, moved, face, clamp, ONE, BONE, X1, Y1, Z1} from './kit.js';
import {dress} from './skin.js';
import {blank, copy, nudge, offset, CH, SIZE, where} from './moves.js';
import {Treats} from './treats.js';
import {ss, lerp, rnd} from '../shared/frame.js';
const {sin, cos, abs, min, max, PI, sqrt, atan2} = Math;
export const near = (x, to, half, dt) => to + (x - to) * 2 ** (-dt / half), wrap = d => ((d + 180) % 360 + 360) % 360 - 180;
/** a hill of height 1 that lasts `long` seconds and comes back every `period` */
export const every = (t, period, long, shift) => { const x = (t + shift) % period; return x < long ? sin(x / long * PI) ** 2 : 0; };

const LAY = [V(), V(), V(), V()];
// ---- springs: a hand or a piece of cloth wants to stay where it is while the body moves on. hz: how fast it swings, damp: how soon it rests, far: never further than this
class Spring { constructor(hz, damp, gain, far) { this.w = hz * 2 * PI; this.damp = damp; this.gain = gain; this.far = far; this.x = V(); this.v = V(); }
  reset() { this.x.set(0, 0, 0); this.v.set(0, 0, 0); }
  /** a: how the place it hangs from accelerates; pull: where wind holds it */
  step(a, pull, dt) { const {x, v, w, gain: g} = this, n = Math.ceil(dt * 240), h = dt / n, k = w * w, c = 2 * this.damp * w; for (let i = 0; i < n; i++) { v.x += (-k * (x.x - pull.x) - c * v.x - g * a.x) * h; v.y += (-k * (x.y - pull.y) - c * v.y - g * a.y) * h; v.z += (-k * (x.z - pull.z) - c * v.z - g * a.z) * h; x.x += v.x * h; x.y += v.y * h; x.z += v.z * h; } const l = sqrt(x.x * x.x + x.y * x.y + x.z * x.z); if (l > this.far) { const s = this.far * (1 + .35 * (1 - this.far / l)) / l; x.multiplyScalar(s); } return x; } }
/** follows a point of the body through the world and knows its smoothed speed and acceleration */
class Track { p = V(); v = V(); a = V(); fresh = true;
  see(q, dt) { if (this.fresh || q.distanceToSquared(this.p) > 4 || dt < .002) { if (this.fresh || dt >= .002) { this.p.copy(q); if (this.fresh) this.v.set(0, 0, 0); this.a.set(0, 0, 0); this.fresh = false; } return; } const vx = (q.x - this.p.x) / dt, vy = (q.y - this.p.y) / dt, vz = (q.z - this.p.z) / dt, f = this.moving ? 1 - 2 ** (-dt / .02) : 0, c = x => clamp(x, -42, 42); this.a.x += (c((vx - this.v.x) / dt) - this.a.x) * f; this.a.y += (c((vy - this.v.y) / dt) - this.a.y) * f; this.a.z += (c((vz - this.v.z) / dt) - this.a.z) * f; this.v.set(vx, vy, vz); this.p.copy(q); this.moving = true; } }

const HALF = new Float64Array(SIZE).fill(.06), ROUND = new Uint8Array(SIZE), CALM = new Uint8Array(SIZE), SHARE = new Uint8Array(SIZE); for (const g of ['ride', 'f0', 'f1']) for (let i = 0; i < 6; i++) { HALF[where(g, i)] = g === 'ride' ? .045 : .072; CALM[where(g, i)] = 1; } for (const g of ['h0', 'h1', 'elbow', 'curl']) for (let i = 0; i < CH[g].length - 1; i++) HALF[where(g, i)] = .095; for (let i = 0; i < 3; i++) HALF[where('chest', i)] = .072;   // the board is there first, then hips, chest, and the hands finish the last move while the next one has begun
for (const g of ['flip', 'whip', 'crank']) { HALF[where(g)] = 0; ROUND[where(g)] = 1; } for (let i = 0; i < 4; i++) HALF[where('over', i)] = 0; ROUND[where('over', 3)] = 1; ROUND[where('ride', 3)] = ROUND[where('pelvis', 0)] = 1;
const RATE = new Float64Array(SIZE); RATE[where('pelvis', 1)] = RATE[where('pelvis', 2)] = 330; RATE[where('chest', 0)] = 400; RATE[where('chest', 1)] = RATE[where('chest', 2)] = 360;   // degrees a second: a back bends and turns no faster than this, whatever comes next (0: no limit). The rest comes a moment later
for (const g of ['hold', 'tuck', 'step', 'hug']) for (let i = 0; i < CH[g].length - 1; i++) SHARE[where(g, i)] = CALM[where(g, i)] = 1;
/** hands from the axes of the ride to those of the trunk (dir 1: x left of the chest, z ahead of it) and back (-1) */
const trunk = (p, dir) => { const a = (p.pelvis[0] + p.chest[0]) * RAD, s = sin(a), c = cos(a); for (let i = 0; i < 2; i++) { const h = p.h[i], x = h[0], z = h[2]; if (dir > 0) { h[0] = x * s + z * c; h[2] = z * s - x * c; } else { h[0] = x * s - z * c; h[2] = x * c + z * s; } } };
const TUCK = [where('tuck', 0), where('tuck', 1)], AIR = [where('air0'), where('air1')];
/** two reasons to be low: the deeper one counts, never the sum */
export const deeper = (a, b) => a <= 0 || b <= 0 ? a + b : sqrt(sqrt(a * a * a * a + b * b * b * b));
/** x stays above lo (or below hi) without a corner in its path */
export const above = (x, lo, k) => { const u = x - lo; return lo + (u + sqrt(u * u + k * k)) / 2; }, below = (x, hi, k) => -above(-x, -hi, k);
/** A number of the ride that now and then jumps (another frame, another heading). What jumps is kept as a difference in place and in speed, and this difference runs out softly. big: the change of its step in one picture that counts as a jump; half: seconds; round: an angle in degrees */
class Hop {
  constructor(big, half, round = false) { this.big = big; this.w = 1.678 / half; this.round = round; this.a = new Float64Array(4); this.fresh = true; this.young = 0; }   // a: last number, its speed, the difference, its speed
  at(x, dt) {
    const a = this.a; if (this.fresh) { a.fill(0); this.fresh = false; this.young = 0; } else {
      let u = x - a[0]; if (this.round) u = wrap(u); const d = u - a[1] * dt, big = this.big * max(1, dt * 60);
      if (this.young < 2 && abs(d) > (this.young ? 4 * big : big)) { a[2] -= d; this.young++; } else { if (this.young) a[3] -= u / dt - a[1]; a[1] = u / dt; this.young = 0; }   // the new speed is known one picture after the jump, or two when it changes by very much
      const w = this.w, e = Math.exp(-w * dt), j = a[3] + w * a[2]; a[2] = (a[2] + j * dt) * e; a[3] = (a[3] - j * w * dt) * e; }
    a[0] = x; return x + a[2];
  }
}
const FEET = ['at0', 'at1'], GRIPS = [V(), V()], INV = new THREE.Matrix4(), DIR = V(), PALM = V();
export class Figure {
  constructor(rider, board) {
    this.rider = rider; this.board = board; this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; this.group.add(rider.mesh, board.mesh); for (const m of [rider.mesh, board.mesh]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; }
    this.P = blank(); this.T = blank(); this.T2 = blank(); this.raw = blank(); this.left = new Float64Array(SIZE); this.leftV = new Float64Array(SIZE); this.rawV = new Float64Array(SIZE); this.last = new Float64Array(SIZE); this.held = new Uint8Array(SIZE); this.root = new THREE.Matrix4(); this.space = new THREE.Matrix4(); this.name = 'roll'; this.high = 0;
    this.hands = [new Spring(1.55, .42, .62, .20), new Spring(1.30, .36, .66, .22)]; this.soft = {hem: V(), hood: V(), cuff: [V(), V()], sleeve: [V(), V()], hair: V()};
    this.cloth = {hem: new Spring(2.3, .20, .34, .075), hood: new Spring(2.0, .17, .40, .085), cuff: [new Spring(3.0, .22, .26, .045), new Spring(2.7, .20, .26, .045)], sleeve: [new Spring(3.4, .25, .20, .030), new Spring(3.1, .25, .20, .030)], hair: new Spring(1.9, .22, 2.4, .75)};
    this.tracks = {chest: new Track(), hip: new Track(), foot: [new Track(), new Track()]}; this.nod = this.nodV = 0; this.sight = {x: 0, y: 0, z: 0, on: false, w: 0}; this.treats = new Treats(this); this.kept = {t: 9, m: new THREE.Matrix4(), p: V(), q: new THREE.Quaternion(), s: V()}; this.begin();
  }
  /** w 0..1: walking. The standing leg gets nearly straight then: the kit keeps a smaller piece of its length soft (kit.js, ik) */
  firmly(w) { this.rider.firm = .05 - .032 * w; }
  begin() { this.firmly(0); this.pull = {slack: 0, by: [0, 0, 0]}; this.id = ''; this.fresh = true; this.slow = 0; this.t = 0; this.left.fill(0); this.leftV.fill(0); this.rawV.fill(0); this.young = false; this.lookV = 0; this.since = 0; this.part = this.partV = 0; this.sideOf = 1; this.idle = {next: 3.5, kind: -1, t: 0, n: 0, w: 0}; this.hail = {t: 9, x: 0, z: 0, side: 0, w: 0, kind: 0}; this.sight.on = false; this.sight.w = 0; this.look = this.neck = 0; this.gazed = false; this.pitch = 0; this.kept.t = 9; this.nod = this.nodV = 0; this.treats.reset(); this.still(); }
  still() { this.rider.fresh = true; for (const h of this.hands) h.reset(); const c = this.cloth; for (const k of [c.hem, c.hood, c.hair, ...c.cuff, ...c.sleeve]) k.reset(); const t = this.tracks; for (const k of [t.chest, t.hip, ...t.foot]) { k.fresh = true; k.moving = false; } }

  /** T: the pose this moment asks for. When its name changes (or other says so), the difference to the old pose is kept, in place and in speed, and fades away: nothing ever starts or stops with a jerk. Result in P */
  fade(id, dt, slow = 0, other = false) {
    this.rider.dt = dt; if (this.fresh) this.rider.fresh = true;
    const a = this.P.flat, b = this.T.flat, r = this.raw.flat, y = this.last, q = this.rawV, l = this.left, v = this.leftV, changed = (id !== this.id || other) && !this.fresh; if (changed) this.slow = max(slow, this.slow); const late = this.slow, young = this.young && !changed; this.slow = max(0, this.slow - dt * .25);
    this.since = changed || this.fresh ? 0 : this.since + dt; trunk(this.T, 1);   // hands travel around the body, never through it: while they fade they are kept as left and ahead of the chest
    for (let i = 0; i < 2; i++) { const to = b[TUCK[i]], from = a[TUCK[i]]; if (to > 0 && from >= .02) continue; for (let c = 0, k = AIR[i]; c < 4; c++, k++) { if (to <= 0) b[k] = a[k]; l[k] = v[k] = q[k] = 0; r[k] = b[k]; } }   // a foot carried by the hips has a place there only while it is carried: it neither comes from there nor goes there
    for (let i = 0; i < SIZE; i++) {
      if (this.fresh) l[i] = v[i] = q[i] = 0; else if (changed) { l[i] += r[i] - b[i]; if (ROUND[i]) l[i] = wrap(l[i]); if (CALM[i]) v[i] = 0; else v[i] += q[i]; q[i] = 0; } else { let u = b[i] - r[i]; if (ROUND[i]) u = wrap(u); q[i] = u / dt; if (young && !CALM[i] && !this.held[i]) v[i] -= q[i]; }   // the speed of a new pose is known one picture later
      const h = HALF[i]; if (!h) l[i] = v[i] = 0; else { const w = 1.678 / (late ? max(h, late) : h), e = Math.exp(-w * dt), j = v[i] + w * l[i]; l[i] = (l[i] + j * dt) * e; v[i] = (v[i] - j * w * dt) * e; }
      let x = b[i] + l[i]; if (RATE[i]) { const m = RATE[i] * dt, d = x - y[i]; if (!this.fresh && (d > m || d < -m)) { x = y[i] + (d > 0 ? m : -m); l[i] = x - b[i]; v[i] = 0; } y[i] = x; } a[i] = SHARE[i] ? clamp(x) : x; r[i] = b[i]; }
    trunk(this.T, -1); trunk(this.P, -1);
    if (!changed) this.held.fill(0); this.P.floor = this.T.floor; this.id = id; this.fresh = false; this.young = changed; return changed;
  }
  /** The ride is over, and the body gets another space: upright, at the place where the ride stopped. was: where the old space stood one picture ago (S has gone on since then). feet: gets x, z and height of both feet. The board or bike takes the slope along (deck0); what is different about the root of the body is kept by keep() and runs out */
  ashore(feet, was, S, pitch = this.pitch) {
    const fx = sin(S.th), fz = -cos(S.th), ox = was.x - S.x, oz = was.z - S.z, near = ox * ox + oz * oz < 1, X = near ? ox * fz - oz * fx : 0, Z = near ? ox * fx + oz * fz : 0, Y = near ? was.y - S.y : 0, a = near ? atan2(was.fx, was.fz) - atan2(fx, fz) : 0, turn = mm4(my(a), mx(pitch)), m = mm4(mt(X, Y, Z), turn), J = this.rider.J;
    for (let i = 0; i < 2; i++) { const b = v3(J.ball[i].x, J.ball[i].y, J.ball[i].z).applyMatrix4(m), f = feet[i]; f[0] = b.x; f[1] = b.z; f[2] = b.y; } this.deck0.multiplyMatrices(turn, this.deck); this.pitch = 0; this.gap = Z; this.kept.t = near ? 0 : 9; this.kept.m.multiplyMatrices(mm4(mt(0, Y, 0), turn), this.root); return Z;
  }
  /** root: where the body belongs now. In the first half second it still brings along what the ride had given it: lean, sag, slope */
  keep(root, dt, long = .55) {
    const k = this.kept; if (k.t === 0) { k.m.premultiply(m4().copy(root).setPosition(0, 0, 0).invert()).decompose(k.p, k.q, k.s); if (k.p.lengthSq() > .25) k.t = 9; } if (k.t >= long) return root;
    const u = k.t / long, w = 1 - u * u * u * (u * (u * 6 - 15) + 10); k.t += dt; return root.multiply(m4().compose(v3(k.p.x * w, k.p.y * w, k.p.z * w), q4().identity().slerp(k.q, w), ONE));
  }
  /** feet that stand on the ground, and hands that hold on, do not fade from one pose to the next: call before fade() when their numbers change because the space they are told in has changed */
  /** the ride is over: what it had added to the pose after the fade (a chest pushed up over the bars, hips held high) belongs to the old pose, too, and fades away with it. Call before fade() with the new name */
  carry(groups = {hip: 3, pelvis: 3, chest: 3, elbow: 2}) { const a = this.P.flat, r = this.raw.flat, l = this.left, y = this.last; for (const g in groups) for (let i = 0; i < groups[g]; i++) { const k = where(g, i); r[k] = a[k] - l[k]; y[k] = a[k]; } }
  pin(groups = FEET, n = 3) { const l = this.left, v = this.leftV, q = this.rawV, r = this.raw.flat, b = this.T.flat; for (const g of groups) for (let i = 0; i < n; i++) { const k = where(g, i); l[k] = v[k] = q[k] = 0; r[k] = b[k]; this.held[k] = 1; } }
  /** arms are never mirror images: when both hands come close to the same place on their sides, the trailing one makes way, up and back or down and ahead, whichever way it came. much: 0 while walking, where the arms have to pass each other */
  unlike(p, dt, much = 1) {
    const q = face(p.pelvis[0] + p.chest[0] - 90, p.pelvis[1] + p.chest[1], p.pelvis[2] + p.chest[2]), i = q4().copy(q).conjugate(), a = turned(v3(p.h0[0], p.h0[1], p.h0[2]), i), b = turned(v3(p.h1[0], p.h1[1], p.h1[2]), i), free = (1 - p.hold[0]) * (1 - p.hold[1]) * (1 - clamp(p.hug[0])) * (1 - clamp(p.hug[1])), x = a.x + b.x, y = a.y - b.y, z = a.z - b.z, n = sqrt(x * x + y * y + z * z);   // both hands as the chest sees them
    if (n > .21 || (z - y) * this.sideOf < -.05) this.sideOf = z - y < 0 ? -1 : 1; { const to = max(0, .21 - n) * this.sideOf * free * much, w = 1.678 / .065, e = Math.exp(-w * dt), d = this.part - to, j = this.partV + w * d; this.part = to + (d + j * dt) * e; this.partV = (this.partV - j * w * dt) * e; } if (abs(this.part) > 1e-4) { const d = turned(v3(0, this.part * .7, -this.part * .8), q); p.h1[0] += d.x; p.h1[1] += d.y; p.h1[2] += d.z; }
  }
  /** hands lag behind the chest: pressed low at take-off, afloat in the air, heavy at the landing. w: how free the arms are */
  arms(p, dt, w, much = 1) {
    const a = this.tracks.chest.a, q = this.q ??= new THREE.Quaternion(), l = turned(a, q.setFromRotationMatrix(this.space).invert()), none = v3(0, 0, 0); for (let i = 0; i < 2; i++) { const x = this.hands[i].step(l, none, dt), h = p.h[i], k = w * (1 - clamp(p.hold[i])) * (1 - clamp(p.hug[i])); h[0] += x.x * k * .8; h[1] += x.y * k; h[2] += x.z * k * .8; }
    this.nodV = clamp(this.nodV + (-420 * this.nod - 20 * this.nodV - l.y * 130) * dt, -190, 190); this.nod = clamp(this.nod + this.nodV * dt, -16, 16); p.gaze[1] += this.nod * w; p.chest[1] -= this.nod * .35 * w; this.unlike(p, dt, much);
  }
  /** hands that hold something hold it: where an arm would be too short the body goes after it, where it would fold up the body gives way. The shoulders are worked out from hips and back, as kit.js does it */
  hang(p, root, dt, on = 1) {
    const o = this.pull, P = p.pelvis, C = p.chest, h = p.hip, G = o.by, back = turned(Y1, face(P[0] + .34 * C[0] - 90, P[1] + .34 * C[1], P[2] + .34 * C[2])), cx = turned(X1, face(P[0] + C[0] - 90, P[1] + C[1], P[2] + C[2])), inv = INV.copy(root).invert(); let X = h[0], Y = h[1], Z = h[2], busy = 0;
    for (let i = 0; i < 2; i++) { const g = GRIPS[i]; this.board.grip(i, g, DIR, PALM); g.applyMatrix4(inv).addScaledVector(back, -BONE.chest).addScaledVector(cx, i ? this.rider.broad : -this.rider.broad); }   // where the hips would be if the shoulder were at the grip
    for (let k = 0; k < 6; k++) { const i = k & 1, g = GRIPS[i], w = clamp(p.hold[i]) * on; busy = max(busy, 4 * w * (1 - w)); if (w < .02) continue; const x = g.x - X, y = g.y - Y, z = g.z - Z, l = sqrt(x * x + y * y + z * z) || 1, far = l - .492, close = .185 - l, e = w * ((far + sqrt(far * far + 4e-4)) - (close + sqrt(close * close + 4e-4))) / 2 / l; X += x * e; Y += y * e; Z += z * e; }
    // softly while a hand lets go or takes hold, at once while it holds
    o.slack = max(busy, near(o.slack, 0, .07, dt)); const half = lerp(.007, .034, min(1, o.slack)); G[0] = near(G[0], X - h[0], half, dt); G[1] = near(G[1], Y - h[1], half, dt); G[2] = near(G[2], Z - h[2], half, dt); h[0] += G[0]; h[1] += G[1]; h[2] += G[2];
  }
  /** lays hand i on leg k, by the leg as it was drawn last: the wrist `up` meters from the knee toward the hip and `over` meters above the cloth, the fingers along the thigh (dip 0) or hanging down before the shin (dip 1).
   *  cap: 0 on top of the thigh, 1 before the shin. w: how much of the way there (0 to 1) */
  lay(i, k, w, up, over, cap = 0, dip = 0) {
    const R = this.rider, J = R.J, g = R.goal[i], G = R.fat; g.w = w < .002 ? 0 : w; if (!g.w) return; const T = LAY[0].subVectors(J.knee[k], J.hj[k]).normalize(), S = LAY[1].subVectors(J.ankle[k], J.knee[k]).normalize(), c = T.dot(S), n = LAY[2].copy(T).multiplyScalar(c).sub(S).normalize(), f = LAY[3].copy(S).multiplyScalar(-c).add(T).normalize();
    n.lerp(f, cap).normalize(); g.p.copy(J.knee[k]).addScaledVector(T, -up).addScaledVector(n, over + G.lap1 + .002 + (G.lap0 - G.lap1) * clamp((up - .08) / .15) - .045 * (1 - clamp(up / .08)) ** 1.3); g.d.copy(T).lerp(S, dip).normalize(); g.n.copy(n).negate();
  }
  /** Rests forearm i on knee k, the hand hanging down before it. past: how far the wrist lies beyond the knee, over: how far the sleeve lies above the cloth. w: how much of the way there (0 to 1) */
  prop(i, k, w, past = .09, over = -.009) {
    const R = this.rider, J = R.J, g = R.goal[i], G = R.fat; g.w = w < .002 ? 0 : w; if (!g.w) return; const T = LAY[0].subVectors(J.knee[k], J.hj[k]).normalize(), S = LAY[1].subVectors(J.ankle[k], J.knee[k]).normalize(), n = LAY[2].subVectors(T, S).normalize();
    g.p.copy(J.knee[k]).addScaledVector(n, G.lap1 - .040 + G.arm1 + over); const d = LAY[3].subVectors(g.p, J.elbow[i]).normalize(); g.p.addScaledVector(d, past); g.d.copy(d).multiplyScalar(.55); g.d.y -= .8; g.d.normalize(); g.n.set(-d.x, -.4, -d.z).normalize();
  }
  /** Rests hand i on the front of the trunk: the wrist x meters to its own side of the middle, y of the way from the hips to the neck, z meters ahead of the spine. up: how far the fingers point to the head. w: how much of the way there (0 to 1) */
  fold(i, w, x, y, z, up = .35) {
    const J = this.rider.J, g = this.rider.goal[i], s = i ? -1 : 1; g.w = w < .002 ? 0 : w; if (!g.w) return; const X = turned(X1, J.qc), Y = turned(Y1, J.qc), Z = turned(Z1, J.qc);
    g.p.copy(J.hip).lerp(J.neck, y).addScaledVector(X, s * x).addScaledVector(Z, z); g.d.copy(X).multiplyScalar(-s).addScaledVector(Y, up).normalize(); g.n.copy(Z).negate();
  }
  /** after the pose is known: where cloth and hair go next. wind: how much stronger than the ride alone */
  trail(dt, wind = 1) {
    const {chest, hip, foot} = this.tracks, J = this.rider.J, m = this.group.matrix, c = this.cloth, s = this.soft, t = this.t; chest.see(moved(J.chest, m), dt); hip.see(moved(J.hip, m), dt); for (let i = 0; i < 2; i++) foot[i].see(moved(J.ankle[i], m), dt);
    const e = m.elements, X = v3(e[0], e[1], e[2]), Y = v3(e[4], e[5], e[6]), Z = v3(e[8], e[9], e[10]), local = a => v3(dot(a, X), dot(a, Y), dot(a, Z)), v = local(chest.v), fast = min(16, sqrt(v.x * v.x + v.z * v.z)), k = fast * fast / 100 * wind, blow = .5 + .5 * sin(t * 2.1) * sin(t * .83 + 1), flap = (f, p) => sin(t * f + p) * (.5 + .5 * blow), up = clamp(-v.y, -5, 5);
    const A = local(chest.a), H = local(hip.a); s.hem.copy(c.hem.step(H, v3(k * .006 * flap(9, 1), up * .007 + k * .008 * (1 + flap(13, 0)), -k * (.016 + .007 * flap(15, 2))), dt)); s.hood.copy(c.hood.step(A, v3(k * .005 * flap(7, 0), up * .006 + k * .016 * (1 + .5 * flap(11, 1)), -k * (.020 + .008 * flap(12.5, 0))), dt));
    for (let i = 0; i < 2; i++) { s.cuff[i].copy(c.cuff[i].step(local(foot[i].a), v3(k * .003 * flap(12 + i * 2, i), up * .003, -k * (.010 + .006 * flap(16 + i * 3, i * 2))), dt)); s.sleeve[i].copy(c.sleeve[i].step(A, v3(0, up * .002, -k * (.006 + .004 * flap(18 + i * 2, i))), dt)); }
    // hair: two angles in the head's own space, so that what hangs out of the beanie streams away from the wind
    const q = this.q2 ??= new THREE.Quaternion(), into = q.copy(J.qh).invert(), wv = turned(v3(v.x, v.y * .6, v.z), into), wa = turned(A, into), f = min(1.6, k); const hx = c.hair.step(v3(-wa.z * 1.0, 0, wa.x), v3(clamp(wv.z / (fast + 3), -1, 1) * .42 * f * (1 + .35 * flap(10, 0)) + up * .03, 0, -clamp(wv.x / (fast + 3), -1, 1) * .30 * f * (1 + .35 * flap(8.5, 2))), dt); s.hair.set(clamp(hx.x, -.35, .62), 0, clamp(hx.z, -.4, .4));
  }
  /** the head turns to yaw (90 is straight ahead) as far and as fast as a neck allows, the eyes a little before everything else */
  gaze(p, yaw, pitch, dt, half = .055, far = 82) {
    // something worth seeing beside the way: sight = {x, y, z, on}
    const o = this.sight; o.w = near(o.w, o.on && this.hail.t > 1.7 ? 1 : 0, .18, dt); if (o.w > .004) { const e = this.group.matrix.elements, dx = o.x - e[12], dy = o.y - e[13] - 1.5, dz = o.z - e[14], ahead = dx * e[8] + dz * e[10], left = dx * e[0] + dz * e[2]; yaw += wrap(90 + clamp(Math.atan2(left, ahead) / RAD, -115, 115) - yaw) * o.w; pitch += clamp(Math.atan2(dy, Math.hypot(dx, dz)) / RAD, -28, 34) * o.w; }
    const body = p.pelvis[0] + p.chest[0], to = clamp(wrap(yaw - body), -far, far), w = 1.678 / half; this.lookV = clamp((this.lookV + w * w * (to - this.look) * dt) / (1 + 2 * w * dt + w * w * dt * dt), -385, 385); this.look += this.lookV * dt; p.gaze[0] = body + this.look; p.gaze[1] += pitch; this.nods(p, dt); }
  /** a neck nods no faster than 310 degrees a second, whatever comes next */
  nods(p, dt) { const lean = p.pelvis[1] + p.chest[1], to = p.gaze[1] + lean, m = 310 * dt; this.neck = this.gazed ? clamp(to, this.neck - m, this.neck + m) : to; this.gazed = true; p.gaze[1] = this.neck - lean; }
  /** something small every 6 to 10 seconds. Gives back the number of the idea and sets idle.w (how far it is) and idle.u (0 to 1). calm: may a new one begin */
  whim(dt, calm, ideas) { const o = this.idle; if (o.kind < 0) { if (calm && (o.next -= dt) <= 0) { o.kind = o.force >= 0 ? o.force : o.n < ideas.length ? o.n : (o.kindWas + 1 + (rnd(o.n * 7 + 5) * (ideas.length - 1) | 0)) % ideas.length; o.kindWas = o.kind; o.force = -1; o.n++; o.t = 0; o.long = ideas[o.kind]; o.w = 0; } return -1; } o.t += dt * (calm ? 1 : 3); o.u = min(1, o.t / o.long); o.w = ss(0, min(.35, .3 / o.long + .08), o.u) * (1 - ss(1 - min(.4, .35 / o.long + .08), 1, o.u)) * (calm ? 1 : 1); if (o.u >= 1) { o.kind = -1; o.next = 5 + 4 * rnd(o.n * 13 + 1); return -1; } return o.kind; }
  /** wave to somebody at x, z in the world */
  greet(x, z) { if (this.hail.t > 1.7) { this.hail.t = 0; this.hail.x = x; this.hail.z = z; this.hail.side = 0; this.hail.kind = 0; } }
  /** a flat hand over the eyes, looking into the light at x, z, for about three seconds */
  shade(x, z, long = 3.2) { if (this.hail.t > 1.7) { this.hail.t = 1.7 - long; this.hail.x = x; this.hail.z = z; this.hail.side = 0; this.hail.kind = 1; this.hail.long = long; } }
  /** sitting on the log: 'drink' | 'smoke' | 'snack' | 'all'. Everything about it is in treats.js */
  treat(what) { this.treats.ask(what); }
  /** null, or what the hands and the mouth are doing right now, in meters of the world (see treats.js) */
  get treating() { return this.treats.next ? this.treats.told : null; }
  /** the waving itself. S: where the rider is; k: -1 while the pose will be mirrored; free: which hand may leave its work (both when undefined) */
  waving(p, S, dt, k = 1, free = -1, high = 1) {
    const o = this.hail; if (o.t > 1.7) return 0; o.t += dt; const a = S.th, dx = o.x - S.x, dz = o.z - S.z, ahead = dx * sin(a) - dz * cos(a), left = -(dx * cos(a) + dz * sin(a)); if (!o.side) o.side = free >= 0 ? (free ? -1 : 1) : left * k > 0 ? 1 : -1; if (o.kind) return this.shading(p, o, clamp(Math.atan2(left, ahead) / RAD, -100, 100));
    const i = o.side > 0 ? 0 : 1, s = o.side, w = ss(0, .32, o.t) * (1 - ss(1.2, 1.65, o.t)), h = p.h[i], q = o.t * 2 * PI * 2.1, to = clamp(Math.atan2(left, ahead) / RAD, -100, 100); o.w = w; h[0] = lerp(h[0], s * (.40 + .075 * sin(q)), w); h[1] = lerp(h[1], (.34 + .02 * cos(q * 2)) * high, w); h[2] = lerp(h[2], .12 + .10 * clamp(ahead / 6, -1, 1), w); p.curl[i] = lerp(p.curl[i], .12, w); p.elbow[i] += .12 * w; p.hold[i] *= 1 - w; p.chest[2] -= s * 4 * w; o.to = 90 + to; return w;
  }
  shading(p, o, to) {
    const i = o.side > 0 ? 0 : 1, s = o.side, t = o.t - 1.7 + o.long, w = ss(0, .42, t) * (1 - ss(o.long - .5, o.long - .05, t)), h = p.h[i], a = to * RAD * .75; o.w = w; h[0] = lerp(h[0], s * .115 * cos(a) + .17 * sin(a), w); h[1] = lerp(h[1], .372, w); h[2] = lerp(h[2], .185 * cos(a) - s * .06 * sin(a), w); p.curl[i] = lerp(p.curl[i], .05, w); p.elbow[i] += .22 * w; p.hold[i] *= 1 - w; p.chest[1] -= 3 * w; o.to = 90 + to; return w;
  }
  /** the body's own space: +z ahead, y 0 is the road at S, tilted by its slope */
  stand(S, fx, fz, pitch) { const c = cos(pitch), s = sin(pitch), e = this.group.matrix.elements; e[0] = fz; e[1] = 0; e[2] = -fx; e[4] = fx * s; e[5] = c; e[6] = fz * s; e[8] = fx * c; e[9] = -s; e[10] = fz * c; e[12] = S.x; e[13] = S.y; e[14] = S.z; this.group.matrixWorldNeedsUpdate = true; }
  /** height of the drawn ground at a place in the world, near the ride's last meter */
  sand = (x, z) => this.c.base(x, z, this.along) + this.c.rise(x, z, this.along);
  /** the skin goes to the graphics chip. The rider's small shadow lamp is drawn before the scene brings its matrices up to date: without this the shadow would hang one picture behind, 22 cm at 13 m/s */
  dress() { const m = this.group.matrix, c = this.group.children; this.group.matrixWorld.copy(m); for (let i = 0; i < c.length; i++) c[i].matrixWorld.multiplyMatrices(m, c[i].matrix); dress(this.rider.skin, this.board.skin); }
}
export {ss, lerp, clamp, rnd, copy, nudge, offset, blank, dress, Hop};
