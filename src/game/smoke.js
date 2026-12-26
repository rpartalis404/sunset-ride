// THE BREAK ON THE LOG, the part a body cannot do: smoke that lights up against the low sun, the thin blue thread from the ember, three rings, and the small flame that shows a face in the dusk.
//   const smoke = makeSmoke()     once per picture, after the camera: smoke.update(dt, body.treating, camera)     smoke.clear(): another place
// treating comes from src/rider/treats.js: mouth {x, y, z, th}, hand (the glowing tip), fire (the top of the lighter), puff, ember, flame, lit from 0 to 1. Two small meshes, and only while there is something to see.
import * as THREE from 'three/webgpu';
import {vec2, vec3, float, attribute, varying, max, mix, dot, normalize, pow, exp, abs, smoothstep, positionWorld, cameraPosition} from 'three/tsl';
import {noi} from '../shared/noise.js';
import {scene, sunU, sunC, dayC} from '../shared/sky.js';
import {mapAt, sunAtPoint} from '../shared/canopy.js';
import {lampU, lampC} from '../rider/kit.js';
const {sin, cos, min, PI, sqrt, hypot} = Math, PUFFS = 76, LINE = 46, BEAT = .055, LONG = LINE * BEAT, RINGS = [13.42, 13.80, 14.20], WIND = [-.17, .015, .10];   // rings: in the middle of the three small breaths of treats.js. The wind of a good evening blows from the land out to sea
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const smokeM = (() => {
  const m = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide}), Q = attribute('look4', 'vec4'), T = attribute('thin2', 'vec2'), q = varying(Q.xy), kind = varying(Q.z), seed = varying(Q.w), thin = varying(T.x), life = varying(T.y);
  const p = positionWorld, wisps = noi(vec2(p.x.mul(.62).add(p.z.mul(.78)), p.y.mul(1.15).sub(p.x.mul(.2))).mul(.95)).r.mul(.72).add(noi(vec2(p.z.mul(.6).sub(p.x.mul(.8)), p.y).mul(2.3).add(.37)).r.mul(.28)), tear = life.mul(.40).add(.17);   // all cards of a breath share these wisps: what each card had for itself, the many of them only smeared
  const r2 = dot(q, q), cloud = noi(q.mul(.21).add(vec2(seed.mul(7.13), seed.mul(3.37).add(life.mul(.06))))).r, puff = max(float(1).sub(r2), 0).pow(1.35).mul(smoothstep(.24, .72, cloud)).mul(smoothstep(tear, tear.add(.26), wisps)).mul(1.45);
  const ring = exp(r2.sqrt().sub(.70).div(.115).pow(2).negate()).mul(cloud.mul(.9).add(.35)), side = abs(q.x), torn = smoothstep(.30, .62, noi(vec2(q.x.mul(.05).add(seed), q.y.mul(.16))).r);
  const thread = exp(side.sub(.60).div(.24).pow(2).negate()).mul(.80).add(max(float(1).sub(side), 0).mul(.42)).mul(smoothstep(1, .84, side)).mul(mix(float(1), torn, smoothstep(.12, .75, life)));
  m.opacityNode = mix(mix(puff, ring, smoothstep(.4, .6, kind)), thread, smoothstep(1.4, 1.6, kind)).mul(thin).clamp(0, 1);
  const into = pow(max(dot(normalize(p.sub(cameraPosition)), sunU), 0), 5); m.colorNode = vec3(.84, .88, .95).mul(dayC.mul(.70).add(sunC.mul(sunAtPoint(p, mapAt(p.xz).r)).mul(into.mul(1.9).add(.34)))); return m;
})();
const fireM = (() => {
  const m = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending}), Q = attribute('look4', 'vec4'), q = varying(Q.xy), flame = varying(Q.z), much = varying(Q.w), r2 = dot(q, q), glow = exp(r2.mul(-5.5)).mul(max(float(1).sub(r2), 0));
  const y = q.y.mul(.5).add(.5).clamp(0, 1), wide = y.add(.02).sqrt().mul(float(1).sub(y).max(0).pow(.75)).mul(1.15), in1 = smoothstep(1, .30, abs(q.x).div(wide.add(.001))), body = in1.mul(smoothstep(0, .10, y)), tone = mix(vec3(.10, .22, .95), mix(vec3(2.6, 1.05, .20), vec3(3.2, 2.1, .85), in1), smoothstep(.10, .34, y));
  m.colorNode = mix(vec3(2.4, .62, .11).mul(glow), tone.mul(body), smoothstep(.4, .6, flame)).mul(much); m.opacityNode = float(1); return m;
})();
export function makeSmoke() {
  const mesh = (name, mat, n, ix, thin) => { const g = new THREE.BufferGeometry(), A = (k, size) => { const a = new THREE.BufferAttribute(new Float32Array(n * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, at = A('position', 3), look = A('look4', 4), th = thin ? A('thin2', 2) : null; g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = new THREE.Mesh(g, mat); m.name = name; m.renderOrder = 2.4; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.userData = {always: true, noAO: true}; scene.add(m); return {m, g, at, look, th}; };
  const CARD = [[-1, -1], [1, -1], [1, 1], [-1, 1]], quad = i => [0, 1, 2, 0, 2, 3].map(k => i * 4 + k), ix = []; for (let i = 0; i < PUFFS; i++) ix.push(...quad(i)); for (let i = 0; i + 1 < LINE; i++) { const a = PUFFS * 4 + i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const S = mesh('smoke', smokeM, PUFFS * 4 + LINE * 2, ix, true), F = mesh('ember and flame', fireM, 12, [...quad(0), ...quad(1), ...quad(2)], false), dirty = [S.at, S.look, S.th, F.at, F.look];
  const P = Array.from({length: PUFFS}, () => ({x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, born: -99, long: 1, seed: 0, ring: 0, thick: 0, r0: 0, grow: 0, turn: 0})), L = Array.from({length: LINE}, () => ({x: 0, y: 0, z: 0, born: -99, lit: 0})), C = new Float32Array(LINE * 3);
  let clock = 0, next = 0, head = 0, beat = 0, due = 0, until = -1, was = 0, leaps = 0, n = 7, mine = false; const rnd = () => { const h = sin(++n * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); };
  /** one card of breath. hard: how fast it leaves the lips */
  const breathe = (m, hard, ring, dt) => {
    const p = P[next]; next = (next + 1) % PUFFS; const th = m.th + (ring ? 0 : (rnd() - .5) * .34), fx = sin(m.th), fz = -cos(m.th), up = ring ? .10 : -.06 + (rnd() - .5) * .22, v = hard * (ring ? 1 : .72 + .5 * rnd()), late = ring ? 0 : dt * rnd();
    p.x = m.x + fx * .022; p.y = m.y; p.z = m.z + fz * .022; p.vx = sin(th) * v; p.vy = up * v; p.vz = -cos(th) * v; p.born = clock - late; p.seed = rnd(); p.ring = ring; p.long = ring ? 2.5 : 3.1 + 1.7 * rnd(); p.thick = ring ? .85 : .50 + .22 * rnd(); p.r0 = ring ? .016 : .011; p.grow = ring ? .066 : .120 + .075 * rnd(); p.turn = (rnd() - .5) * 1.2; until = Math.max(until, clock + p.long);
  };
  const clear = () => { until = -1; was = 0; for (const p of P) p.born = -99; for (const p of L) p.born = -99; S.m.visible = F.m.visible = false; if (mine) { lampC.value.setRGB(0, 0, 0); mine = false; } };
  const update = (dt, T, cam) => {
    clock += dt; const on = T && T.what === 'smoke' && T.t > 0, t = on ? T.t : 0; if (T && T.leaps !== leaps) { leaps = T.leaps; was = t; }
    if (on && dt > 0) {
      if (!T.then && t > RINGS[0] - .3 && t < RINGS[2] + .3) { for (const r of RINGS) if (was < r && t >= r) breathe(T.mouth, .92, 1, dt); due = 0; } else if (T.puff > .03) for (due += dt * 34 * T.puff ** .7; due > 1; due--) breathe(T.mouth, .75 + 1.15 * T.puff, 0, dt);
      if (T.lit > .01) { beat += dt; const g = L[head]; if (beat >= BEAT || g.born < 0) { beat = 0; head = (head + 1) % LINE; } const h = L[head]; h.x = T.hand.x; h.y = T.hand.y; h.z = T.hand.z; h.born = clock; h.lit = T.lit * (.75 + .25 * T.ember); until = Math.max(until, clock + LONG); }
    } was = t;
    const flame = on ? T.flame : 0, ember = on ? T.ember : 0, shake = .80 + .12 * sin(clock * 31) + .08 * sin(clock * 47.3 + 1);
    if (flame > .01) { lampU.value.set(T.fire.x, T.fire.y + .018, T.fire.z, .95); const k = flame * shake; lampC.value.setRGB(2.3 * k, 1.12 * k, .40 * k); mine = true; } else if (ember > .32) { lampU.value.set(T.hand.x, T.hand.y, T.hand.z, .40); const k = (ember - .32) / .68; lampC.value.setRGB(1.5 * k, .42 * k, .09 * k); mine = true; } else if (mine) { lampC.value.setRGB(0, 0, 0); mine = false; }
    S.m.visible = clock < until; F.m.visible = ember > .01 || flame > .01; if (!S.m.visible && !F.m.visible) return; const e = cam.matrixWorld.elements, rx = e[0], ry = e[1], rz = e[2], ux = e[4], uy = e[5], uz = e[6], ex = e[12], ey = e[13], ez = e[14];
    if (S.m.visible) {
      const A = S.at.array, K = S.look.array, N = S.th.array;
      for (let i = 0; i < PUFFS; i++) { const p = P[i], a = clock - p.born, life = a / p.long, o = i * 4; if (a < 0 || life >= 1) { for (let k = 0; k < 4; k++) N[(o + k) * 2] = A[(o + k) * 3] = A[(o + k) * 3 + 1] = A[(o + k) * 3 + 2] = 0; continue; }
        const slow = p.ring ? 1.5 : 2.7, go = (1 - Math.exp(-a * slow)) / slow, w = a - (1 - Math.exp(-a * 1.1)) / 1.1, x = p.x + p.vx * go + WIND[0] * w, y = p.y + p.vy * go + (WIND[1] + .055) * w, z = p.z + p.vz * go + WIND[2] * w, r = p.r0 + p.grow * a ** .66, thin = p.thick * ss(0, .05, a) * (1 - life) ** 1.7 * (p.ring ? 1 : min(1, (.075 / r) ** .8)), c = cos(p.seed * 40 + p.turn * a), s = sin(p.seed * 40 + p.turn * a);
        let ax = rx, ay = ry, az = rz, bx = ux, by = uy, bz = uz; if (p.ring) { const l = hypot(p.vx, p.vz) || 1; ax = -p.vz / l; ay = 0; az = p.vx / l; bx = 0; by = 1; bz = 0; }
        for (let k = 0; k < 4; k++) { const [q0, q1] = CARD[k], q = o + k, h = (q0 * c - q1 * s) * r, v = (q0 * s + q1 * c) * r; A[q * 3] = x + ax * h + bx * v; A[q * 3 + 1] = y + ay * h + by * v; A[q * 3 + 2] = z + az * h + bz * v; K[q * 4] = q0; K[q * 4 + 1] = q1; K[q * 4 + 2] = p.ring; K[q * 4 + 3] = p.seed; N[q * 2] = thin; N[q * 2 + 1] = life; } }
      // the thread: each point goes up from where the tip was, straight at first, then in slow curls
      for (let i = 0; i < LINE; i++) { const p = L[(head - i + LINE) % LINE], a = clock - p.born, w = a - (1 - Math.exp(-a * 1.3)) / 1.3, curl = .050 * ss(.30, 1.7, a) * a, b = p.born; C[i * 3] = p.x + WIND[0] * w + curl * (sin(b * 5.3 + a * .9) + .5 * sin(b * 11.7 + 2)); C[i * 3 + 1] = p.y + .25 * a + .055 * a * a; C[i * 3 + 2] = p.z + WIND[2] * w + curl * (cos(b * 4.1 + 1.3 + a * .7) + .5 * sin(b * 9.2)); }
      for (let i = 0; i < LINE; i++) { const p = L[(head - i + LINE) % LINE], a = clock - p.born, life = a / LONG, j = Math.max(0, i - 1), k = Math.min(LINE - 1, i + 1), q = PUFFS * 4 + i * 2; let tx = C[k * 3] - C[j * 3], ty = C[k * 3 + 1] - C[j * 3 + 1], tz = C[k * 3 + 2] - C[j * 3 + 2]; if (hypot(tx, ty, tz) < 1e-4) { tx = 0; ty = 1; tz = 0; }
        const vx = C[i * 3] - ex, vy = C[i * 3 + 1] - ey, vz = C[i * 3 + 2] - ez; let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx; const l = sqrt(sx * sx + sy * sy + sz * sz) || 1, half = .0030 + .018 * a ** 1.4, thin = a > LONG || p.born < 0 ? 0 : p.lit * .72 * ss(-.01, .03, a) * Math.exp(-a * .75) * (1 - ss(.72, 1, life)); sx *= half / l; sy *= half / l; sz *= half / l;
        for (let m = 0; m < 2; m++) { const g = m ? 1 : -1, v = q + m; A[v * 3] = C[i * 3] + sx * g; A[v * 3 + 1] = C[i * 3 + 1] + sy * g; A[v * 3 + 2] = C[i * 3 + 2] + sz * g; K[v * 4] = g; K[v * 4 + 1] = p.born; K[v * 4 + 2] = 2; K[v * 4 + 3] = .37; N[v * 2] = thin; N[v * 2 + 1] = life; } }
    }
    if (F.m.visible) { const A = F.at.array, K = F.look.array, put = (i, c, w, h, lift, fire, much, lean) => { for (let k = 0; k < 4; k++) { const [q0, q1] = CARD[k], q = i * 4 + k, x = q0 * w + (q1 + 1) * lean, y = q1 * h + lift; A[q * 3] = c.x + rx * x + (fire ? 0 : ux * y); A[q * 3 + 1] = c.y + (fire ? y : ry * x + uy * y); A[q * 3 + 2] = c.z + rz * x + (fire ? 0 : uz * y); K[q * 4] = q0; K[q * 4 + 1] = q1; K[q * 4 + 2] = fire; K[q * 4 + 3] = much; } };
      put(0, T.hand, .0075, .0075, 0, 0, 1.5 * ember, 0); put(1, T.hand, .038, .038, 0, 0, .16 * ember * ember, 0); put(2, T.fire, .0062, .0145 * (.86 + .2 * shake), .0125, 1, flame * shake, .0011 * sin(clock * 19)); }
    for (const a of dirty) a.needsUpdate = true;
  };
  return {update, clear, meshes: [S.m, F.m], get on() { return S.m.visible; }};
}
