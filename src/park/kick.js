// WHAT THE BACK WHEEL THROWS UP: when it steps out in a tight bend, or the bike comes down hard, on anything but asphalt: a low cloud of dust that lights up against the sun, crumbs of earth and a few leaves. One mesh of 60 small cards; the shader moves them, here only their births are written down.
import * as THREE from 'three/webgpu';
import {vec2, vec3, float, attribute, varying, uniform, uv, max, min, step, mix, dot, length, normalize, pow, exp, sin, cos, clamp, smoothstep, cross, positionWorld, cameraPosition} from 'three/tsl';
import {noi} from '../shared/noise.js';
import {tU} from '../shared/base.js';
import {scene, sunU, sunC, dayC} from '../shared/sky.js';
import {mapAt, sunAtPoint} from '../shared/canopy.js';
import {rnd, lerp} from './craft.js';
const N = 60, CLOUDS = 38, SOIL = {dirt: [.30, .205, .125], gravel: [.33, .275, .20], chips: [.235, .150, .085], grass: [.20, .155, .080], sand: [.42, .34, .235], steps: [.26, .19, .125]};
const soilU = uniform(new THREE.Vector3(...SOIL.dirt));
/* born4 = where and when it was born, go4 = its first speed and a number of its own (from 2 on: crumbs, from 3 on: leaves) */
const kickM = (() => { const m = new THREE.MeshBasicNodeMaterial({transparent: true, forceSinglePass: true, depthWrite: false, side: THREE.DoubleSide}), A = attribute('born4', 'vec4'), V = attribute('go4', 'vec4'), q = uv(), age = max(tU.sub(A.w), 0), solid = step(2, V.w), leaf = step(3, V.w), seed = V.w.fract();
  const slow = float(1).sub(exp(age.mul(-3.1))).div(3.1), drop = age.mul(age).mul(4.6), cloud = A.xyz.add(V.xyz.mul(slow)).add(vec3(0, age.mul(.16), 0)), crumb = A.xyz.add(V.xyz.mul(age)).sub(vec3(0, mix(drop, drop.mul(.42), leaf), 0)), at0 = mix(cloud, crumb, solid), at = vec3(at0.x, max(at0.y, A.y.add(.012)), at0.z);
  const life = clamp(age.div(mix(seed.mul(.5).add(.85), float(1.0), solid)), 0, 1), size = mix(life.pow(.55).mul(.62).add(.09).mul(seed.mul(.7).add(.65)), mix(seed.mul(.013).add(.007), seed.mul(.016).add(.020), leaf), solid), eye = normalize(at.sub(cameraPosition)), side = normalize(cross(eye, vec3(0, 1, 0))), up = cross(side, eye), turn = age.mul(seed.mul(14).sub(7)).add(seed.mul(40)), c = cos(turn), s = sin(turn), k = vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c)).mul(mix(float(1), sin(age.mul(9).add(seed.mul(30))).mul(.6).add(.5), leaf)));
  m.positionNode = at.add(side.mul(k.x).mul(size)).add(up.mul(k.y).mul(size).mul(mix(float(.72), float(1), solid)));
  const L = varying(life), G = varying(A.y), U = varying(q), Z = varying(solid), F = varying(leaf), E = varying(seed), p = positionWorld, D = length(p.sub(cameraPosition)), toSun = pow(max(dot(normalize(p.sub(cameraPosition)), sunU), 0), 4), lit = sunAtPoint(p, mapAt(p.xz).r), light = dayC.mul(.62).add(sunC.mul(lit).mul(toSun.mul(mix(float(2.1), float(.5), Z)).add(.50)));
  const r = dot(U, U), soft = max(float(1).sub(r), 0).pow(1.5).mul(noi(U.mul(.34).add(vec2(E.mul(7), L.mul(.07)))).r.sub(.22).mul(1.7).clamp(0, 1)).mul(smoothstep(0, .06, L)).mul(float(1).sub(L).pow(1.15)).mul(1.15).mul(smoothstep(.5, 1.6, D)).mul(smoothstep(-.02, .24, p.y.sub(G))), hard = step(mix(r, U.x.mul(U.x).add(U.y.mul(U.y).mul(3.2)), F), .92).mul(smoothstep(1, .8, L));
  const tone = mix(soilU.mul(1.8), mix(soilU.mul(.62), mix(vec3(.36, .20, .06), vec3(.20, .17, .05), E), F), Z); m.colorNode = tone.mul(light); m.opacityNode = mix(soft, hard, Z); return m; })();
