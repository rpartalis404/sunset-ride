// WHAT THIS DEVICE CAN CARRY, as decided at the door (decide.js) before the game was loaded. Everybody only reads it.
//   GL      drawn with WebGL 2, because there is no WebGPU here            LIGHT   the light version: one ride at a time, fewer people, leaves and blades of grass, a simpler light
//   SAFARI  its engine translates one drawing program after the other
//   TOUCH   fingers instead of keys                                       ONLY    the one ride that is built in the light version: 'street', 'sea' or 'park'. null: all of them
//   has('park')   is that place built?       many(100, .5)   how many of something: all of them, or that share in the light version
export {TOUCH, SAFARI} from './decide.js';
const Q = new URLSearchParams(globalThis.location?.search ?? ''), D = globalThis.__device ?? {gl: Q.has('gl'), light: Q.has('light'), only: null};
export const GL = !!D.gl, LIGHT = !!D.light, ONLY = LIGHT ? D.only ?? Q.get('place') ?? 'street' : null;
const WITH = {street: ['street'], sea: ['sea'], park: ['park', 'east', 'hill']};
export const has = place => !ONLY || (WITH[ONLY] ?? []).includes(place);
export const many = (n, share = .5) => LIGHT ? Math.round(n * share) : n;
