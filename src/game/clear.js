// THE CAMERA STAYS OUT OF THINGS. Wherever it hangs, behind the rider or turned aside by the mouse, it never goes into a wall, a train, a car, a pole or somebody on foot.
//   const clear = new Clear();   clear.update(dt, cam, S, ride, course, floor, snap)     last of all that moves the camera, before the drawing
// Worked out beside the way: s meters along it, d to its right. What is taller than the camera pushes it over to the rider's side; over what is low it rises. Turned aside where no room is left (a train rolls beside the rider), it stays behind the rider and only turns its head; turned farther, it slips past close beside him and looks back.
// clear.lo, clear.hi: how far to the left and to the right there is room where the camera is now (the view that wanders by itself keeps to that: camera.js)
import * as THREE from 'three/webgpu';
import {clampTo, lerp, ss} from '../shared/frame.js';
import {wrap} from '../rules/course.js';
import {deep} from '../park/tunnels.js';
const {abs, min, max, hypot, atan2, sqrt, sin, cos, sign} = Math, near = (x, to, half, dt) => to + (x - to) * 2 ** (-dt / half), UP = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(), q = new THREE.Quaternion();
const RAMP = 9, SLOPE = .22, SPARE = {train: .55, person: .6, pole: .4, post: .4, tree: .45, bin: .35}, CLOSE = 2.3, HEAD = 23 * Math.PI / 180;   // RAMP, SLOPE: a thing that comes near makes itself felt so many meters before, so nothing jerks. HEAD: so far the lens may look past the rider
const O = {s: 0, d: 0};
/** where (x, z) lies beside the way: its nearest point, looked for around the rider. Last time's place counts a little, so that nothing flips where the way bends sharply */
function beside(w, n, s, last, x, z, pt) {
  let best = 1e12, at = s; for (let k = -12; k <= 10; k += 2) { const j = clampTo(Math.round(s) + k, 0, n - 2), e = (w.x[j] - x) ** 2 + (w.z[j] - z) ** 2 + .05 * (j - last) ** 2; if (e < best) { best = e; at = j; } }
  for (let k = 0; k < 3; k++) { const P = w.point(at, 0, pt), dx = x - P.x, dz = z - P.z, d = dx * cos(P.th) + dz * sin(P.th); at = clampTo(at + clampTo((dx * sin(P.th) - dz * cos(P.th)) / max(.35, 1 - d * w.at(w.bend, at)), -1.5, 1.5), 0, n - 2); }
  const P = w.point(at, 0, pt); O.s = at; O.d = (x - P.x) * cos(P.th) + (z - P.z) * sin(P.th); return O;
}
export class Clear {
  constructor() { this.ds = 0; this.dd = 0; this.up = 0; this.lo = -99; this.hi = 99; this.at = 0; this.shove = 0; this.th = 0; this.n = 0; this.last = new THREE.Vector3(); this.ease = new THREE.Vector3(); this.pt = {}; this.a = {}; this.b = {}; }
  /** how much room there is at (s, d), high meters above the ground: soft limits lo, hi, hard ones LO, HI, and how much the camera must rise over low things */
  room(s, d, high, S, M, c, out) {
    const w = c.way, at = clampTo(s, 0, c.n - 2); let lo = -99, hi = 99, LO = -99, HI = 99, rise = 0, roof = 0, steelL = -99, steelR = 99;
    if (c.room) { const q = w.at(c.room, at), r = w.at(c.room, at + 1) > q + .3 ? w.at(c.half, at) + 2.4 : q; /* off the stairs the street is wide at once */ lo = LO = -r; hi = HI = r; } else if (c.left) { lo = LO = -w.at(c.left, at) - .45; hi = HI = w.at(c.right, at) + .45; const k = c.id === 'climb' ? deep(c.there(at)) : 0; if (k) { const e = w.at(c.half, at) + 1.8 - .4 * high + 3 * (1 - min(1, k * 1.3)); lo = LO = max(lo, -e); hi = HI = min(hi, e); } }   // nor into the leaves where the woods close over the trail: the arches lean in, so the higher the narrower
    const one = o => {
      if (o.unseen) return; const os = c.here ? c.here(o.s) : o.s, gap = abs(s - os) - o.long; if (gap > RAMP) return; const od = c.sideOf ? c.sideOf(o.side) : o.side, e = abs(d - od) - o.wide;
      if (o.high < 2.2 && o.kind !== 'person') { const n = max(gap, e); if (n < 2.2) { rise = max(rise, (o.high + .42 - high) * ss(2.2, .35, n)); roof = max(roof, (o.high + .16) * ss(.5, .05, n)); } return; }   // over a parked car, a bin, a bench it rises, and it is never inside
      if (abs(S.d - od) > 7 && abs(d - od) > 7) return; const need = o.wide + (SPARE[o.kind] ?? .45), give = SLOPE * max(0, gap); const fresh = !(o.eye >= this.n - 1) || abs(o.s - o.was) > 1.6 || abs(o.side - o.beside) > .5, ahead = S.s < os + .2; if (o.kind === 'train' && abs(S.d - od) > .3) o.left = S.d > od; /* always on the rider's side of a train, also of one that comes up from behind while the view is turned aside */ else if (fresh || ahead) o.left = ahead && abs(S.d - od) > .3 ? S.d > od : d > od; o.eye = this.n; o.was = o.s; o.beside = o.side; const left = o.left;   /* on which side the rider went by: that stays, also when somebody steps aside behind him. fresh: the row stands for somebody else now */
      if (left) { lo = max(lo, od + need - give); if (gap < .1) { LO = max(LO, od + o.wide + .14); if (o.kind === 'train') steelL = LO; } } else { hi = min(hi, od - need + give); if (gap < .1) { HI = min(HI, od - o.wide - .14); if (o.kind === 'train') steelR = HI; } }
    };
    if (c.moving) for (const o of c.moving) if (o.s > -900) one(o); if (c.things) { let j = M.first ?? 0; while (j > 0 && c.things[j - 1].s > s - RAMP - 3) j--; for (; j < c.things.length && c.things[j].s < s + RAMP + 3; j++) one(c.things[j]); }
    if (lo > hi) lo = hi = (lo + hi) / 2; if (LO > HI) LO = HI = (LO + HI) / 2; out.lo = lo; out.hi = hi; out.LO = LO; out.HI = HI; out.rise = rise; out.roof = roof; out.steelL = steelL; out.steelR = max(steelL, steelR); return out;
  }
  /** everything below, and then no hop: what would throw the camera more than 16 m/s beside the rider (his meter in the street jumps where he cuts a sharp corner) is spread over a few pictures */
  update(dt, cam, S, M, c, floor, snap = false) {
    if (!c.way || S.s === undefined) return; this.keep(dt, cam, S, M, c, floor, snap); const p = cam.position, L = this.last, E = this.ease, x = p.x - S.x - L.x, y = p.y - S.y - L.y, z = p.z - S.z - L.z, j = hypot(x, y, z), k = snap || j > 3 ? 0 : 2 ** (-dt / .06), h = k && j > 16 * dt ? 1 - 16 * dt / j : 0;
    L.set(L.x + x, L.y + y, L.z + z); E.set(E.x * k - x * h, E.y * k - y * h, E.z * k - z * h); if (E.lengthSq() > 1e-5) { p.add(E); p.y = max(p.y, floor(p.x, p.z) + .4); cam.updateMatrixWorld(); }
  }
  keep(dt, cam, S, M, c, floor, snap) {
    const w = c.way, p = cam.position; this.n++; const {s, d} = beside(w, c.n, S.s, snap || abs(this.at - S.s) > 20 ? S.s - 4 : this.at, p.x, p.z, this.pt), th = w.point(s, 0, this.pt).th, a = snap ? 0 : wrap(th - this.th); this.at = s; this.th = th;
    if (a) { const k = abs(a) > .5 ? this.shove : 0, b = this.dd + k; this.dd = b * cos(a) - this.ds * sin(a); this.ds = this.ds * cos(a) + b * sin(a); this.shove -= k; }   // from one street into the next at a sharp corner the step aside keeps its direction, it does not swing around with the street
    const high = p.y - floor(p.x, p.z), along = s - S.s, over = d - S.d, r = hypot(along, over), A = this.room(s, d, high, S, M, c, this.a), side = sign(over) || 1, free = max(.05, side > 0 ? A.hi - S.d : S.d - A.lo); let s1 = s, d1 = d;
    if (abs(over) > free && r > free) { const turned = abs(atan2(over, -along)), t = ss(1.10, 2.04, turned); s1 = S.s + lerp(-1, 1, t) * sqrt(r * r - free * free); d1 = S.d + side * free; }   // turned: 0 straight behind the rider, pi in front of him
    const B = abs(s1 - s) > .02 ? this.room(s1, d1, high, S, M, c, this.b) : A; d1 = clampTo(d1, B.lo, B.hi); this.lo = snap ? B.lo : near(this.lo, B.lo, .3, dt); this.hi = snap ? B.hi : near(this.hi, B.hi, .3, dt);
    const ds = s1 - s, dd = d1 - d, more = hypot(ds, dd) > hypot(this.ds, this.dd), half = more ? .09 : .4; this.ds = snap ? ds : near(this.ds, ds, half, dt); this.dd = snap ? dd : near(this.dd, dd, half, dt);
    const hard = clampTo(d + this.dd, B.LO, B.HI) - d - this.dd; this.shove = snap ? hard : near(this.shove, hard, abs(hard) > abs(this.shove) ? .035 : .25, dt);   /* what stands there all of a sudden pushes for a tenth of a second, it does not throw */
    const D = clampTo(d + this.dd + this.shove, B.steelL, B.steelR) /* but never into a train, not for one picture */, X = s + this.ds, flat = hypot(X - S.s, D - S.d), lift = max(B.rise, flat < CLOSE && r > CLOSE ? .55 * sqrt(CLOSE * CLOSE - flat * flat) : 0, 0); this.up = snap ? lift : near(this.up, lift, lift > this.up ? .08 : .45, dt);
    if (abs(D - d) + abs(X - s) < .003 && this.up < .003 && high >= B.roof) return;
    const was = atan2(S.x - p.x, p.z - S.z), low = atan2(S.y + .9 - p.y, max(.4, r)); { const a = X - s, b = D - d; p.x += sin(th) * a + cos(th) * b; p.z += sin(th) * b - cos(th) * a; } /* a straight step: along the bend of a sharp corner it swung out by meters */ p.y = max(p.y + this.up, floor(p.x, p.z) + max(.4, B.roof));
    // where the rider is seen now, and how far the lens may look past him
    const turn = wrap(atan2(S.x - p.x, p.z - S.z) - was), yaw = turn - clampTo(turn, -HEAD, HEAD), pitch = (atan2(S.y + .9 - p.y, max(.4, hypot(S.x - p.x, S.z - p.z))) - low) * ss(0, .5, this.up);
    if (yaw) cam.quaternion.premultiply(q.setFromAxisAngle(UP, -yaw)); if (pitch) { right.set(1, 0, 0).applyQuaternion(cam.quaternion); cam.quaternion.premultiply(q.setFromAxisAngle(right, pitch)); } cam.updateMatrixWorld();
  }
}
