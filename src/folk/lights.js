// THE LIGHT OF PAPER LANTERNS that people carry on Friday: a soft star around the paper, a warm pool on the ground below it. One draw for all of them.
//   const glow = new Glow(); glow.begin(); glow.add(x, y, z, strength, ground, rise x, rise z); glow.end()
// The warmth on the clothes and the face of whoever stands beside a lantern is made in living.js (two more numbers per person there: whose lantern, how bright).
import * as THREE from 'three/webgpu';
import {attribute, varying, float, vec2, vec3, mix, select, max, min, dot, length, normalize, cross, exp, smoothstep, step, cameraPosition, positionWorld} from 'three/tsl';
import {scene, nightU, fogU, fogMix, depthN} from '../shared/sky.js';
import {noi} from '../shared/noise.js';
import {LIGHT} from '../shared/device.js';
/** how much a lantern counts: hardly in the sun, fully when it is dark */
export const lit = smoothstep(.12, .62, nightU).mul(.86).add(.14);
/** a list for the graphics chip of which only the first entries are in use: send(list, n) hands over those n and no more, once for all passes of a picture, and makes no new object */
export const listed = (g, name, cap, size) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size); b.addUpdateRange(0, 0); b.clearUpdateRanges = () => {}; g.setAttribute(name, b); return b; };
export const send = (b, n) => { b.updateRanges[0].count = n * b.itemSize; b.needsUpdate = true; };
export class Glow {
  constructor(cap = 44) {
    const g = new THREE.InstancedBufferGeometry(), C = []; for (const k of [0, 1]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) C.push(u, v, k);
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(24), 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(C, 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.instanceCount = 1; this.lists = [listed(g, 'flame', cap, 4), listed(g, 'below', cap, 4)]; this.cap = cap; this.n = 0; this.warm = LIGHT ? 0 : 90;   /* light version: its program is made only when the first lantern is lit */
    const m = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide}), q = attribute('corner', 'vec3'), F = attribute('flame', 'vec4'), G = attribute('below', 'vec4'), pool = q.z;
    const E = F.xyz.sub(cameraPosition), D = length(E).max(.1), dir = E.div(D), side = normalize(cross(dir, vec3(0, 1, 0))), up = cross(side, dir), R = max(mix(float(.80), float(2.0), fogMix), D.mul(.0125)), star = F.xyz.add(side.mul(q.x).add(up.mul(q.y)).mul(R)).sub(dir.mul(min(D.mul(.3), .24)));
    const wide = float(1.75), x = q.x.mul(wide), z = q.y.mul(wide), flat = vec3(F.x.add(x), G.x.add(x.mul(G.y)).add(z.mul(G.z)).add(.015), F.z.add(z)), back = cameraPosition.sub(flat), l = length(back).max(.1);
    m.positionNode = mix(star, flat.add(back.div(l).mul(l.mul(.055).add(.03).min(1.3))), pool);
    // seen through fog it fades like the lamps of the cars
    const seen = select(fogU.greaterThan(0), exp(depthN(dir, D).mul(mix(float(-.72), float(-1), pool))), 1).mul(smoothstep(230, 170, D)), B = varying(F.w.mul(seen).mul(lit)), Q = varying(q.xy), P = varying(pool), r2 = dot(Q, Q), soft = max(float(1).sub(r2), 0);
    const halo = vec3(1, .50, .17).mul(soft.pow(2).mul(exp(r2.mul(-9)).mul(varying(smoothstep(22, 90, D)).mul(.75).add(.36)).add(.13))).mul(mix(float(1), float(1.3), fogMix)), floor = vec3(.74, .37, .125).mul(soft.pow(1.5)).div(r2.mul(6).add(1)).mul(noi(positionWorld.xz.mul(.37)).r.mul(.5).add(.72)).mul(.52);
    m.colorNode = mix(halo, floor, P).mul(B); const mesh = this.mesh = new THREE.Mesh(g, m); mesh.name = 'light of carried lanterns'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 4; mesh.userData = {always: true, noAO: true}; scene.add(mesh);
  }
  begin() { this.n = 0; }
  add(x, y, z, strength, ground, rx, rz) { if (this.n >= this.cap) return; const k = this.n++ * 4, a = this.lists[0].array, b = this.lists[1].array; a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = strength; b[k] = ground; b[k + 1] = rx; b[k + 2] = rz; b[k + 3] = 0; }
  /** the first pictures always draw one, so that its program is built before the ride */
  end() { if (this.warm > 0) { this.warm--; if (!this.n) this.add(0, -500, 0, 0, -500, 0, 0); } this.mesh.visible = this.n > 0; this.mesh.geometry.instanceCount = this.n; if (this.n) for (let i = 0; i < 2; i++) send(this.lists[i], this.n); }
}
