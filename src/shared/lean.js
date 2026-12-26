// THE LIGHT VERSION KEEPS NOTHING TWICE. A phone closes a page that grows too large, and Safari needs about twice as much room for everything as Chrome. What lies on the graphics chip and never changes again does not have to lie in the page as well.
//   lean(meshes)      each mesh lets go of its own long lists once it has been drawn: corners, normals, colors      once(texture)      the same for a picture: numbers or canvas go after they were handed over
// three.js only asks for the kind and the count of a list afterwards, never for its numbers. Lists that change while somebody rides (instances, whatever says it is dynamic) are left alone, and so are short ones.
import * as THREE from 'three/webgpu';
import {LIGHT} from './device.js';
const NOTHING = THREE.Object3D.prototype.onAfterRender, lists = g => [...Object.values(g.attributes), ...(g.index ? [g.index] : [])];
const there = (B, a) => { const d = B.has(a) ? B.get(a) : null; return !!(d && (d.buffer || d.bufferGPU)); }, needed = a => a.isInstancedBufferAttribute || a.isInterleavedBufferAttribute || a.isStorageBufferAttribute || a.usage !== THREE.StaticDrawUsage || !!a.updateRanges?.length || a.array.byteLength < 6000;
const go = all => function (renderer) { const B = renderer.backend, L = lists(this.geometry); if (!L.every(a => there(B, a))) return; for (const a of L) if (all || !needed(a)) a.array = new a.array.constructor(0); delete this.onAfterRender; };
const some = go(false); export const letGo = go(true);
export const lean = meshes => { if (LIGHT) for (const o of meshes) if (!o.isInstancedMesh && o.onAfterRender === NOTHING && lists(o.geometry).some(a => !needed(a))) o.onAfterRender = some; };
export const once = t => { if (LIGHT) t.onUpdate = () => { t.onUpdate = null; const i = t.image; if (i?.getContext) i.width = i.height = 1; else if (i?.data) i.data = null; }; return t; };
