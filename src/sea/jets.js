// THROWN WATER: what board and body do to the sea. The spray off the rail in a turn, the fan off the lip, a splash, and the breath of mist that the hollow wave blows out behind you.
//   const jets = makeJets(water)      jets.follow(ride, S, news)  once a picture, after the rider has been placed      jets.upload()  before every draw
// A slot is one short moment of throwing: where, how fast, how much. The GPU makes its drops from it by formula, so nothing is moved here and nothing is created while riding.
import * as THREE from 'three/webgpu';
import {Fn, float, vec2, vec3, vec4, uv, uniformArray, varyingProperty, instanceIndex, positionGeometry, hash, mix, select, smoothstep, exp, max, min, sin, cos, dot, cross, length, fract} from 'three/tsl';
import {U, sunAtG} from './water.js';
import {now, base, X3, S3, SEA, toWorld} from './shape.js';
import {clamp01, ss} from '../shared/frame.js';
const {sin: Sin, cos: Cos, abs, hypot, random} = Math, GAP = 1 / 30;
const KINDS = {   // slots x sprites in each; size in meters young and old; drag and wind like the wave's own spray; row of the sprite picture
  drops: {slots: 40, per: 56, life: 1.0, size: [.07, .20], drag: 1.15, wind: [-.8, -8.2], row: 3, alpha: .9, soft: .08, cap: .05, thin: true},
  sheet: {slots: 20, per: 40, life: .75, size: [.16, .62], drag: 2.0, wind: [-1.0, -4.6], row: 3, alpha: .62, soft: .18, cap: .11, thin: true},
  mist: {slots: 30, per: 44, life: 1.5, size: [.22, 1.5], drag: 1.7, wind: [-1.6, -.5], row: 2, alpha: .20, soft: .6, cap: .20, thin: false}};
