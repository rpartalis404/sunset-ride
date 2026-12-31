// The camera is a friend riding behind with a steady hand (feel.md, section 10). Only offsets from the rider are smoothed, never the place in the world.
import * as THREE from 'three/webgpu';
import {lerp, ss, clampTo, R} from '../shared/frame.js';
import {wrap} from '../rules/course.js';
import {angleAt} from './angles.js';
const near = (x, to, half, dt) => to + (x - to) * 2 ** (-dt / half), {sin, cos, abs, min, max, tan, atan, atan2} = Math;
// how each ride is looked at: meters behind and above from slow to fast, lens, meters to the side
// (speed is felt at the edges of the picture and close to the ground: the faster, the lower, the nearer and the wider)
// fast, more: at a sprint (W) it goes on from there: [meters nearer, meters lower, degrees wider]
export const SHOTS = {street: {pace: [7, 14.5], back: [4.9, 4.55], rise: [1.20, .98], fov: [55, 69], fast: [14, 23], more: [.35, .16, 7], side: .95, tilt: .055, roof: 2.0}, trail: {pace: [6, 12.5], back: [5.0, 4.6], rise: [1.45, 1.18], fov: [56, 69], fast: [12, 20], more: [.35, .16, 6], side: .62, tilt: .045, roof: 2.0, fixed: true}};
const PART = [0, .35, .7], LINE = [.2, .4, .6, .8];
export class Follow {
  constructor(camera) { this.cam = camera; this.shot = SHOTS.street; this.calm = false; this.look = [0, 0]; this.toward = {x: 0, y: 0, z: 0, on: false, back: false}; this.snap = true; /* plan: the ride's rows in angles.js; guard: how much room there is on both sides (clear.js) */ this.plan = null; this.A = angleAt(null, 0, {}); this.guard = {lo: -99, hi: 99}; Object.assign(this, {yaw: 0, back: 5, rise: 1.2, fov: 56, side: -.95, lift: 0, pitch: 0, over: 0, clear: 0, dip: 0, dipT: 9, left: true, away: 0, idle: 0, far: 0, lean: 0, leanUp: 0, turn: 0, px: 0, pz: 0, vx: 0, vz: 0, ox: 0, oz: 0, kick: 0, kick2: 0}); }
  /** the ride goes on at another place of the world (the leap from the park to the hill): everything that is remembered as a direction turns with it. S: the drawn state there, th: the heading before */
  carry(S, th) { const a = wrap(S.th - th), c = cos(a), s = sin(a), turn = (x, z) => [this[x], this[z]] = [this[x] * c - this[z] * s, this[x] * s + this[z] * c]; this.yaw = wrap(this.yaw + a); turn('vx', 'vz'); turn('ox', 'oz'); this.px = S.x; this.pz = S.z; this.snap = false; }
  /** S: the drawn state, M: the ride, c: its course */
  update(dt, S, M, c, news) {
    const SHOT = this.shot, A = angleAt(this.plan, c.there ? c.there(S.s) : S.s, this.A), s = this.fresh = this.snap, go = (x, to, half) => s ? to : near(x, to, half, dt), w = c.way, air = M.air, k = ss(...SHOT.pace, M.v), quick = this.calm ? 0 : ss(...SHOT.fast, M.v), still = M.still || M.v < .5, ahead = min(8, .6 * M.v) + 3.5;
    for (const n of news) if (n.what === 'land' && !this.calm) { this.dip = min(.045, .008 * n.hit); this.dipT = 0; } this.dipT += dt;
    // down the road, not along the board: the direction to a point ahead on the line, a little of the rider's own way mixed in
    const i = clampTo(S.s + ahead, 0, c.n - 2), g = w.dir(Math.floor(i) - 1, Math.floor(i) + 2), px = w.at(w.x, i) + cos(g) * S.d, pz = w.at(w.z, i) + sin(g) * S.d, road = atan2(px - S.x, S.z - pz), to = road + clampTo(wrap(S.th - road), -1.2, 1.2) * (this.calm ? .15 : .3);
    this.yaw = s ? to : this.yaw + clampTo(wrap(to - this.yaw) * (1 - 2 ** (-dt / (this.calm ? .5 : air ? .5 : .3))), -2.6 * dt, 2.6 * dt);
    // W: the rider shoots off, the friend with the camera needs a moment to catch up
    this.kick = go(this.kick, M.upHeld && !still && !air ? 1 : 0, .10); this.kick2 = go(this.kick2, this.kick, .55); const kick = this.calm ? 0 : max(0, this.kick - this.kick2);
    this.back = go(this.back, still ? 4.4 : lerp(...SHOT.back, k) - SHOT.more[0] * quick + 1.5 * kick + A.back, .5); this.rise = go(this.rise, still ? 1.05 : lerp(...SHOT.rise, k) - SHOT.more[1] * quick + A.up, .35); this.fov = go(this.fov, this.calm ? 57 : still ? 52 : lerp(...SHOT.fov, k) + SHOT.more[2] * quick + A.lens, .6);
    // a high jump: the rider rises out of the picture's middle against the sky, then the view comes along
    const h = max(0, S.y - c.base(S.x, S.z, S.s)); this.lift = go(this.lift, air ? .32 * min(h, 1.2) + max(0, h - 1.2) * .78 : 0, .30);
    // on the side where the road is open, so that the head never hides the sun
    let L = 9, Q = 9, meets = false; for (const o of M.near) if (o.kind === 'double' && o.s > S.s - 7 && o.s < S.s + 9 && abs(o.side - S.d) < 3) if (o.side < S.d) L = 0; else Q = 0;   // past a double-parked car the camera takes the rider's side of it
    // and past somebody on foot too, else a shoulder fills the picture; a view that wandered comes home before that. L, Q: how near they come to a camera on his left and on his right
    if (c.moving) { const a = this.away * sin(this.far / 40 * Math.PI * 2) * 24 * R, me = S.d + this.side * cos(a) - this.back * sin(a); for (const o of c.moving) { if (o.kind !== 'person' || o.s < 0) continue; const q = (c.here ? c.here(o.s) : o.s) - S.s, d = c.sideOf ? c.sideOf(o.side) : o.side; if (q < -6 || q > 3 * M.v + 4) continue; if (abs(d - me) < 2.3) meets = true; if (q < 1.7 * M.v + 4) { L = min(L, abs(d - S.d + SHOT.side)); Q = min(Q, abs(d - S.d - SHOT.side)); } } }
    if (min(L, Q) < 1.75) this.left = L > Q; else if (A.side) this.left = A.side < 0; else if (SHOT.fixed) this.left = true; else if (S.d > 2.6 || M.mode === 'tow') this.left = true; /* behind the cargo bike it looks in from the middle of the road, not from between the parked cars */ else if (S.d < 1.0) this.left = false; this.side = go(this.side, (this.left ? -1 : 1) * SHOT.side * (abs(A.side) || 1) * cos(this.turn), .4);
    // left alone for ten seconds it begins to wander; the first riding key brings it home, from where it is just then (far: how long it has wandered)
    this.idle = M.lean || M.sink || air || this.calm ? 0 : this.idle + dt; this.away = go(this.away, this.idle > 10 && !meets ? 1 : 0, this.idle > 10 ? meets ? .7 : 3 : .25); if (this.idle > 10) this.far = this.idle - 10; const q = this.far, G = this.guard, open = x => Math.asin(clampTo(x / this.back, 0, 1)), /* only as far as there is room beside the rider */ wander = clampTo(this.away * sin(q / 40 * Math.PI * 2) * 24 * R, -open(G.hi - .3 - S.d - this.side), open(S.d + this.side - .3 - G.lo)), up = this.away * (.35 + .75 * sin(q / 27 * Math.PI * 2 - .6));
    // when the rider stops short or darts aside, the camera rolls on a little and then drifts back: it follows a speed of its own that runs after the rider's
    const sx = s || !dt ? 0 : S.x - this.px, sz = s || !dt ? 0 : S.z - this.pz; this.px = S.x; this.pz = S.z; if (s) { this.vx = sin(S.th) * M.v; this.vz = -cos(S.th) * M.v; this.ox = this.oz = 0; } else if (dt) { this.vx = near(this.vx, sx / dt, .11, dt); this.vz = near(this.vz, sz / dt, .11, dt); this.ox = clampTo(near(this.ox + this.vx * dt - sx, 0, .32, dt), -1.4, 1.4); this.oz = clampTo(near(this.oz + this.vz * dt - sz, 0, .32, dt), -1.4, 1.4); }
    // a small wonder far behind the rider who has stopped: the view goes all the way around with the eyes
    const W = this.toward; let far = W.on && W.back ? wrap(atan2(W.x - S.x, S.z - W.z) - this.yaw) : 0; /* half a turn goes around over the open street, not over the parked cars */ if (abs(far) > 2.2 && !SHOT.fixed && far * S.d < 0) far += Math.sign(S.d) * 2 * Math.PI; this.turn = go(this.turn, far, far ? .7 : .6);
    const yaw = this.yaw + wander + A.yaw * (this.calm ? .5 : 1) * R + this.look[0] + this.turn, f = [sin(yaw), -cos(yaw)], r = [cos(yaw), sin(yaw)], back = this.back; let x = S.x - f[0] * back + r[0] * this.side + this.ox, z = S.z - f[1] * back + r[1] * this.side + this.oz;
    if (!c.room && c.left) { const q = max(0, S.s - back), p = w.point(q, 0, this.pt ??= {}), e = (x - p.x) * cos(p.th) + (z - p.z) * sin(p.th), k = clampTo(e, -w.at(c.left, q) - .45, w.at(c.right, q) + .45) - e; x += cos(p.th) * k; z += sin(p.th) * k; }   // nor into a trunk
    const ground = c.base(x, z, S.s - back), low = ground + this.rise + this.lift + up; let roof = -99;
    for (const o of M.near) if (o.kind === 'car' || o.kind === 'double') { const sx = o.s - S.s, sd = o.side; for (const u of PART) { const q = wrap(yaw - road), cs = (-back * cos(q) - this.side * sin(q)) * (1 - u), cd = S.d + (this.side * cos(q) - back * sin(q)) * (1 - u); if (abs(cs - sx) < 2.8 && abs(cd - sd) < 1.35) roof = max(roof, ground + SHOT.roof); } }
    const over = max(0, roof - low); this.over = go(this.over, over, over > this.over ? .1 : .6);
    // over the top of a stair or a crest it rises until it sees the wheels again
    let hid = 0; if (!air) for (const u of LINE) hid = max(hid, S.y + (c.base(lerp(S.x, x, u), lerp(S.z, z, u), S.s - back * u) + .13 - S.y) / u - low); this.clear = go(this.clear, min(hid, 3.2), hid > this.clear ? .14 : .5); let y = low + max(this.over, this.clear); y = max(y, c.base(x, z, S.s - back) + c.rise(x, z, S.s - back) + .45);
    // along the slope of the next fifteen meters
    const j = min(c.n - 2, S.s + 15), slope = (w.at(w.y, j) - w.at(w.y, max(0, S.s - back))) / (j - max(0, S.s - back)); this.pitch = go(this.pitch, atan(slope) * .92 + SHOT.tilt + A.tilt * R - .10 * max(0, up) / back - this.over * .12 - this.clear * .13, .3);
    const dip = this.dip * sin(min(1, this.dipT / .3) * Math.PI), pitch = this.pitch + this.look[1], cam = this.cam; let aim = yaw;
    // however the view turns, the rider stays in the middle half of the picture
    // and what lies beside the way pulls it over by up to twelve degrees
    { const to = W.on ? wrap(atan2(W.x - x, z - W.z) - aim) : 0, most = (this.calm ? 5 : 12) * R, on = W.on && !W.back && abs(to) < 2.1 ? 1 : 0; this.lean = go(this.lean, on * clampTo(to, -most, most), .65); this.leanUp = go(this.leanUp, on || W.on && W.back ? clampTo(atan2(W.y - y, Math.hypot(W.x - x, W.z - z)) - pitch, W.back ? -.02 : -.03, W.back ? .34 : .08) : 0, .65); aim += this.lean; }
    const at = atan2(S.x - x, z - S.z), edge = atan(tan(this.fov * R / 2) * cam.aspect * .5), off = wrap(at - aim); aim += off - clampTo(off, -edge, edge);
    // an upright phone sees less than twenty degrees to each side: in a tight bend the wheels are inside and helmet and shoulder are not. There the view follows the leaning body, too
    { const lie = 1.45 * sin(clampTo(atan(M.v * (M.turn || 0) / 9.81), -.6, .6)), wide = atan(tan(this.fov * R / 2) * cam.aspect) * .62, h = cam.aspect < 1 && !air ? wrap(atan2(S.x + cos(S.th) * lie - x, z - S.z - sin(S.th) * lie) - aim) : 0; this.heed = go(this.heed ?? 0, h - clampTo(h, -wide, wide), .14); aim += this.heed; }
    let P = pitch + this.leanUp, fov = this.fov; y -= dip;
    // the flight over the beach: it goes up with him, straight behind him as seen from the sun, so that he is black against it (sunAz: main.js. In fog it simply follows his way)
    this.sky = s ? 0 : near(this.sky ?? 0, M.sky ? 1 : 0, M.sky ? .34 : .25, dt); if (this.sky > .002) { const e = this.sky * this.sky * (3 - 2 * this.sky), az = this.sunAz?.() ?? S.th, b = 5.4; x = lerp(x, S.x - sin(az) * b, e); z = lerp(z, S.z + cos(az) * b, e); y = lerp(y, S.y + .42, e); aim += wrap(az - 5 * R - aim) * e; P = lerp(P, -2.5 * R, e); fov = lerp(fov, this.calm ? 58 : 62, e); }
    cam.position.set(x, y, z); cam.fov = fov; cam.up.set(0, 1, 0); this.last = {yaw: aim, pitch: P, fov}; cam.lookAt(x + sin(aim) * cos(P), y + sin(P), z - cos(aim) * cos(P)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.snap = false; this.at = [x, y, z];
  }
}
/** for looking at the body: [camera, look at, lens] in the rider's own space, +x is the rider's left */
export const VIEWS = {side: [[-3.6, 1.0, .25], [0, .85, 0], 42], left: [[3.6, 1.0, .2], [0, .85, 0], 42], front: [[-.9, 1.1, 3.6], [0, .85, 0], 40], back: [[-.5, 1.1, -3.2], [0, .85, 0], 40], close: [[-1.2, 1.35, 1.5], [0, 1.2, 0], 36], feet: [[-1.2, .35, -.5], [0, .12, 0], 30], over: [[3.4, 3.2, -1.2], [0, .5, .8], 50], jump: [[5.4, 1.5, .3], [0, 1.25, 0], 42], far: [[-9, 2.2, 1.5], [0, 1.1, 0], 40]};
const v = new THREE.Vector3(), m = new THREE.Matrix4();
export function viewFrom(cam, name, S, level) { const [e, a, lens] = VIEWS[name], fx = sin(S.th), fz = -cos(S.th); m.makeBasis(new THREE.Vector3(fz, 0, -fx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(fx, 0, fz)).setPosition(S.x, level ?? S.y, S.z); cam.position.copy(v.set(...e).applyMatrix4(m)); cam.up.set(0, 1, 0); cam.fov = lens; cam.updateProjectionMatrix(); cam.lookAt(v.set(...a).applyMatrix4(m)); cam.updateMatrixWorld(); }
