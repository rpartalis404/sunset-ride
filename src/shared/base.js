// Small things everybody uses: math, seeded chance, the world frame (all in frame.js), and the one clock.
import * as THREE from 'three/webgpu';
import {uniform} from 'three/tsl';
export * from './frame.js';
export const Q = new URLSearchParams(globalThis.location?.search ?? '');
// THE CLOCK: tU is the only time the shaders know. Same time, same picture.
export const tU = uniform(0), pxU = uniform(.001);   // pxU: the size of a pixel one meter away
export const eyeU = uniform(new THREE.Vector3());     // the camera, also while the shadow map is drawn
