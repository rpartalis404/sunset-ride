// Plain numbers that every part shares, without three.js, so that Node and the workers can use them too: math, seeded chance, colors, the world frame.
export const R = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t, clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x, clampTo = (x, a, b) => x < a ? a : x > b ? b : x;
export const ss = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// one number from a whole number: same number in, same number out, on every machine
export const rnd = i => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
export const seeded = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
// colors: 0xRRGGBB as seen on screen, to the linear light that shaders work with
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
export const hex = h => [lin((h >> 16 & 255) / 255), lin((h >> 8 & 255) / 255), lin((h & 255) / 255)];
export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k], blend = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// WORLD: meters, x east, y up, z south; zero is where 33rd Avenue crosses Kirkham.
// STREET FRAME of the Sunset: a = meters west of 33rd Avenue, d = meters north of the middle of Kirkham. East of 33rd the real street
// leaves the straight line by 56 cm in a kilometer, and the frame bends with it (the same numbers stand in tools/geo.mjs)
export const D3 = [-0.998173, 0.060421], N3 = [-0.060421, -0.998173], AVE = 94.52, bendAt = a => a < 0 ? -a * .00056 : 0;
export const W = (a, d, y) => { d += bendAt(a); return [a * D3[0] + d * N3[0], y, a * D3[1] + d * N3[1]]; };
export const westOf = (x, z) => x * D3[0] + z * D3[1], northOf = (x, z) => x * N3[0] + z * N3[1] - bendAt(westOf(x, z));
