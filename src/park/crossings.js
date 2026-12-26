// WHERE THE TRAIL CROSSES A STREET: worn white bars on the asphalt, a line and the word STOP for the cars, a sign for them and a brown one for the rider, and a car that already stands there with its lights on and lets everybody pass.
import * as THREE from 'three/webgpu';
import {Craft, PAINT, frame, rnd, lerp, shade} from './craft.js';
import {both} from './stuff.js';
import {carCrowd, LAMPS, PAINT as COLORS} from '../street/cars.js';
import {glowMesh} from '../shared/paint.js';
import {nightU} from '../shared/sky.js';
import {onward} from './where.js';
const {sin, cos, PI, abs, atan2, hypot} = Math, WHITE = [.56, .545, .50];
/** s: where the street's middle cuts the trail; cars: L = from the left, in the near lane, R = from the right, in the far lane (left and right on the way down to the sea); sign: the brown board, read on the way back up; blink: which car flashes its lights once */
export const CROSS = [
  {s: 862, join: true, sign: 'lake'}, {s: 1429, cars: 'L', sign: 'transverse', back: 2.4}, {s: 2511.5, cars: 'LR', sign: 'a30', blink: 'L'}, {s: 3079, cars: 'L', sign: 'a36'}, {s: 3214, cars: 'R', sign: 'service'},
  {s: 3829.5, cars: 'L', sign: 'chain'}, {s: 3958, cars: '', sign: 'chain'}, {s: 4310, cars: 'R', sign: 'a47', blink: 'R'}, {s: 4556, cars: 'L', sign: 'jfk'}, {s: 5293, cars: 'L', bare: true}, {s: 5302, cars: 'R', bare: true}];   // bare: only the car, the ladder and the light there belong to src/shore/highway.js
