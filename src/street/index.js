// THE SUNSET'S STREETS, real: Kirkham from 16th Avenue, 43rd Avenue, Judah to the beach. worker.js builds beside the page, this file turns the pieces into meshes.
//   const job = orderStreet({light, only});   right at the start, so that the worker runs while the page loads. light: the light version (shared/kit.js: lite), only: the one ride of this page. 'sea' and 'park' get the shore and the last blocks before it. Left out: what shared/device.js says
//   const street = await job.done(land, T, course)      -> {placed, lamps, crowds}
import * as THREE from 'three/webgpu';
import {scene} from '../shared/sky.js';
import {kitMesh, haloMesh, glowMesh, lampHalos, cardMesh, wireMesh, letters, slim} from '../shared/paint.js';
import {LIGHT, ONLY} from '../shared/device.js';
import {W, D3} from '../shared/base.js';
import {roadMaterial} from './road.js';
import {streetTrees} from './trees.js';
import {parkedCars} from './cars.js';
import {ROWS, streetNames} from './furniture.js';
import {shopSigns, shortSigns} from '../judah/signs.js';
import {oceanAfar} from '../judah/index.js';
import {KEYS} from './seen-keys.js';
import {again, tell, stop} from '../shared/again.js';
/** the picture with all street names, STOP and the back of a sign */
export function namePicture(T, more) {
  const names = streetNames(T, more), rows = names.length + 4, high = rows * ROWS, font = (px, w = 700) => `${w} ${px}px Overpass,"Arial Narrow",Arial,sans-serif`;
  const mat = letters(512, high, (g, w, h) => {
    g.fillStyle = '#8b8e90'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    names.forEach((s, i) => { g.fillStyle = '#f6f5f0'; g.fillRect(0, i * ROWS, 300, ROWS); g.strokeStyle = '#191919'; g.lineWidth = 2; g.strokeRect(3, i * ROWS + 3, 294, ROWS - 6); g.fillStyle = '#151515'; g.font = font(33); g.fillText(s, 150, i * ROWS + ROWS / 2 + 2, 276); });
    const y8 = names.length * ROWS, c8 = 96; g.clearRect(0, y8, w, h - y8); g.save(); g.translate(c8, y8 + c8); const oct = (r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(Math.cos((k + .5) * Math.PI / 4) * r, Math.sin((k + .5) * Math.PI / 4) * r); g.fill(); };
    oct(96, '#f3efe9'); oct(88, '#b3201f'); g.fillStyle = '#f6f3ee'; g.font = font(62); g.fillText('STOP', 0, 3, 140); g.translate(200, 0); oct(92, '#8b8e90'); g.restore();
    g.fillStyle = '#f3efe9'; g.fillRect(394, y8 + 2, 116, 42); g.fillStyle = '#b3201f'; g.fillRect(397, y8 + 5, 110, 36); g.fillStyle = '#f6f3ee'; g.font = font(25); g.fillText('ALL WAY', 452, y8 + 24, 98);
  });
  const map = mat.map; if (LIGHT) { map.premultiplyAlpha = true; return {mat: shortSigns(map, false), map, row: ROWS, high, kirkham: names.indexOf('KIRKHAM ST'), judah: names.indexOf('JUDAH ST'), names}; }   // the same program as the shop signs
  return {mat, map: mat.map, row: ROWS, high, kirkham: names.indexOf('KIRKHAM ST'), judah: names.indexOf('JUDAH ST'), names};
}
export function orderStreet({range, light = LIGHT, only = ONLY} = {}) {
  const parts = []; let here = false; tell(1);   // the worker's own file is on its way until it says its first word
  const all = again(() => new Promise((ready, fail) => { const w = new Worker(new URL('./worker.js', import.meta.url), {type: 'module'}), no = (why, own) => { w.terminate(); const e = Object.assign(new Error('street worker: ' + why), own); fail(own ? stop(e) : e); };
    w.onmessage = ({data}) => { if (!here) { here = true; tell(-1); } if (data.what === 'done') { ready(data); w.terminate(); } else if (data.what === 'net') tell(...data.net); else if (data.what === 'failed') no(data.why, {gone: data.gone}); else parts.push(data); }; w.onerror = e => no(e.message ?? 'its file did not come', e.message ? {} : null); w.postMessage({bake: new URL('./bake/', document.baseURI).href, range, light, only}); }));
  return {there: all, async done(land, T, course) {
    const end = await all; globalThis.__trace?.('street worker (ms): ' + end.took.join(', ')); const names = namePicture(T, course.upper?.names), out = {placed: end.placed, lamps: [], names}; let road = null;
    for (const p of parts) if (p.what === 'light') {
      out.lamps = p.lamps; if (p.halo.i.length) haloMesh(p.halo); { const by = new Map(), V = p.glow; for (let t = 0; t < V.i.length; t += 3) { const q = V.i[t] * 3, k = Math.floor((V.p[q] * D3[0] + V.p[q + 2] * D3[1]) / 260); if (!by.has(k)) by.set(k, {p: [], u: [], i: [], at: new Map()}); const o = by.get(k); for (let j = t; j < t + 3; j++) { const v = V.i[j]; let w = o.at.get(v); if (w === undefined) { o.at.set(v, w = o.p.length / 3); o.p.push(V.p[v * 3], V.p[v * 3 + 1], V.p[v * 3 + 2]); o.u.push(V.u[v * 2], V.u[v * 2 + 1]); } o.i.push(w); } } for (const o of by.values()) glowMesh(o); }   // the light around the porch lamps, in pieces of 260 m: only the near ones are drawn
      if (p.card.i.length) cardMesh(p.card, names.mat); if (p.sign.i.length) cardMesh(p.sign, shopSigns(), 420); lampHalos([...p.lamps.map(l => W(l.a, l.d, l.y)), ...p.high]);
      const by = new Map(); for (const l of p.wires) { const k = Math.floor((l[0][0] * D3[0] + l[0][2] * D3[1]) / 260); if (!by.has(k)) by.set(k, []); by.get(k).push(l); } for (const l of by.values()) wireMesh(l, light ? 260 : 620);
    }
    // the light version has other meshes: windows end at 230 m, trims at 60, small parts at 90. In the table of what can be seen from where (world/seen.js) they go by the full version's number, and so do the full version's own: a hydrant with more faces does not make a stranger of its whole block
    const known = (m, k) => { if (KEYS[k]) m.userData.key = KEYS[k]; };
    for (const p of parts) if (p.what === 'kit') { const S = p.key[0] === 'S';
        if (p.big) known(kitMesh(p.big, {name: 'houses ' + p.key, max: S ? 520 : 0}), p.key); if (p.bits) known(kitMesh(p.bits, {name: 'house windows ' + p.key, max: 230, shadow: false}), p.key); if (p.mid) known(kitMesh(p.mid, {name: 'house trims ' + p.key, max: 60, shadow: false}), p.key);
        if (p.small) known(kitMesh(p.small, {name: 'house parts ' + p.key, max: light ? 90 : S ? 160 : 230, noAO: true, shadow: false}), '-' + p.key); }
      else if (p.what === 'sheet') { road ??= roadMaterial(land, T, out.lamps, names); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.n, 3)); g.setAttribute('st', new THREE.BufferAttribute(p.st, 2)); g.setAttribute('mended', new THREE.BufferAttribute(p.mended, 1)); g.setIndex(new THREE.BufferAttribute(p.ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...p.center), p.radius); const m = new THREE.Mesh(g, road); m.name = 'street'; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); if (p.far) { const f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(new THREE.BufferAttribute(p.far, 1)); f.boundingSphere = g.boundingSphere; const q = new THREE.Mesh(f, road); q.name = 'street from afar'; q.receiveShadow = true; q.matrixAutoUpdate = false; q.userData.min = m.userData.max = 60; scene.add(q); } }   // the light version: the same corners, joined by fewer triangles
    out.beach = parts.filter(p => p.what === 'shore'); if (only === 'sea' || only === 'park') oceanAfar(scene);   // (on the street's page Judah does it)
    const near = only === 'sea' || only === 'park'; out.trees = streetTrees(near ? {...T, trees: T.trees.filter(t => t[0] > 1240)} : T, land, end.green, course); out.cars = parkedCars(land, course, near ? 1240 : -1e9); out.road = road; parts.length = 0; return out;   // (the list would hold on to every corner of the city for good)
  }};
}
