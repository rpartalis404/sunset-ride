// THE CARS THAT DRIVE, drawn: the hatchback and the station wagon of src/street/cars.js, each car in its own paint, with wheels that turn and steer and a nose that dips when it brakes; and the light they carry with them.
//   const fleet = new Fleet(cars)      cars = traffic.cars (traffic.js); a cyclist (kind 2) is not drawn here
//   fleet.update(cx, cz, fx, fz, shade) before every picture: where the camera is and looks. For each body: near ones with windows one looks through, plain ones further off, and one that only throws the shadows; one draw for contact shade, one for all light
import * as THREE from 'three/webgpu';
import {attribute, varying, float, vec2, vec3, mix, select, max, abs, dot, length, normalize, smoothstep, exp, clamp, step, floor, fract, sin, cos, cameraPosition} from 'three/tsl';
import {scene, nightU, fogU, fogMix, toView, depthN} from '../shared/sky.js';
import {carParts, carLook, LAMPS, PAINT} from '../street/cars.js';
import {hex} from '../shared/frame.js';
import {listed, send} from './lights.js';
import {LIGHT} from '../shared/device.js';
const CAP = 20, COLORS = PAINT.map(hex), FAR = 320, NEAR = 26, SHADOW = 135, ROLL = [.35 / .298, .39 / .315];   // ROLL: traffic.js counts the turns of bigger wheels than these
/** the evening as the lamps feel it: 0 in the sun, 1 at night or in the fog */
const dark = max(smoothstep(.25, .95, nightU), fogMix.mul(.85));
/** from the car's own space (x to its left, y up, z ahead) into the world. place = [x, y, z, heading], move = [slope, wheel angle, steer, dive] */
const tip = (p, m) => { const c = cos(m.x), s = sin(m.x); return vec3(p.x, p.y.mul(c).add(p.z.mul(s)), p.z.mul(c).sub(p.y.mul(s))); }, head = (p, th) => { const c = cos(th), s = sin(th); return vec3(p.z.mul(s).sub(p.x.mul(c)), p.y, p.z.mul(c).add(p.x.mul(s)).negate()); };
const buffer = (g, name, n) => listed(g, name, CAP, n);
const instanced = (from, names) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(from.index); for (const k of names) g.setAttribute(k, from.attributes[k]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.instanceCount = 1; return g; };
const show = (mesh, n, lists) => { mesh.visible = n > 0; mesh.geometry.instanceCount = n; if (n) for (let i = 0; i < lists.length; i++) send(lists[i], n); };

