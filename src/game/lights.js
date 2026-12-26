// SMALL WARM LIGHTS in the title picture: where the three people wait, and where a moment was found. Always a few points wide, however far away; the one that is chosen breathes.
import * as THREE from 'three/webgpu';
import {vec3, float, attribute, varying, positionLocal, cameraPosition, cross, normalize, length, dot, exp, sin, uniform} from 'three/tsl';
import {scene} from '../shared/sky.js';
import {pxU, tU} from '../shared/base.js';
const CAP = 64;
export class Lights {
  constructor() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 2), 2); g.setAttribute('lampA', this.a); g.setAttribute('lampB', this.b); g.instanceCount = 0; this.g = g; this.shown = uniform(0); this.n = 0; this.list = [];
    const A = attribute('lampA', 'vec4'), B = attribute('lampB', 'vec2'), to = A.xyz.sub(cameraPosition), D = length(to), r = normalize(cross(to, vec3(0, 1, 0))), u = normalize(cross(r, to)), beat = sin(tU.mul(2.1).add(A.w)).mul(.16).add(1), size = pxU.mul(D).mul(B.x).mul(beat), m = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false});
    m.positionNode = A.xyz.add(r.mul(positionLocal.x.mul(size))).add(u.mul(positionLocal.y.mul(size))); const q = varying(attribute('position', 'vec3').xy), d = dot(q, q), close = varying(D);   // up close there is the person, not the light
    m.colorNode = vec3(1.0, .62, .27).mul(exp(d.mul(-5)).mul(.75)).add(vec3(1.0, .86, .62).mul(exp(d.mul(-42)).mul(1.9))).mul(varying(B.y)).mul(this.shown).mul(close.sub(30).div(120).clamp(0, 1)).mul(float(1).sub(d).clamp(0, 1));
    const M = this.mesh = new THREE.Mesh(g, m); M.name = 'lights'; M.frustumCulled = false; M.renderOrder = 9; M.userData = {noAO: true, always: true}; M.visible = false; scene.add(M);
  }
  /** [{x, y, z, size in points, bright, id}] */
  set(list) { this.list = list; this.n = Math.min(CAP, list.length); list.slice(0, CAP).forEach((l, i) => { this.a.array.set([l.x, l.y, l.z, i * 1.7], i * 4); this.b.array.set([l.size ?? 9, l.bright ?? 1], i * 2); }); this.a.needsUpdate = this.b.needsUpdate = true; this.g.instanceCount = this.n; }
  bright(i, size, v) { this.b.array[i * 2] = size; this.b.array[i * 2 + 1] = v; this.b.needsUpdate = true; }
  update(on, dt) { const v = this.shown.value; this.shown.value = Math.max(0, Math.min(1, v + (on ? dt / 1.2 : -dt / .5))); this.mesh.visible = this.shown.value > .002 && this.n > 0; }
  /** the light under a point of the screen (-1..1, -1..1), or -1 */
  under(cam, px, py, reach = .06) { const v = new THREE.Vector3(); let best = -1, e = reach; this.list.forEach((l, i) => { v.set(l.x, l.y, l.z).project(cam); if (v.z > 1 || v.z < 0) return; const d = Math.hypot((v.x - px) * cam.aspect, v.y - py); if (d < e) { e = d; best = i; } }); return best; }
}
