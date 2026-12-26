// WHERE THE STADIUM AND THE PLAZA LIE, in plain numbers: for the rules, for the grass, and for the shader that paints them (east/grounds.js). Measured on the aerial picture.
export const KEZAR = {x: 3152.4, z: -872.3, straight: 61, end: 30, half: 49, wide: 9.9, field: [3095.8, 3209.7, -903.3, -837]};
export const PLAZA = {x: 2045, z: -1198, along: [.703, -.711], across: [.711, .703], from: 24, to: 112, half: 37};   // the axis from the bandshell to the north-east; gravel on its near half, lawn beyond
/** meters inside the outer edge of the track: straight sides with round ends. Below zero: outside */
export const inKezar = (x, z) => { const K = KEZAR, u = Math.max(Math.abs(x - K.x) - K.straight, 0) / K.end, v = Math.abs(z - K.z) / K.half, f = Math.hypot(u, v), l = Math.hypot(u / K.end, v / K.half); return l < 1e-6 ? K.half : (1 - f) * f / l; };
export const ROUND = {x: 2213.8, z: -1354.5, r: 8.4};   // the round of gravel on which the Key monument stands, at the plaza's north-east end; the paths end at it
/** meters inside the gravel of the plaza or of the round */
export const onGravel = (x, z) => { const P = PLAZA, dx = x - P.x, dz = z - P.z, a = dx * P.along[0] + dz * P.along[1], b = dx * P.across[0] + dz * P.across[1]; return Math.max(Math.min(a - P.from, P.to - a, P.half - Math.abs(b)), ROUND.r - Math.hypot(x - ROUND.x, z - ROUND.z)); };