const PARTS = ['position', 'normal', 'tone', 'surf', 'drawn'];
/** light version: paint, glass and tires as plain colors, and the red of the brakes. A tenth of the long program */
function short(tail) {
  const tone = varying(attribute('tone', 'vec4')), code = tone.w.add(.02), own = fract(code).sub(.02).mul(2).clamp(0, 1), m = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide, metalness: 0}); m.colorNode = mix(tone.rgb, varying(attribute('paintColor', 'vec3')), own); m.roughnessNode = varying(attribute('surf', 'vec4').x).clamp(.2, 1); m.emissiveNode = vec3(2.6, .16, .05).mul(step(abs(floor(code).sub(4)), .4)).mul(varying(tail)); return {solid: m, glass: m};
}
/** the two materials of a car, moved by the four lists: place, going, look, paintColor */
function moving() {
  const place = attribute('place', 'vec4'), move = attribute('going', 'vec4'), look = attribute('look', 'vec2'), both = LIGHT ? short(look.y) : carLook({ahead: vec2(sin(place.w), cos(place.w).negate()), head: look.x.mul(mix(.20, .85, dark)), tail: look.y.mul(mix(.55, 1, dark))});
  const p = attribute('position', 'vec3'), n = attribute('normal', 'vec3'), own = attribute('drawn', 'vec4').zw, wheel = step(.99, attribute('surf', 'vec4').w), front = step(0, p.z);
  // a wheel rolls about its axle, the two in front steer; everything else dips when the car brakes
  const axle = vec3(p.x.sign().mul(.70), p.y.sub(own.y), p.z.sub(own.x)), roll = q => { const c = cos(move.y), s = sin(move.y); return vec3(q.x, q.y.mul(c).sub(q.z.mul(s)), q.y.mul(s).add(q.z.mul(c))); }, steer = q => { const a = move.z.mul(front), c = cos(a), s = sin(a); return vec3(q.x.mul(c).add(q.z.mul(s)), q.y, q.z.mul(c).sub(q.x.mul(s))); };
  const P = mix(vec3(p.x, p.y.sub(p.z.mul(move.w)), p.z), steer(roll(p.sub(axle))).add(axle), wheel), N = mix(n, steer(roll(n)), wheel);
  for (const m of [both.solid, both.glass]) { m.positionNode = head(tip(P, move), place.w).add(place.xyz); m.normalNode = toView(varying(head(tip(N, move), place.w))); } return both;
}
/** one body in one version. how: 0 near, 1 further off, 2 the shadow alone, seen only by the lamp of the sun */
function bodyMesh(kind, how, {solid, glass}) {
  const q = carParts()[kind], lists = [], add = (geometry, m) => { const g = instanced(geometry, PARTS); if (!lists.length) lists.push(buffer(g, 'place', 4), buffer(g, 'going', 4), buffer(g, 'look', 2), buffer(g, 'paintColor', 3)); else ['place', 'going', 'look', 'paintColor'].forEach((k, i) => g.setAttribute(k, lists[i])); const mesh = new THREE.Mesh(g, m); mesh.name = 'driving cars'; mesh.frustumCulled = false; mesh.castShadow = how === 2; mesh.receiveShadow = how < 2; mesh.matrixAutoUpdate = false; mesh.userData = {always: true, noAO: how > 0}; if (how === 2) mesh.layers.set(2); else if (!how && m === solid) mesh.layers.enable(1); scene.add(mesh); return mesh; };
  const mesh = add(how ? q.middle : q.near, solid), more = how ? null : add(q.glass, glass); return {mesh, more, lists, n: 0};
}