// the word STOP as strokes in a field 1 wide and 1 high
const WORD = {S: [[0, .92, 1, .92], [.06, .54, .06, .92], [0, .52, 1, .52], [.94, .10, .94, .52], [0, .08, 1, .08]], T: [[0, .92, 1, .92], [.5, 0, .5, .92]], O: [[.06, 0, .06, 1], [.94, 0, .94, 1], [0, .92, 1, .92], [0, .08, 1, .08]], P: [[.06, 0, .06, 1], [0, .92, 1, .92], [.94, .5, .94, .92], [0, .5, 1, .5]]};
export const stand = (o, th) => frame(o, [-cos(th), 0, -sin(th)], [sin(th), 0, -cos(th)]);
/** the heading of a board at (s, d) that turns to a rider who comes up from the sea (or down to it: up = 1): it looks back along the trail and a little across it */
export const facing = (way, s, d, turn = .22, up = -1) => up < 0 ? way.th(s) - Math.sign(d) * turn : way.th(s) + PI + Math.sign(d) * turn;
/** the street that cuts the trail near a place: not one that runs along with it */
function crossing(roads, x, z, tr) { let best = null, b = 14; for (const w of roads.ways) { const {p} = w; for (let k = 0; k < p.length - 2; k += 2) { const dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], q = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - p[k]) * dx + (z - p[k + 1]) * dz) / q)), d = hypot(x - p[k] - t * dx, z - p[k + 1] - t * dz), th = atan2(dx, -dz); if (abs(sin(th - tr)) < .5 || d >= b) continue; b = d; best = {th, half: w.half, name: w.name, d}; } } return best; }
/** glow: warm cards of light that other parts have collected; they are drawn together with the headlights */
export function makeCrossings(way, world, signs, chunks, glow = {p: [], u: [], i: []}, beside) {
  const {roads} = world, G = way.ground, cars = [], blinks = [], list = [], meshes = [];
  const car = (x, z, hd, seed, s, blink) => { const e = 1.4, ux = sin(hd), uz = -cos(hd), y0 = G(x - ux * e, z - uz * e), y1 = G(x + ux * e, z + uz * e), tl = G(x - cos(hd) * .77, z - sin(hd) * .77), tr = G(x + cos(hd) * .77, z + sin(hd) * .77), y = (y0 + y1 + tl + tr) / 4, rise = (y1 - y0) / (2 * e), side = (tr - tl) / 1.54, kind = rnd(seed * 17 + 41) < .55 ? 0 : 1, [lu, lh, lw] = LAMPS[kind].head; cars.push({x, y, z, hd, rise, side, kind, paint: COLORS[(seed * 5 + 2) % COLORS.length], s});
    const front = (u, h, w) => [x + ux * w + cos(hd) * u, y + h + rise * w + side * u, z + uz * w + sin(hd) * u], disc = (V, u, h, w, r) => { const b = V.p.length / 3; for (const [a, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { V.p.push(...front(u + a * r, h + t * r, w)); V.u.push(a, t); } V.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (const u of [-lu, lu]) { disc(glow, u, lh, lw + .08, .36); disc(glow, u, lh, lw + .10, .13); }
    // the light on the asphalt before the car
    // the light on the asphalt follows every bump of it
    const b = glow.p.length / 3, N = 5, M = 9; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const w = 2.5 + 6 * j / M, u = (i / N * 2 - 1) * (1.7 + .9 * j / M), p = front(u, 0, w); p[1] = G(p[0], p[2]) + .045; glow.p.push(...p); glow.u.push(u / 2.3, (w - 4.6) / 4.2); if (i < N && j < M) { const k = b + j * (N + 1) + i; glow.i.push(k, k + 1, k + N + 2, k, k + N + 2, k + N + 1); } }
    if (blink) { const V = {p: [], u: [], i: []}; for (const u of [-lu, lu]) { disc(V, u, lh, lw + .12, .62); disc(V, u, lh, lw + .13, .30); disc(V, u, lh, lw + .14, .16); } const m = glowMesh(V); m.name = 'a car flashes'; m.visible = false; m.userData.off = true; blinks.push({s, m, t: -1}); } };
  CROSS.forEach((c, n) => {
    const T = chunks.at(c.s), [x, z] = way.xz(c.s, 0), tr = way.th(c.s), note = (s, key = c.sign) => { const at = beside(s, -1, .5, {slip: 6, see: true, high: 1.3}); if (!at) { console.warn('no room for the board ' + key); return; } signs.board(chunks.at(at.s), stand(way.on(at.s, at.d), facing(way, at.s, at.d)), key, {seed: n}); };
    // the drive around the lake comes in from the right and goes on with the ride: a car waits at its mouth
    if (c.join) { const out = 123 * PI / 180, [jx, jz] = way.xz(864, 0), hd = out + PI, k = 16.4; car(jx + sin(out) * k + cos(hd) * 1.8, jz - cos(out) * k + sin(hd) * 1.8, hd, n + 3, c.s); note(874, 'hill'); note(1318); return; }
    const W = crossing(roads, x, z, tr); if (!W) { console.warn('no street at meter ' + c.s); return; }
    // a = meters along the street, q = across it, positive on the far side; to the rider +a is left
    let th = W.th; if (sin(tr - th) < 0) th += PI; const fx = sin(th), fz = -cos(th), rx = cos(th), rz = sin(th), half = W.half, K = new Craft(), along = q => q * cos(tr - th) / sin(tr - th), wide = Math.max(1.45, way.half(c.s)), P = (a, q, y = .018) => { const X = x + fx * a + rx * q, Z = z + fz * a + rz * q; return [X, G(X, Z) + y, Z]; };
    const strip = (a0, a1, q0, q1, tone = 1, na = 4, nq = 1) => K.net(nq, na, (i, j) => P(lerp(a0, a1, j / na), lerp(q0, q1, i / nq)), shade(WHITE, tone), PAINT + .5, {flip: false});
    if (!c.bare) { const step = 1.12, k = Math.floor((half - .45) / step); for (let i = -k; i <= k; i++) strip(along(i * step) - wide, along(i * step) + wide, i * step - .27, i * step + .27, .86 + .22 * rnd(n * 40 + i + 20)); }
    for (const [name, side, dir] of [['L', -1, -1], ['R', 1, 1]]) { const q0 = side * .28, q1 = side * (half - .4), mid = (q0 + q1) / 2, line = along(mid) - dir * (wide + 1.5); if (!c.bare) strip(line - .19, line + .19, Math.min(q0, q1), Math.max(q0, q1), .95, 1, 6);
      if (half > 4 && !c.bare) { const wide = 2.0, long = 2.1; [...'STOP'].forEach((L, i) => { const u0 = -wide / 2 + i * wide / 4, w = wide / 4 - .11, at = (u, v) => [line - dir * (1.0 + long * (1 - v)), mid + dir * (u0 + u * w)]; for (const [ua, va, ub, vb] of WORD[L]) { const [a0, k0] = at(ua, va), [a1, k1] = at(ub, vb); if (va === vb) strip(a0 - .10, a0 + .10, Math.min(k0, k1), Math.max(k0, k1), .9, 1); else strip(Math.min(a0, a1), Math.max(a0, a1), k0 - .055, k0 + .055, .9, 2); } }); }
      // the sign for the cars stands on the verge: where two streets run together it moves back until it is off the asphalt and off the trail
      if (!c.bare) for (let k = 0; k < 14; k++) { const o = P(along(side * half) - dir * (3.4 + k * .7), side * (half + .75), 0), [s1, d1] = way.near(o[0], o[2]); if (roads.at(o[0], o[2]) < .3 || abs(d1) < way.half(s1) + 2.3) continue; signs.stop(T, stand(o, th + (dir > 0 ? PI : 0))); break; }
      if (c.cars.includes(name)) { const q = side * Math.min(half * .5, 1.95), keep = way.half(c.s) + 2.3; let a = along(q) - dir * ((c.bare ? 7.4 : wide + 4.3) + (c.back ?? 0)); for (let k = 0; k < 12 && [-.95, .95].some(u => abs(way.near(x + fx * (a + dir * 2.25) + rx * (q + u), z + fz * (a + dir * 2.25) + rz * (q + u))[1]) < keep); k++) a -= dir * .15; car(x + fx * a + rx * q, z + fz * a + rz * q, th + (dir > 0 ? 0 : PI), n * 2 + (side > 0 ? 1 : 0), c.s, c.blink === name); } }
    list.push({s: c.s, th, half, x, z, P, along}); if (c.sign) note(c.s + half / Math.max(.45, sin(tr - th)) + 5.4);
    if (!K.empty) meshes.push(both(K, {name: 'crosswalk ' + Math.round(c.s), max: 95, shadow: false, noAO: true})[0]); });
  const M = new Float32Array(cars.length * 16), col = new THREE.Color(), paint = new Float32Array(cars.length * 3), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Matrix4();
  cars.forEach((c, i) => { Z.set(sin(c.hd), c.rise, -cos(c.hd)).normalize(); Y.crossVectors(Z, X.set(-cos(c.hd), -c.side, -sin(c.hd))).normalize(); X.crossVectors(Y, Z); Q.makeBasis(X, Y, Z).setPosition(c.x, c.y, c.z); M.set(Q.elements, i * 16); col.set(c.paint); paint.set([col.r, col.g, col.b], i * 3); });
  const crowd = carCrowd({name: 'waiting cars', m: M, family: Uint8Array.from(cars, c => c.kind), paint, lights: nightU.mul(.5).add(.62), shadow: false, far: 260, back: 8});
  /** two short flashes of the lights when the rider is near: go ahead */
  const update = (dt, heard) => { const s = heard.S.s, soon = Math.max(20, 3 * (heard.ride?.v ?? 9)); crowd.update(heard.camera.position, heard.camera); for (const b of blinks) { const ahead = (b.s - s) * onward(heard); if (b.t < 0) { if (ahead < soon && ahead > 12) b.t = 0; } else if (ahead > 60 || ahead < -40) b.t = -1; else b.t += dt; const on = b.t >= 0 && (b.t < .16 || b.t > .34 && b.t < .52); b.m.userData.off = !on; b.m.visible = on; } };
  return {cars, list, meshes, blinks, crowd, update};
}