export function makeJets(water) {
  const sets = {}; let id = 0;
  for (const name in KINDS) {
    const o = KINDS[name], arr = () => uniformArray(Array.from({length: o.slots}, () => new THREE.Vector4(0, -99, 0, -99)), 'vec4'), P = arr(), V = arr(), B = arr(), put = {n: 0, w: Array.from({length: o.slots}, () => ({x: 0, y: -99, z: 0, t: -99, vx: 0, vy: 0, vz: 0, k: 0, bx: 0, by: 0, bz: 0, spread: 1}))}; sets[name] = {o, P, V, B, put};
    const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes = quad.attributes; g.instanceCount = o.slots * o.per;
    const mat = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false}), v = (type, n) => varyingProperty(type, 'j' + n + id), vA = v('vec4', 'Age'), vS = v('vec3', 'Sun'), vU = v('vec3', 'Up'), vT = v('vec2', 'Tex');
    mat.positionNode = Fn(() => {
      const slot = instanceIndex.div(o.per).toInt(), p0 = P.element(slot).toVar(), v0 = V.element(slot).toVar(), b = B.element(slot).toVar(), seed = p0.w.mul(977).add(4096).toUint(), r = k => hash(instanceIndex.mul(16).add(k).add(seed.mul(7919)).add(id * 104729));
      const late = r(0).mul(GAP).toVar(), time = U.T.sub(p0.w).sub(late).toVar(), life = r(1).mul(.55).add(.6).mul(o.life).toVar(), old = time.div(life).toVar(), k = v0.w;
      const jit = vec3(r(3), r(4), r(5)).sub(.5).mul(2).toVar(), first = v0.xyz.mul(r(6).mul(.75).add(.5)).add(jit.mul(b.w)).add(b.xyz).toVar(), air = vec3(o.wind[0], o.wind[1], 0), decay = exp(time.mul(-o.drag)).toVar();
      const p = p0.xyz.add(b.xyz.mul(late)).add(jit.yzx.mul(.06)).add(air.mul(time)).add(first.sub(air).mul(decay.oneMinus()).div(o.drag)).toVar(), vel = air.add(first.sub(air).mul(decay)).toVar();
      const e = water.eye.sub(p).toVar(), far = length(e).toVar(); e.divAssign(far); const flat = vel.sub(e.mul(dot(vel, e))).toVar(), speed = length(flat).max(.01).toVar(), y0 = flat.div(speed).toVar(), x0 = cross(y0, e).toVar(), spin = o.thin ? float(0) : r(9).mul(6.283).add(old.mul(r(10).sub(.5)));
      const X = x0.mul(cos(spin)).add(y0.mul(sin(spin))).toVar(), Y = y0.mul(cos(spin)).sub(x0.mul(sin(spin))).toVar(), alive = select(time.greaterThan(0).and(old.lessThan(1)).and(r(13).lessThan(k)), 1, 0), close = smoothstep(.35, 1.4, far), sz = min(mix(o.size[0], o.size[1], old.clamp(0, 1).pow(.7)).mul(r(7).mul(.9).add(.55)), far.mul(o.cap)).mul(alive).mul(close.mul(.5).add(.5)).toVar();
      vA.assign(vec4(old, sunAtG(p), smoothstep(0, .08, old).mul(smoothstep(1, .45, old)).mul(o.alpha).mul(r(8).mul(.5).add(.5)).mul(close).mul(min(1, k.mul(.6).add(.5))), far)); vS.assign(vec3(dot(water.sun, X), dot(water.sun, Y), dot(water.sun, e))); vU.assign(vec3(X.y, Y.y, e.y)); vT.assign(uv().add(vec2(r(11).mul(4).floor(), o.row)).div(4));
      return p.add(X.mul(positionGeometry.x.mul(sz))).add(Y.mul(positionGeometry.y.mul(sz.add(speed.mul(o.thin ? .035 : 0).mul(alive)))));
    })();
    water.paint(mat, {vA, vS, vU, vT, thin: o.thin, soft: o.soft, lit: .12}); id++; const m = new THREE.Mesh(g, mat); m.name = 'jets'; m.renderOrder = 8 + id; m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.userData = {noAO: true, always: true}; m.visible = false; water.meshes.push(m); water.meshes[0].parent.add(m);
  }
  /** one moment of throwing, in world meters and meters a second */
  const jet = (name, t, p, v, b, k, spread) => { const s = sets[name].put, w = s.w[s.n = (s.n + 1) % s.w.length]; w.x = p[0]; w.y = p[1]; w.z = p[2]; w.t = t; w.vx = v[0]; w.vy = v[1]; w.vz = v[2]; w.bx = b[0]; w.by = b[1]; w.bz = b[2]; w.k = k; w.spread = spread; };
  let last = -9, was = null, fan = 0, edge = 0, land = 0, spit = 0, burst = 0, wasT = 0, flip = 1; const p = [0, 0, 0], v = [0, 0, 0], b = [0, 0, 0], F = [0, 0, 0], N = [0, 0, 0], R = [0, 0, 0], q = [0, 0];
  const at = (o, f, n, r) => { for (let i = 0; i < 3; i++) o[i] = (i ? i === 1 ? was.y : was.z : was.x) + F[i] * f + N[i] * n + R[i] * r; return o; }, dir = (o, f, n, r) => { for (let i = 0; i < 3; i++) o[i] = F[i] * f + N[i] * n + R[i] * r; return o; };
  /** S: the drawn rider. Every thirtieth of a second one more moment is written down */
  const follow = (ride, S, news) => {
    const t = now.t; for (const n of news) { if (n.what === 'style' && n.lip) fan = .34; if (n.what === 'land') land = .12; if (n.what === 'open') spit = .95; if (n.what === 'splash') burst = n.small ? .25 : 1; if (n.what === 'dive') burst = .8; if (n.what === 'stumble') burst = 1.1; if (n.what === 'up') burst = .5; }
    if (was && (t < last || t - last > .5 || hypot(S.x - was.x, S.z - was.z) > 6)) was = null; if (!was) { was = {x: S.x, y: S.y, z: S.z}; last = t; return; } const dt = t - last; if (dt < GAP) return; last = t;
    for (let i = 0; i < 1; i++) { b[0] = (S.x - was.x) / dt; b[1] = (S.y - was.y) / dt; b[2] = (S.z - was.z) / dt; } was.x = S.x; was.y = S.y; was.z = S.z; const c = Cos(S.pitch ?? 0); F[0] = Sin(S.th) * c; F[1] = Sin(S.pitch ?? 0); F[2] = -Cos(S.th) * c; N[0] = S.ux; N[1] = S.uy; N[2] = S.uz; R[0] = F[1] * N[2] - F[2] * N[1]; R[1] = F[2] * N[0] - F[0] * N[2]; R[2] = F[0] * N[1] - F[1] * N[0];
    const carry = [b[0] * .5, b[1] * .35, b[2] * .5]; flip = -flip;
    if (ride.part === 'wave' && (ride.mode === 'wave' || ride.mode === 'stand') || ride.part === 'in' && ride.mode === 'wave') {
      const side = -Math.sign(ride.turn || 1), hard = clamp01((abs(ride.turn) * ride.v - 5) / 15), down = ride.air ? 0 : 1, trim = .10 + .16 * clamp01((ride.v - 4) / 6);
      if (down && !fan) {   // one fan that stands on the rail: moment by moment it is thrown from the tail (steep and back), the middle and the front of the board (flat and ahead), with little scatter of its own. Thrown from one point in all directions it was a ball of fur
        const k = Math.max(trim, hard), e = edge = (edge + 1) % 3, f = [-.80, -.38, .06][e], back = [-1.5, -.2, .9][e] * (.4 + .6 * hard), up = [3.5, 2.5, 1.5][e], out = [3.0, 4.3, 4.8][e], x = side * .22; jet('drops', t, at(p, f, .02, x), dir(v, back, 1.0 + up * hard, side * (.9 + out * hard)), carry, k, .30 + .50 * hard);
        if (hard > .15) { jet('sheet', t, at(p, f + .1, .01, x), dir(v, back * .7, .7 + up * .72 * hard, side * (1.0 + out * .72 * hard)), carry, hard, .18 + .32 * hard); if (hard > .3 && !e) jet('mist', t, at(p, -.5, .1, side * .5), dir(v, -.3, .8 + 1.5 * hard, side * (1 + 2.6 * hard)), carry, hard * .40, .8); } }
      if (fan > 0) { fan = Math.max(0, fan - dt); const k = .55 + .45 * ss(0, .3, fan); v[0] = -X3[0] * 2.6 + S3[0] * 1.2; v[1] = 3.2 + 2.6 * k; v[2] = -X3[1] * 2.6 + S3[1] * 1.2; for (let i = 0; i < 2; i++) jet('drops', t, at(p, -.5 + i * .5, -.1, side * .15), v, carry, 1, 1.7); jet('sheet', t, at(p, -.3, -.1, 0), v, carry, 1, 1.1); if (flip > 0) jet('mist', t, at(p, -.4, 0, 0), v, carry, .9, 1); }
      if (land > 0) { land = Math.max(0, land - dt); jet('drops', t, at(p, .2, 0, flip * .22), dir(v, .6, 2.2, flip * 2.8), carry, .9, .9); jet('sheet', t, at(p, -.1, 0, flip * .22), dir(v, 0, 1.6, flip * 2.6), carry, .8, .6); }
      if (ride.part === 'in') { jet('drops', t, at(p, -.6, 0, flip * .2), dir(v, 0, 1.2, flip * 1.4), carry, .16, .6);
        // the white wave behind him: drops leap from its crest and mist hangs over it, on both sides of him
        const w = ride.free && ride.shoal ? ride.shoal(S.x, S.z) : null; if (w && w.white > .3 && w.out > 5) { const run = w.v, c = Cos(S.th), s = Sin(S.th); for (const name of ['drops', flip > 0 ? 'sheet' : 'mist', 'drops']) { const along = (random() - .5) * (name === 'mist' ? 13 : 11), back = w.front - .3 - random() * 1.5; p[0] = S.x + s * back + c * along; p[2] = S.z - c * back + s * along; const y = ride.shoal(p[0], p[2]).y; p[1] = y + .05; v[0] = s * run * (.7 + .5 * random()); v[1] = name === 'mist' ? .5 : 1.2 + 1.5 * random(); v[2] = -c * run * (.7 + .5 * random()); b[0] = b[1] = b[2] = 0; jet(name, t, p, v, b, w.white * (name === 'mist' ? .85 : .5), name === 'mist' ? .9 : .8); } } }
      if (ride.touch?.k > .3) { p[0] = ride.touch.x; p[1] = ride.touch.y; p[2] = ride.touch.z; jet('drops', t, p, dir(v, -.4, .8, -.3), carry, .22 * ride.touch.k, .4); }   // the hand that trails in the wall
    } else if (ride.mode === 'paddle' || ride.mode === 'walk' && ride.part === 'wade' && ride.out() > -.6) { if (random() < .5) jet('drops', t, at(p, ride.mode === 'paddle' ? .5 : .1, .02, flip * .3), dir(v, -.3, 1.0, flip * .5), [0, 0, 0], .14, .5); }
    if (burst > 0) { jet('drops', t, at(p, .3, .05, flip * .2), dir(v, .8, 2.8 * burst + .6, flip * 1.6), [b[0] * .3, 0, b[2] * .3], Math.min(1, burst), 1.3); jet('sheet', t, at(p, .2, 0, -flip * .2), dir(v, .4, 2.0 * burst + .5, -flip * 1.4), [b[0] * .3, 0, b[2] * .3], Math.min(1, burst), .8); burst = Math.max(0, burst - dt * 3.2); }
    if (spit > 0) {   // the air shut in behind the rider leaves through the only door there is
      spit = Math.max(0, spit - dt); const H = now.high, s = S.ws - .6 - random() * 3.4; toWorld((S.wx ?? 0) + (random() - .3) * .5 * H, s, q); const go = 7 + 5 * ss(0, .7, spit); v[0] = S3[0] * go + X3[0] * .5; v[1] = .4; v[2] = S3[1] * go + X3[1] * .5; for (const n of ['mist', 'sheet', 'drops', 'drops']) { p[0] = q[0]; p[1] = SEA + H * (.24 + .4 * random()); p[2] = q[1]; jet(n, t, p, v, carry, n === 'mist' ? 1 : .8, n === 'mist' ? 1.4 : 1.9); } }
    wasT = t; void wasT; void fract;
  };
  const upload = () => { for (const n in sets) { const {P, V, B, put} = sets[n]; for (let i = 0; i < put.w.length; i++) { const w = put.w[i], dx = w.x - base[0] - X3[0] * now.ox, dz = w.z - base[1] - X3[1] * now.ox; P.array[i].set(dx * X3[0] + dz * X3[1], w.y - SEA, dx * S3[0] + dz * S3[1], w.t); V.array[i].set(w.vx * X3[0] + w.vz * X3[1], w.vy, w.vx * S3[0] + w.vz * S3[1], w.k); B.array[i].set(w.bx * X3[0] + w.bz * X3[1], w.by, w.bx * S3[0] + w.bz * S3[1], w.spread); } } };
  const clear = () => { for (const n in sets) for (const w of sets[n].put.w) { w.t = -99; w.k = 0; w.y = -99; } was = null; fan = land = spit = burst = 0; };
  void max; return {follow, upload, clear, jet, sets};
}