/* ---- light: a soft star on every lamp that is seen from its own side, and two beams on the road. By day only a glint, at dusk and in fog wide and warm ---- */
function lightMesh() {
  const q = [], card = [], index = [], quad = (x, k) => { const b = q.length / 2; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.push(u, v); card.push(x, k); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); }; for (const x of [1, -1]) { quad(x, 0); quad(x, 1); }
  { const b = q.length / 2, n = 6; for (let j = 0; j <= n; j++) for (let i = 0; i <= 2; i++) { q.push(i - 1, j / n); card.push(0, 2); } for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) { const a = b + j * 3 + i; index.push(a, a + 1, a + 4, a, a + 4, a + 3); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(q.length / 2 * 3), 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('card', new THREE.Float32BufferAttribute(card, 2)); g.setIndex(index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.instanceCount = 1;
  const lists = [buffer(g, 'place', 4), buffer(g, 'going', 4), buffer(g, 'look', 4)], m = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide});
  const Q = attribute('q', 'vec2'), C = attribute('card', 'vec2'), place = attribute('place', 'vec4'), move = attribute('going', 'vec4'), look = attribute('look', 'vec4'), big = look.z, isPool = step(1.5, C.y), isTail = step(.5, C.y).mul(isPool.oneMinus());
  // the lamp itself
  const at = i => mix(mix(float(LAMPS[0].head[i]), float(LAMPS[1].head[i]), big), mix(float(LAMPS[0].tail[i]), float(LAMPS[1].tail[i]), big), isTail), lamp = vec3(C.x.mul(at(0)), at(1), at(2)), O = head(tip(lamp, move), place.w).add(place.xyz).toVar(), e = cameraPosition.sub(O).toVar(), l = length(e).max(.1).toVar(), to = e.div(l), ahead = vec3(sin(place.w), 0, cos(place.w).negate()), facing = dot(to, ahead).mul(mix(1, -1, isTail));
  const through = select(fogU.greaterThan(0), exp(depthN(to.negate(), l).mul(-.62)), 1), size = clamp(l.mul(mix(.016, .030, fogMix)), .20, mix(1.0, 2.5, fogMix)).mul(mix(.62, 1, dark)).mul(mix(1, .8, isTail)), bright = smoothstep(.02, .80, facing).mul(mix(look.x, look.y, isTail)).mul(mix(.30, 1, dark)).mul(through).mul(smoothstep(FAR, FAR * .7, l)).toVar();
  const side = normalize(vec3(to.z, 0, to.x.negate())), up = normalize(to.cross(side)), star = O.add(to.mul(.10)).add(side.mul(Q.x).add(up.mul(Q.y)).mul(size).mul(step(.004, bright)));
  // the beams, laid on the road a hand above it
  const z = Q.y.mul(13).add(2.6), beam = vec3(Q.x.mul(z.mul(.11).add(1.25)), z.mul(.006).add(.05), z), B = head(tip(beam, move), place.w).add(place.xyz), fromB = cameraPosition.sub(B), lb = length(fromB).max(.1), poolOn = look.x.mul(dark).mul(select(fogU.greaterThan(0), exp(depthN(fromB.div(lb).negate(), lb).mul(-1)), 1)).mul(smoothstep(FAR * .55, FAR * .3, lb));
  m.positionNode = select(isPool.greaterThan(.5), B, star);
  const uv = varying(Q), b = varying(mix(bright, poolOn, isPool)), pool = varying(isPool), tail = varying(isTail), r = length(uv), f = max(float(1).sub(r), 0), soft = f.mul(f).mul(mix(.16, .30, fogMix)).add(float(.010).div(r.mul(r).add(.022)).mul(smoothstep(1, .5, r)));
  const across = exp(abs(uv.x).sub(.42).pow2().mul(-9)).mul(smoothstep(1, .55, abs(uv.x))), along = smoothstep(0, .10, uv.y).mul(exp(uv.y.mul(-2.6))).mul(smoothstep(1, .6, uv.y)), white = vec3(1, .86, .66), red = vec3(1, .085, .035);
  m.colorNode = mix(mix(white, red, tail).mul(soft), white.mul(across.mul(along).mul(.17)), pool).mul(b);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'light of driving cars'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.userData = {always: true, noAO: true}; scene.add(mesh); return {mesh, lists, n: 0};
}

/* ---- contact: under a car, a shoe or a paw the sky does not reach the ground. One draw of soft dark patches for all of them; without it everybody floats as soon as no sun throws a shadow ---- */
export class Shade {
  constructor(cap = 220) {
    const g = new THREE.InstancedBufferGeometry(), list = (name, n) => listed(g, name, cap, n); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.instanceCount = 1;
    this.lists = [list('place', 4), list('spread', 4), list('slant', 2)]; this.cap = cap; this.n = 0; const m = new THREE.MeshBasicNodeMaterial({color: 0, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide});
    const q = attribute('position', 'vec3'), place = attribute('place', 'vec4'), spread = attribute('spread', 'vec4'), slant = attribute('slant', 'vec2'), off = head(vec3(q.x.mul(spread.x), 0, q.z.mul(spread.y)), place.w), P = place.xyz.add(vec3(off.x, dot(slant, off.xz).add(.012), off.z)), e = cameraPosition.sub(P).toVar(), l = length(e).max(.1).toVar(), to = e.div(l);
    m.positionNode = P.add(to.mul(l.mul(.004).add(.02).min(.3)));
    const dim = varying(spread.z.mul(LIGHT ? 1 : select(fogU.greaterThan(0), exp(depthN(to.negate(), l).mul(-1)), 1)).mul(smoothstep(80, 50, l))), boxy = varying(spread.w), u = varying(q.xz), round = smoothstep(1, .12, length(u)), box = smoothstep(1, .56, abs(u.x)).mul(smoothstep(1, .78, abs(u.y)));
    m.opacityNode = mix(round, box, boxy).mul(dim); const mesh = this.mesh = new THREE.Mesh(g, m); mesh.name = 'contact shade'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = -1; mesh.userData = {always: true, noAO: true}; scene.add(mesh); this.warm = 90;
  }
  begin() { this.n = 0; }
  /** x, y, z on the ground, th where it points, half its width and length, how dark, 0 round .. 1 boxy, and how the ground rises along x and z */
  add(x, y, z, th, wide, long, darkness, boxy, sx, sz) { if (this.n >= this.cap) return; const k = this.n++, L = this.lists, a = L[0].array, b = L[1].array, c = L[2].array; a[k * 4] = x; a[k * 4 + 1] = y; a[k * 4 + 2] = z; a[k * 4 + 3] = th; b[k * 4] = wide; b[k * 4 + 1] = long; b[k * 4 + 2] = darkness; b[k * 4 + 3] = boxy; c[k * 2] = sx; c[k * 2 + 1] = sz; }
  end() { if (this.warm > 0) { this.warm--; if (!this.n) this.add(0, -500, 0, 0, 1, 1, 0, 0, 0, 0); } show(this.mesh, this.n, this.lists); }
}

