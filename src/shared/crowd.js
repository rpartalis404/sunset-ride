// MANY OF ONE THING (street trees, parked cars, driftwood): every one has a fixed place. Before each picture the near ones go into the detailed version, the far ones
// into the plain one, and what lies behind the camera is left out. So a whole city of them needs one draw per version, and nothing is created while riding.
import * as THREE from 'three/webgpu';
import {scene} from './sky.js';
import {R} from './base.js';
import {ease} from './ease.js';
const f = new THREE.Vector3();
export class Crowd {
  /** m: 16 numbers each (a matrix; its last column is the place).  family: which kind each one is (0, 1, ...).  extra: {name: [Float32Array, numbers each]} rides along as instanced attributes
   *  levels: [{from: 0, to: meters, kinds: [part or parts per family]}], a part = {geometry, material, shadow, ao}.  bias: meters added to the distance of one, far: where it ends   r: how far one reaches from its place */
  constructor({name = 'crowd', m, family, extra = {}, levels, bias = null, far = null, r = 4, back = 14}) {
    const n = m.length / 16, count = []; for (let i = 0; i < n; i++) count[family?.[i] ?? 0] = (count[family?.[i] ?? 0] ?? 0) + 1;
    Object.assign(this, {n, m, family, extra: Object.entries(extra), bias, far, r, back, x: 1e9, z: 1e9, a: 9, lists: []});
    levels.forEach((l, li) => l.kinds.forEach((parts, k) => { if (!parts || !count[k]) return; const list = {from: l.from ?? 0, to: l.to, k, n: 0, cap: Math.min(count[k], l.cap ?? 1e9), meshes: []}; let first = null;
      for (const p of [parts].flat()) { const g = new THREE.BufferGeometry(); for (const q in p.geometry.attributes) g.setAttribute(q, p.geometry.attributes[q]); g.setIndex(p.geometry.index);
        const M = new THREE.InstancedMesh(g, p.material, list.cap); if (first) M.instanceMatrix = first.instanceMatrix;
        for (const [q, [, size]] of this.extra) { const a = first ? first.geometry.attributes[q] : new THREE.InstancedBufferAttribute(new Float32Array(list.cap * size), size); g.setAttribute(q, a); }
        first ??= M; M.name = `${name} ${k} ${li}`; M.count = 0; M.visible = false; M.frustumCulled = false; M.castShadow = !!p.shadow; M.receiveShadow = true; M.userData = {always: true, noAO: !p.ao}; if (p.ao) M.layers.enable(1); scene.add(M); list.meshes.push(M); }
      this.lists.push(list); }));
    this.of = count.map((_, k) => this.lists.filter(l => l.k === k));
  }
  again() { this.x = 1e9; }
  update(c, cam) {
    cam.getWorldDirection(f); const an = Math.atan2(f.x, f.z); if (Math.abs(c.x - this.x) + Math.abs(c.z - this.z) < 1.2 && Math.abs(an - this.a) < .04 && Math.abs(c.y - this.y) < 2) return; this.x = c.x; this.y = c.y; this.z = c.z; this.a = an;
    const {m, n, r, back, family, bias, far} = this, l = Math.hypot(f.x, f.z) || 1, fx = f.x / l, fz = f.z / l, wide = Math.tan(Math.atan(Math.tan(cam.fov * R / 2) * cam.aspect) + .08), steep = Math.abs(f.y) > .6; for (const q of this.lists) q.n = 0;
    for (let i = 0, o = 0; i < n; i++, o += 16) {
      const dx = m[o + 12] - c.x, dz = m[o + 14] - c.z, al = dx * fx + dz * fz; if (!steep && al < -back - r) continue; const D = Math.hypot(dx, m[o + 13] - c.y, dz) + (bias ? bias[i] : 0); if (far && D > far[i]) continue; if (!steep && Math.abs(dx * fz - dz * fx) > Math.max(al, 0) * wide + r + back) continue;
      const L = this.of[family ? family[i] : 0], E = D / ease.near; for (let j = 0; j < L.length; j++) { const q = L[j]; if (E < q.from || E >= q.to || q.n >= q.cap) continue; const k = q.n++, A = q.meshes[0].instanceMatrix.array; for (let e = 0; e < 16; e++) A[k * 16 + e] = m[o + e]; for (const [name, [src, size]] of this.extra) { const B = q.meshes[0].geometry.attributes[name].array; for (let e = 0; e < size; e++) B[k * size + e] = src[i * size + e]; } }
    }
    for (const q of this.lists) { const M0 = q.meshes[0], some = q.n > 0; if (some) for (const [a, size] of [[M0.instanceMatrix, 16], ...this.extra.map(([name, [, s]]) => [M0.geometry.attributes[name], s])]) { a.clearUpdateRanges(); a.addUpdateRange(0, q.n * size); a.needsUpdate = true; } for (const M of q.meshes) { M.count = q.n; M.visible = some; } }
  }
}
/** matrices for a crowd: list of {x, y, z, turn (radians, 0 = as built, plus turns +z toward +x), size, tall} */
export function places(list) { const m = new Float32Array(list.length * 16); list.forEach((p, i) => { const s = p.size ?? 1, h = s * (p.tall ?? 1), c = Math.cos(p.turn ?? 0), q = Math.sin(p.turn ?? 0); m.set([c * s, 0, -q * s, 0, 0, h, 0, 0, q * s, 0, c * s, 0, p.x, p.y, p.z, 1], i * 16); }); return m; }
