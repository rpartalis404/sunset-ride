// A tiny tiling noise, baked once: r = soft clouds, g = fine grain, b = blocks. Far cheaper than noise worked out per pixel.
import * as THREE from 'three/webgpu';
import {texture} from 'three/tsl';
import {lerp, ss, rnd} from './base.js';
export const NS = 256;
const px = new Uint8Array(NS * NS * 4), table = new Map();
const L = (x, y, p, s) => {
  let T = table.get(s); if (!T) { T = new Float32Array(p * p); for (let b = 0; b < p; b++) for (let a = 0; a < p; a++) T[b * p + a] = rnd(a * 157 + b * 7919 + s * 31); table.set(s, T); }
  const X = x / NS * p, Y = y / NS * p, i = X | 0, j = Y | 0, u = ss(0, 1, X - i), v = ss(0, 1, Y - j), i1 = (i + 1) % p, j1 = (j + 1) % p;
  return lerp(lerp(T[j * p + i], T[j * p + i1], u), lerp(T[j1 * p + i], T[j1 * p + i1], u), v);
};
for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) {
  const k = (y * NS + x) * 4;
  px[k] = 255 * (L(x, y, 4, 1) * .5 + L(x, y, 8, 2) * .25 + L(x, y, 16, 3) * .15 + L(x, y, 32, 4) * .1);
  px[k + 1] = 255 * (L(x, y, 64, 5) * .5 + L(x, y, 128, 6) * .5); px[k + 2] = 255 * L(x, y, 16, 7); px[k + 3] = 255;
}
export const noisePixels = px;
export const noiseT = new THREE.DataTexture(px, NS, NS);
noiseT.wrapS = noiseT.wrapT = THREE.RepeatWrapping; noiseT.magFilter = THREE.LinearFilter; noiseT.minFilter = THREE.LinearMipmapLinearFilter; noiseT.generateMipmaps = true; noiseT.anisotropy = 4; noiseT.needsUpdate = true;
export const noi = p => texture(noiseT, p);