export class Fleet {
  constructor(cars) {
    const look = moving(); this.cars = cars; this.far = [0, 1].map(k => bodyMesh(k, 1, look)); this.near = LIGHT ? this.far : [0, 1].map(k => bodyMesh(k, 0, look)); this.dark = [0, 1].map(k => bodyMesh(k, 2, look)); this.bodies = [...new Set([...this.near, ...this.far, ...this.dark])]; this.light = LIGHT ? {n: 0, lists: [], mesh: null} : lightMesh();   /* light version: one plain body, no stars on the lamps */ this.all = LIGHT ? this.bodies : [...this.bodies, this.light]; this.warm = 90;   // the first pictures always draw one of each, so that every program is built before the ride
  }
  update(cx, cz, fx, fz, shade) {
    const {bodies, light, cars} = this; for (const b of this.all) b.n = 0; const warm = this.warm > 0; if (warm) this.warm--;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]; if (!c.on || c.kind > 1) continue; const dx = c.x - cx, dz = c.z - cz, d2 = dx * dx + dz * dz, ahead = dx * fx + dz * fz; if (d2 > FAR * FAR || (d2 > 400 && ahead < -12)) continue;
      this.put((d2 < NEAR * NEAR ? this.near : this.far)[c.kind], c, false); if (d2 < SHADOW * SHADOW) this.put(this.dark[c.kind], c, false); if (light.mesh) this.put(light, c, true); if (shade && d2 < 6400) { const k = Math.tan(c.slope); shade.add(c.x, c.y, c.z, c.th, 1.16, 2.62, .80, 1, Math.sin(c.th) * k, -Math.cos(c.th) * k); }
    }
    if (warm) { const c = cars[0], y = c.y; c.y = -500; for (const b of this.all) if (!b.n) this.put(b, c, b === light); c.y = y; }
    for (const b of bodies) { show(b.mesh, b.n, b.lists); if (b.more) { b.more.visible = b.n > 0; b.more.geometry.instanceCount = b.n; } } if (light.mesh) show(light.mesh, light.n, light.lists);
  }
  put(b, c, light) {
    if (b.n >= CAP) return; const k = b.n++, L = b.lists, p = L[0].array, m = L[1].array, l = L[2].array; p[k * 4] = c.x; p[k * 4 + 1] = c.y; p[k * 4 + 2] = c.z; p[k * 4 + 3] = c.th; m[k * 4] = c.slope; m[k * 4 + 1] = light ? 0 : c.roll * ROLL[c.kind] % 6.283185; m[k * 4 + 2] = c.steer; m[k * 4 + 3] = c.dive;
    const w = light ? 4 : 2; l[k * w] = c.head; l[k * w + 1] = c.tail * .34 + c.brake * .9; if (light) { l[k * 4 + 2] = c.kind; return; } const q = COLORS[c.paint % COLORS.length], o = L[3].array; o[k * 3] = q[0]; o[k * 3 + 1] = q[1]; o[k * 3 + 2] = q[2];
  }
}