export function makeKick(way, park) {
  const g = new THREE.BufferGeometry(), uvs = new Float32Array(N * 8), born = new Float32Array(N * 16), go = new Float32Array(N * 16), ix = new Uint16Array(N * 6), zero = new Float32Array(N * 12);
  for (let i = 0; i < N; i++) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((c, k) => { uvs.set(c, (i * 4 + k) * 2); born[(i * 4 + k) * 4 + 1] = -500; born[(i * 4 + k) * 4 + 3] = -99; }); ix.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6); }
  const A = (n, a, s) => { const b = new THREE.BufferAttribute(a, s); g.setAttribute(n, b); return b; }; A('position', zero, 3); A('uv', uvs, 2); const fromA = A('born4', born, 4), goA = A('go4', go, 4); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const mesh = new THREE.Mesh(g, kickM); mesh.name = 'dust behind the wheel'; mesh.renderOrder = 2.2; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.userData = {always: true, noAO: true}; scene.add(mesh);
  let nextCloud = 0, nextCrumb = CLOUDS, due = 0, dueC = 0, until = -9, n = 0;
  const birth = (i, x, y, z, t, vx, vy, vz, kind) => { for (let k = 0; k < 4; k++) { const o = (i * 4 + k) * 4; born[o] = x; born[o + 1] = y; born[o + 2] = z; born[o + 3] = t; go[o] = vx; go[o + 1] = vy; go[o + 2] = vz; go[o + 3] = kind + rnd(n + 77) * .98; } n++; fromA.needsUpdate = goA.needsUpdate = true; until = t + 1.5; };
  /** one card. out = to which side it flies (1 right), v = the bike's speed, hard 0..1 */
  const throwOne = (cloud, S, t, out, v, hard) => { const c = Math.cos(S.th), s = Math.sin(S.th), r = k => rnd(n * 5 + k), back = .55 + .25 * r(0), wide = out * (.05 + .10 * r(1)), x = S.x - s * back + c * wide, z = S.z + c * back + s * wide, y = way.ground(x, z) + .03, f = v * (cloud ? .30 : .42) * (.7 + .5 * r(2)), o = out * lerp(.7, cloud ? 2.3 : 3.0, r(3)) * hard, i = cloud ? nextCloud : nextCrumb; if (cloud) nextCloud = (nextCloud + 1) % CLOUDS; else nextCrumb = CLOUDS + (nextCrumb + 1 - CLOUDS) % (N - CLOUDS);
    birth(i, x, y, z, t, s * f + c * o, cloud ? .45 + .95 * r(4) * hard : 1.0 + 1.9 * r(4) * hard, -c * f + s * o, cloud ? 0 : r(5) < .3 ? 3 : 2); };
  const update = (dt, heard) => { const {S, t, news, ride} = heard, what = park.what[Math.floor(S.s)] ?? 'asphalt', soil = SOIL[what]; if (t < until - 9) until = -9;
    if (soil && !S.air && !heard.still) { const d = ride?.drift ?? 0, a = Math.abs(d), v = ride?.v ?? 9; if (a > .25 && dt > 0) { soilU.value.set(...soil); const e = Math.min(dt, .05) * a; for (due += e * 34; due > 1; due--) throwOne(true, S, t, -Math.sign(d), v, .5 + .5 * a); for (dueC += e * 30; dueC > 1; dueC--) throwOne(false, S, t, -Math.sign(d), v, .5 + .5 * a); }
      for (const q of news) if (q.what === 'land' && q.hit > .38) { soilU.value.set(...soil); const h = Math.min(1, q.hit); for (let k = 0; k < 2 + 9 * h * h; k++) throwOne(true, S, t, (rnd(n * 3 + 1) - .5) * 1.7, v * (.5 + .9 * rnd(n * 3 + 2)), .25 + .45 * h); for (let k = 0; k < 7 * h; k++) throwOne(false, S, t, (rnd(n * 3 + 1) - .5) * 2, v * .8, .3 + .4 * h); } }
    mesh.visible = t < until; };
  return {mesh, update, leave() { until = -9; mesh.visible = false; }};
}
