// SANDERLINGS run along the wet edge of the sand just ahead of the surfer's feet and never get wet (reference/week.md, the sea). When the water comes they run up the beach, when it goes back they follow it down, stop and pick in the shining sand.
//   const flock = makeSanderlings({shore, surf, homes: [d, d], feet: () => the surfer {x, z}})       flock.update(dt, t, camera)  once a picture, t = the clock of the picture
import * as THREE from 'three/webgpu';
import {Fn, vec3, float, attribute, positionGeometry, normalGeometry, normalLocal, sin, cos, select, abs as Abs} from 'three/tsl';
import {scene} from '../shared/sky.js';
import {W, westOf, northOf, ss, rnd, clampTo} from '../shared/frame.js';
import {SEA} from '../shore/ground.js';
const N = 13, SIZE = 1.35, SLOPE = .0388, T = 12, RUN = 10.6, FAST = 3.5, {abs, min, max, hypot, atan2, PI, exp, floor} = Math, wrap = a => atan2(Math.sin(a), Math.cos(a));
/** one bird, 20 cm long, looking along +z, feet at 0. part: 0 body and head, 1 and 2 the legs */
function bird() {
  const P = [], Q = [], C = [], K = [], I = [];
  const egg = (x, y, z, rx, ry, rz, rows, cols, tint, part = 0) => { const k0 = P.length / 3; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const a = PI * i / rows, b = 2 * PI * j / cols, n = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)], l = hypot(n[0] / rx, n[1] / ry, n[2] / rz), p = [x + n[0] * rx, y + n[1] * ry, z + n[2] * rz]; P.push(...p); Q.push(n[0] / rx / l, n[1] / ry / l, n[2] / rz / l); C.push(...tint(n, p)); K.push(part); } for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = k0 + i * (cols + 1) + j, b = a + cols + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } };
  const back = [.40, .385, .37], white = [.86, .84, .80], dark = [.055, .05, .05], coat = n => { const k = ss(-.05, .40, n[1]); return white.map((v, i) => v + (back[i] - v) * k); };
  egg(0, .088, -.004, .034, .034, .066, 8, 12, coat); egg(0, .094, -.070, .017, .009, .046, 5, 8, () => dark); egg(0, .122, .050, .021, .021, .026, 6, 10, (n, p) => n[1] > .35 ? back : white); egg(0, .104, .034, .020, .026, .026, 5, 8, coat); egg(0, .117, .090, .0038, .0044, .026, 4, 6, () => dark);
  for (const s of [-1, 1]) { egg(s * .0175, .1255, .061, .0042, .0046, .0046, 3, 6, () => dark); egg(s * .011, .031, .004, .0036, .034, .0036, 4, 5, () => dark, s < 0 ? 1 : 2); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
export function makeSanderlings({shore, surf, homes, feet}) {
  const g = bird(), where = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), gait = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const a of [where, gait]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('stand', where); g.setAttribute('gait', gait); g.instanceCount = N;
  const m = new THREE.MeshStandardNodeMaterial({roughness: .85, metalness: 0}); m.colorNode = attribute('tint', 'vec3');
  m.positionNode = Fn(() => {   // gait: phase of the legs, how fast 0..1, how far the bill is down 0..1, size
    const A = attribute('stand', 'vec4'), G = attribute('gait', 'vec4'), part = attribute('part', 'float'), p = positionGeometry.toVar(), n = normalGeometry.toVar(), leg = part.greaterThan(.5), a = select(leg, sin(G.x.add(part.mul(Math.PI))).mul(G.y).mul(.95), G.z.mul(.60).add(G.y.mul(.12))).toVar(), hip = select(leg, float(.064), float(.078)), c = cos(a), s = sin(a);
    const turn = v => vec3(v.x, v.y.mul(c).sub(v.z.mul(s)), v.y.mul(s).add(v.z.mul(c))); p.assign(turn(p.sub(vec3(0, hip, 0))).add(vec3(0, hip.add(Abs(sin(G.x)).mul(G.y).mul(select(leg, float(0), float(.007)))), 0))); n.assign(turn(n));
    const S = sin(A.w), O = cos(A.w), out = v => vec3(v.x.mul(O).add(v.z.mul(S)), v.y, v.x.mul(S).sub(v.z.mul(O))); normalLocal.assign(out(n)); return out(p).mul(G.w).add(A.xyz); })();   // it looks along (sin th, -cos th), as everybody in this world does
  m.side = THREE.DoubleSide; const mesh = new THREE.Mesh(g, m); mesh.name = 'sanderlings'; mesh.frustumCulled = false; mesh.visible = false; mesh.castShadow = true; mesh.userData = {always: true, noAO: true}; scene.add(mesh);
  const B = Array.from({length: N}, (_, i) => ({i, a: 0, d: 0, va: 0, vd: 0, th: 0, leg: rnd(i) * 6, peck: 0, stop: 0, go: .3 + rnd(i + 40), gap: .5 + 1.5 * rnd(i + 3), row: (i - (N - 1) / 2) * .52 + (rnd(i + 11) - .5) * .7, size: SIZE * (.92 + .16 * rnd(i + 23)), id: [-9, -9], R: [0, 0], own: rnd(i + 31)}));
  let home = -1; const reach = (b, id) => { const k = id & 1; if (b.id[k] !== id) { b.id[k] = id; b.R[k] = surf.swash(b.d, id); } return b.R[k]; }, edge = (b, line, t) => { const id = floor(t / T), u = min(1, (t - id * T) / RUN); return line - reach(b, id) * 4 * u * (1 - u) / SLOPE; };
  /** as far down as it can stand and still be back up in time, however fast the water comes */
  const safe = (b, line, t) => { let a = 1e9; for (let q = 0; q <= 6.6; q += .55) a = min(a, edge(b, line, t + q) + FAST * .8 * q); return a - b.gap; };
  const me = {mesh, flock: B, update(dt, t0, camera) {
    const c = camera.position, ca = westOf(c.x, c.z), cd = northOf(c.x, c.z), k = homes.findIndex(q => abs(q - cd) < 90), on = k >= 0 && ca > 1700 && c.y < 14; mesh.visible = on; if (!on) { home = -1; return; }
    const t = surf.clock(t0), S = feet(), sa = westOf(S.x, S.z), sd = northOf(S.x, S.z), mid = clampTo(sd, homes[k] - 26, homes[k] + 26) + 7.2;
    if (home !== k) { home = k; for (const b of B) { b.d = mid + b.row; b.id[0] = b.id[1] = -9; b.a = safe(b, shore.line(b.d), t); b.va = b.vd = b.peck = 0; b.th = -PI / 2; } } dt = min(dt, .1); if (dt <= 0) return;
    for (const b of B) {
      const line = shore.line(b.d), most = safe(b, line, t), flee = b.a - most, near = hypot(b.a - sa, b.d - sd), shy = near < 4.4 ? (4.4 - near) * 1.6 : 0;
      b.go -= dt; if (b.go < 0) { b.stop = b.stop ? 0 : 1; b.go = b.stop ? .35 + .9 * rnd(b.i * 7 + floor(t * 3)) : .5 + 1.3 * rnd(b.i * 5 + floor(t * 2)); }
      // up the beach as fast as the water makes it, down after it in short runs, along the edge a little, and away from big feet
      let va = flee > 0 ? -min(FAST, flee * 7 + 1.0) : min(2.1 + .5 * b.own, -flee * 2.2) * (b.stop ? 0 : 1), vd = clampTo((mid + b.row - b.d) * .7, -1.6, 1.6) * (flee > .3 ? .35 : b.stop ? 0 : 1); if (shy) { vd += (b.d >= sd ? 1 : -1) * min(2.6, shy); }
      if (abs(va) < .16) va = 0; if (abs(vd) < .16) vd = 0; const q = 1 - exp(-dt * 11); b.va += (va - b.va) * q; b.vd += (vd - b.vd) * q; b.a += b.va * dt; b.d += b.vd * dt; const v = hypot(b.va, b.vd);
      if (v > .22) { const p = W(b.a + b.va, b.d + b.vd, 0), o = W(b.a, b.d, 0); b.th += clampTo(wrap(atan2(p[0] - o[0], -(p[2] - o[2])) - b.th), -13 * dt, 13 * dt); } b.leg += min(v / .040, 62) * dt; const run = ss(.1, 1.1, v), down = run < .2 && Math.sin(t * (7.5 + 3 * b.own) + b.i * 2.4) > .15 && Math.sin(t * .9 + b.i * 1.9) > -.35 ? 1 : 0; b.peck += (down - b.peck) * (1 - exp(-dt * 22));
      const p = W(b.a, b.d, 0), i = b.i * 4; where.array[i] = p[0]; where.array[i + 1] = shore.at(b.a, b.d) - .003; where.array[i + 2] = p[2]; where.array[i + 3] = b.th; gait.array[i] = b.leg; gait.array[i + 1] = run; gait.array[i + 2] = b.peck; gait.array[i + 3] = b.size;
    }
    where.needsUpdate = gait.needsUpdate = true;
  }}; void SEA; return me;
}
