// THE PEOPLE KIT, shapes. Every person is one body of the same 1,802 corners in the same order, so all people together are one draw; what a corner looks like (a sleeve, a hem, a chin) is each person's own.
//   const shapes = new Shapes(), who = person(spec, shapes)      -> {first: its first corner, D: its measures for poses.js, spec}
//   spec = {tall, wide, belly, bust, hips, old, child, skin, face, hair: [cut, color], hat: [kind, color], top: [kind, color, second color], neck: [kind, color], legs: [kind, color], feet: [kind, color], extra: [kind, color], grip: [left, right], beard}
// Plain numbers, no three.js: living.js sends them to the graphics card, Node can test them. Rest pose: standing at attention, face to +z, +x is the person's own left, feet on y = 0, arms and legs straight down.
import {lerp, clamp01, ss, hex, shade, blend} from '../shared/frame.js';
const {sin, cos, abs, min, max, hypot, sqrt, sign, PI, floor, round, exp} = Math, TAU = PI * 2, RAD = PI / 180;
const mm = s => s.split('|').map(r => r.trim().split(/\s+/).map(x => x / 1000));

/* ---- joints. A half joint (…2) turns half as far as its limb, so a knee, elbow, hip or shoulder bends round and never folds shut ---- */
export const J = {pelvis: 0, belly: 1, chest: 2, neck: 3, head: 4, shL: 5, upL: 6, elL: 7, foL: 8, haL: 9, shR: 10, upR: 11, elR: 12, foR: 13, haR: 14, hiL: 15, thL: 16, knL: 17, siL: 18, ftL: 19, toL: 20, hiR: 21, thR: 22, knR: 23, siR: 24, ftR: 25, toR: 26, A: 27, B: 28, C: 29, D: 30};
export const JN = 31;
/** how the shader paints a surface. 1 quilted, 2 ribbed, 3 checked, 4 striped, 5 denim, 6 skin, 7 face, 8 hair, 9 shoe (a pale sole up to 28 mm), 10 wetsuit, 11 hard, 12 flowers, 13 fur, 14 light, 0 plain cloth */
export const LOOK = {cloth: 0, quilt: 1, rib: 2, check: 3, stripe: 4, denim: 5, skin: 6, face: 7, hair: 8, shoe: 9, rubber: 10, hard: 11, print: 12, fur: 13, light: 14, glass: 15};

/* ---- the store: every corner of every body and thing, eight numbers each ---- */
const oct = (x, y, z) => { const l = abs(x) + abs(y) + abs(z) || 1; x /= l; y /= l; if (z < 0) { const a = (1 - abs(y)) * (x < 0 ? -1 : 1); y = (1 - abs(x)) * (y < 0 ? -1 : 1); x = a; } return round((x * .5 + .5) * 4095) + round((y * .5 + .5) * 4095) * 4096; };
const b8 = c => round(sqrt(clamp01(c)) * 255), b6 = x => round(clamp01(x) * 63), u12 = x => round((min(2.047, max(-2.047, x)) + 2.047) * 1000);
export class Shapes {
  constructor(cap = 1 << 16) { this.a = new Float32Array(cap * 8); this.n = 0; }
  /** room for so many more, and not for one too many. The length fits whole lines of the picture of shapes (living.js), so that nothing has to be copied there */
  grow(more) { const n = Math.ceil((this.n + more) / 1024) * 8192; if (n > this.a.length) { const b = new Float32Array(n); b.set(this.a.subarray(0, this.n * 8)); this.a = b; } }
  /** o: {x, y, z, nx, ny, nz, j0, j1, w (share of j1), look, c: [r, g, b], fold, rough, fuzz, dark, u, v} */
  put(o) {
    if ((this.n + 1) * 8 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    const k = this.n++ * 8, a = this.a; a[k] = o.x; a[k + 1] = o.y; a[k + 2] = o.z; a[k + 3] = oct(o.nx, o.ny, o.nz);
    a[k + 4] = o.j0 + o.j1 * 64 + round(clamp01(o.w) * 255) * 4096 + o.look * 1048576; a[k + 5] = b8(o.c[0]) + b8(o.c[1]) * 256 + b8(o.c[2]) * 65536; a[k + 6] = b6(o.fold) + b6(o.rough) * 64 + b6(o.fuzz) * 4096 + b6(o.dark) * 262144; a[k + 7] = u12(o.u) + u12(o.v) * 4096;
  }
}

/* ---- the parts, always in this order: name, rings, pieces around ---- */
export const PARTS = [['torso', 13, 14], ['collar', 5, 12], ['armL', 11, 8], ['armR', 11, 8], ['handL', 6, 8], ['thumbL', 4, 4], ...[0, 1, 2, 3].map(f => ['fingerL' + f, 4, 4]), ['handR', 6, 8], ['thumbR', 4, 4], ...[0, 1, 2, 3].map(f => ['fingerR' + f, 4, 4]), ['legL', 11, 10], ['shoeL', 7, 10], ['legR', 11, 10], ['shoeR', 7, 10], ['seat', 5, 12], ['head', 13, 16], ['earL', 3, 6], ['earR', 3, 6], ['neck', 3, 8], ['hair', 9, 14], ['skirt', 7, 14], ['extra', 5, 8]];
export const CORNERS = PARTS.reduce((n, [, r, s]) => n + r * (s + 1), 0);
/** the triangles of everybody: all of them, or every other ring and piece for people further off. Close by a hand is a palm with four fingers and a thumb, further off a mitten. far 2: somebody in a crowd 35 meters away, and the body that only throws a shadow */
const PLAIN = {torso: [0, 4, 8, 12], armL: [1, 5, 9], armR: [1, 5, 9], handL: [0, 5], handR: [0, 5], legL: [1, 5, 9], legR: [1, 5, 9], shoeL: [1, 6], shoeR: [1, 6], seat: [1, 3], head: [0, 4, 8, 12], hair: [0, 3, 6, 8], skirt: [0, 3, 6]};
export const triangles = far => { const I = []; let k = 0; for (const [name, R, S] of PARTS) { const w = S + 1, q = far ? 2 : 1, rings = +far === 2 ? PLAIN[name] ?? [] : name.startsWith('hand') ? far ? [0, 2, 5] : [0, 1, 2, 3] : Array.from({length: Math.floor((R - 1) / q) + 1}, (_, i) => i * q); if (!(far && /^(ear|thumb|finger)/.test(name))) for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j + q <= S; j += q) { const a = k + rings[i] * w + j, b = k + rings[i + 1] * w + j; I.push(a, a + q, b, a + q, b + q, b); } k += R * w; } return I; };

/* ---- measures of a person of 1.75 m. Everything in poses.js asks here ---- */
export const D = {hip: 0, hipX: 1, thigh: 2, shin: 3, ankle: 4, ball: 5, pelvis: 6, belly: 7, chest: 8, neck: 9, neckZ: 10, head: 11, headZ: 12, shX: 13, shY: 14, shZ: 15, upper: 16, fore: 17, arms: 18, size: 19, eye: 20, girth: 21, hand: 22};
export function measures({tall = 1, wide = 1, child = 0, old = 0, head = 1, hang = .1} = {}) {
  // a child is not a small grown-up: short legs, a big head
  const t = tall * lerp(1, .70, child), leg = t * lerp(1, .93, child), d = new Float64Array(24), hip = .925 * leg;
  d[D.ankle] = .085 * lerp(1, .84, child); d[D.hip] = hip; d[D.hipX] = .088 * t * (.75 + wide * .25); d[D.shin] = (hip - d[D.ankle]) * .492; d[D.thigh] = (hip - d[D.ankle]) * .508; d[D.ball] = .112 * t; d[D.pelvis] = hip + .03 * t; d[D.belly] = hip + .135 * t; d[D.chest] = hip + .265 * t;
  d[D.neck] = hip + .540 * t; d[D.neckZ] = -.012 * t; d[D.head] = hip + .604 * t; d[D.headZ] = .002; d[D.shX] = .170 * t * (.55 + wide * .45); d[D.shY] = hip + .478 * t; d[D.shZ] = -.012 * t; d[D.upper] = .272 * t; d[D.fore] = .246 * t; d[D.arms] = hang; d[D.size] = t; d[D.eye] = d[D.head] + .078 * head * lerp(1, .93, child); d[D.girth] = wide; d[D.hand] = .85 * lerp(1, .8, child); return d;
}

/* ---- heads: a skull of soft lumps, and a net pulled tight over it. A dozen faces are made once and shared ---- */
const ell = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), q = hypot(x / a / a, y / b / b, z / c / c); return q ? k * (k - 1) / q : -min(a, b, c); };
const cap = (x, y, z, a, b, ra, rb) => { const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], t = clamp01(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z)); return hypot(x - a[0] - X * t, y - a[1] - Y * t, z - a[2] - Z * t) - lerp(ra, rb, t); };
const fuse = (a, b, k) => min(a, b) - (max(k - abs(a - b), 0) / k) ** 2 * k / 4, carve = (a, b, k) => -fuse(-a, b, k);
const HR = [90, 60, 38, 21, 11, 2.5, -6, -13.5, -21, -31, -44, -62, -90], HA = [180, 147, 115, 85, 60, 40, 24, 11, 0];   // degrees: rings up and down, pieces from the back of the head to the nose
const around = j => (j <= 8 ? 90 - HA[j] : 90 + HA[16 - j]) * RAD;   // 270 at the back, 90 at the nose: x = cos, z = sin
const face = ([jaw, nose, cheek, chin, lip]) => {
  const skull = (x, y, z) => { const a = abs(x); let d = fuse(ell(x, y - .032, z + .012, .083, .100, .102), ell(x, y + .040, z - .026, .059 * jaw, .074, .068), .05); d = fuse(d, ell(a - .038 * jaw, y + .026, z - .060, .030, .028 * cheek, .030 * cheek), .04); return fuse(d, ell(x, y + .092 * chin, z - .062, .024 * jaw, .019, .022), .035); };
  const all = (x, y, z) => { const a = abs(x); let d = carve(skull(x, y, z), ell(a - .036, y - .006, z - .118, .021, .015, .021), .022); d = fuse(d, cap(a, y, z, [0, .034, .089], [.045, .031, .076], .010, .008), .024);
    d = fuse(d, cap(x, y, z, [0, .006, .095], [0, -.024, .108 + .010 * nose], .0085, .0135 * nose), .016); d = fuse(d, ell(a - .012 * nose, y + .027, z - .102, .0095 * nose, .0085, .010), .010); return fuse(d, cap(a, y, z, [0, -.057, .0885], [.012, -.057, .085], .0085 * lip, .006), .014); };
  const P = [], N = [], ray = (f, x, y, z) => { let r = .17; for (let k = 0; k < 16; k++) r -= .85 * f(x * r, y * r, z * r); return r; };
  for (const e of HR) for (let j = 0; j <= 16; j++) { const u = max(.02, cos(e * RAD)), t = around(j), x = cos(t) * u, y = sin(e * RAD), z = sin(t) * u, r = ray(all, x, y, z), h = .003, X = x * r, Y = y * r, Z = z * r; P.push(X, Y, Z); const a = all(X + h, Y, Z) - all(X - h, Y, Z), b = all(X, Y + h, Z) - all(X, Y - h, Z), c = all(X, Y, Z + h) - all(X, Y, Z - h), l = hypot(a, b, c) || 1; N.push(a / l, b / l, c / l); }
  const far = []; for (let i = 0; i <= 18; i++) for (let j = 0; j < 36; j++) { const e = (90 - i * 10) * RAD, t = j * 10 * RAD; far.push(ray(skull, cos(t) * cos(e), sin(e), sin(t) * cos(e))); }
  // how far the skull reaches in a direction, from the table
  const reach = (x, y, z) => { const i = (90 - Math.asin(max(-1, min(1, y))) / RAD) / 10, q = ((Math.atan2(z, x) / RAD + 360) % 360) / 10, a = min(17, floor(i)), b = floor(q), f = i - a, g = q - b, at = (m, n) => far[m * 36 + n % 36]; return lerp(lerp(at(a, b), at(a, b + 1), g), lerp(at(a + 1, b), at(a + 1, b + 1), g), f); };
  return {P, N, reach};
};
//                 jaw  nose cheek chin lip
const FACES = [[1, 1, 1, 1, 1], [1.12, 1.2, .95, 1.06, .9], [.92, .86, 1.05, .95, 1.15], [1.05, 1.1, 1.12, .98, 1.1], [.96, 1.25, .88, 1.08, .85], [1.16, 1.05, 1.15, 1, 1], [.90, .95, .95, 1.02, 1.2], [1.0, .72, 1.2, .90, 1.05]];
const heads = []; export const headOf = i => heads[i] ??= face(FACES[i]);

/* ---- colors people really wear in a foggy beach town ---- */
export const DYE = {navy: 0x354a6c, olive: 0x6b7249, rust: 0x96583d, cream: 0xe2d8c0, gray: 0x858a8e, mustard: 0xb99a58, coal: 0x484e57, wine: 0x7c3f48, teal: 0x487a80, sage: 0x8b9a7c, sand: 0xc2ab88, brick: 0x935243, denim: 0x587090, pale: 0x8ba0b5, black: 0x2f323a, khaki: 0x9c8a66, plum: 0x6c5270, forest: 0x3c5d4b, sky: 0x86a8bf, rose: 0xc98f86, white: 0xe9e4d9, brown: 0x6a5039, camel: 0xa88c66, blue: 0x476ca0, orange: 0xc06a42, lilac: 0x9a8fb0};
export const SKIN = [0xf0c4a2, 0xdfa980, 0xcb9576, 0xb07a56, 0x90603f, 0x6d452d, 0x50331f], HAIR = {black: 0x1b1413, dark: 0x2c1c15, brown: 0x4a2f1e, chestnut: 0x74492c, fair: 0xa9834e, gray: 0x8f8d8a, white: 0xd6d2ca, red: 0x85411f};

/* ---- clothes. Rows from the neck down: height over the hip joint, half width, front, back, in mm ---- */
const TOPS = {
  tee: {rows: '575 52 44 50|562 62 54 60|543 88 62 72|520 134 76 88|494 160 90 101|446 171 102 111|390 171 111 114|320 167 115 112|240 158 113 104|150 150 108 101|60 160 114 116|-20 178 120 134|-88 184 122 138', look: 'cloth', fold: .55, sleeve: '64 66 65 63 64 45 41 40 35 28 27', bare: 5, collar: 'tee', hang: .13},
  shirt: {rows: '575 52 44 50|562 62 54 60|543 90 64 74|520 138 80 92|494 165 95 106|446 177 107 116|390 178 116 119|320 175 121 117|240 168 120 111|150 161 116 109|60 168 120 121|-30 184 125 138|-120 191 126 142', look: 'check', fold: .7, sleeve: '66 71 69 64 60 56 54 51 47 40 29', collar: 'shirt', hang: .13},
  sweater: {rows: '575 54 46 52|562 64 56 62|543 92 66 76|520 140 82 94|494 167 98 109|446 179 110 119|390 181 119 122|320 178 124 121|240 172 124 115|150 168 122 114|50 176 127 128|-35 184 127 138|-78 176 121 134', look: 'cloth', fold: .6, sleeve: '68 74 72 68 63 60 58 56 52 40 29', rib: true, collar: 'crew', hang: .14},
  hoodie: {rows: '575 54 46 52|562 64 56 62|543 94 68 78|520 143 86 98|494 171 102 113|446 185 116 125|390 188 126 129|310 186 133 128|225 183 135 124|130 181 136 126|30 188 138 138|-50 190 137 145|-98 178 126 137', look: 'cloth', fold: .8, sleeve: '71 79 77 73 68 65 63 61 57 42 29', rib: true, collar: 'hood', hang: .16},
  puffy: {rows: '572 56 48 54|552 92 68 78|522 146 90 102|474 184 124 134|422 188 126 132|368 208 148 150|316 194 136 137|264 214 155 150|212 194 140 135|158 212 157 152|104 193 142 141|44 211 154 157|-22 190 136 146', look: 'quilt', fold: .35, sleeve: '72 78 88 76 84 72 80 69 72 43 29', collar: 'stand', hang: .21, baffle: true},
  vest: {rows: '572 56 48 54|552 90 66 76|522 138 86 98|474 166 116 126|422 172 120 126|368 194 140 142|316 184 130 131|264 202 148 143|212 184 134 129|158 200 150 145|104 184 137 136|44 202 148 151|-22 188 134 144', look: 'quilt', fold: .35, sleeve: '62 68 66 62 58 55 52 50 47 40 29', collar: 'stand', hang: .19, baffle: true, vest: true},
  shell: {rows: '575 54 46 52|562 66 58 64|543 96 70 80|520 145 88 100|494 173 104 115|446 186 118 125|390 188 127 129|310 187 133 128|225 185 136 125|130 187 139 129|30 194 143 142|-65 202 147 152|-165 206 148 156', look: 'cloth', fold: 1, sleeve: '70 78 76 72 68 65 63 61 57 45 30', collar: 'hood', hang: .17, sheen: .5},
  coat: {rows: '575 54 46 52|562 66 58 64|543 96 68 78|520 144 84 96|494 171 100 111|446 183 113 121|390 183 121 124|310 180 126 120|225 172 125 114|130 168 124 114|40 178 130 128|-50 190 136 142|-120 196 139 148', look: 'cloth', fold: .5, sleeve: '69 76 74 70 67 64 62 60 57 49 31', collar: 'lapel', hang: .15, tail: 'coat'},
  dress: {rows: '575 50 42 48|562 60 52 58|543 84 60 70|520 126 74 84|494 150 88 96|446 159 104 102|390 158 114 104|320 149 112 100|240 134 101 92|160 130 97 92|70 146 105 108|-15 164 113 126|-90 176 120 136', look: 'print', fold: .7, sleeve: '60 62 60 58 58 42 38 37 33 27 25', bare: 5, collar: 'tee', hang: .11, tail: 'dress'},
  poncho: {rows: '575 56 48 54|562 78 62 70|540 138 84 96|508 214 108 120|466 272 128 138|410 304 146 154|335 322 164 172|255 334 178 184|175 344 190 196|125 348 194 200|92 346 193 199|60 176 128 128|10 178 122 128', look: 'stripe', fold: .9, sleeve: '58 62 60 57 54 52 50 49 46 40 29', collar: 'scarf', hang: .10},
  tunic: {rows: '575 52 44 50|562 62 54 60|543 90 62 72|520 137 78 90|494 164 93 104|446 175 104 114|390 175 113 116|320 170 116 114|240 164 114 109|140 168 117 113|40 181 125 127|-60 195 133 144|-170 210 142 154', look: 'cloth', fold: .85, sleeve: '64 68 66 64 62 61 62 66 73 80 40', collar: 'tee', hang: .15},
  suede: {rows: '575 53 45 51|562 63 55 61|543 92 65 75|520 140 81 93|494 167 96 107|446 180 108 118|390 181 117 121|320 177 122 118|240 170 121 112|150 164 117 110|60 172 121 122|-20 186 126 138|-95 193 127 142', look: 'cloth', fold: .4, sleeve: '62 66 64 60 57 54 53 52 50 44 30', collar: 'shirt', hang: .14, vest: true},
  wetsuit: {rows: '575 50 46 50|562 58 54 58|543 84 60 70|520 128 74 86|494 153 88 98|446 163 100 107|390 161 108 108|296 151 107 103|288 150 107 102|165 134 98 95|60 143 100 106|-20 152 97 118|-90 140 78 104', look: 'rubber', fold: .15, sleeve: '58 62 61 57 52 48 46 44 40 33 28', collar: 'seal', hang: .12},
};
const LEGS = {   // radius along the leg: inside the hip, hip joint, then to the hem. drop: where the hem hangs over the ankle joint. folds gather at the knee and over the shoe
  straight: {r: '84 95 92 82 73 68 66 66 67 69 65', look: 'denim', fold: .8, drop: -.035}, wide: {r: '86 98 98 92 86 82 81 83 87 92 87', look: 'cloth', fold: 1, drop: -.045}, slim: {r: '82 93 90 78 68 63 62 60 55 51 47', look: 'denim', fold: .55, drop: .0}, work: {r: '85 97 95 87 79 74 72 73 74 76 71', look: 'cloth', fold: .9, drop: -.04},
  flare: {r: '84 95 92 82 72 65 62 68 85 104 98', look: 'denim', fold: .8, drop: -.045},
  leggings: {r: '79 88 84 73 62 57 56 57 48 40 36', look: 'cloth', fold: .1, drop: .01}, wetsuit: {r: '79 88 84 73 63 58 57 57 48 41 38', look: 'rubber', fold: .1, drop: .0}, shorts: {r: '85 99 104 109 60 58 55 57 50 39 37', t: [-.075, 0, .115, .300, .304, .360, .425, .500, .620], look: 'cloth', fold: .8, drop: .01, bare: 4}, bare: {r: '76 86 82 71 60 55 54 55 47 39 36', look: 'skin', fold: 0, drop: .01, bare: 0}, sweats: {r: '85 97 95 87 79 74 72 71 69 63 46', look: 'cloth', fold: 1, drop: .012},
};
const COLLARS = {   // a band around the neck, from the inside up and over: height, half width, front, back, how far the front dips
  tee: '556 60 52 58 14|566 62 54 60 16|567 66 58 64 16|558 70 60 68 16|546 74 62 72 16', crew: '552 60 52 58 6|576 62 54 60 8|580 69 61 67 8|566 76 67 75 8|546 80 68 78 8', shirt: '556 60 52 58 10|592 61 53 60 26|596 68 60 67 28|574 80 74 80 30|556 86 80 86 36', stand: '548 62 54 60 4|606 64 58 63 10|612 76 70 74 12|584 90 80 86 8|548 98 82 92 6', seal: '552 57 53 57 4|588 57 53 57 6|592 62 58 62 6|574 65 61 65 6|548 68 60 68 6',
  hood: '552 62 54 62 26|580 74 56 96 44|586 104 70 132 58|556 124 88 156 74|504 118 100 142 84', lapel: '556 62 54 60 40|600 64 56 66 70|606 80 70 80 86|572 104 92 98 130|532 122 100 104 170', scarf: '548 62 56 60 4|596 66 62 64 10|608 88 90 84 14|576 104 110 98 18|536 92 98 88 24', up: '548 66 60 64 10|580 78 74 80 14|584 92 88 96 16|556 108 98 112 20|516 112 98 112 30',
};
// the net of the hair, from the crown down. tip: tilt of the hat
export const HATS = {beanie: '170 1 1|159 46 54|136 88 99|104 107 118|74 111 122|74 118 130|50 119 131|30 114 126|28 101 112', tall: '196 1 1|182 50 58|150 92 104|108 109 121|74 111 122|74 118 130|48 119 131|28 114 126|26 101 112', cap: '152 1 1|145 50 56|124 86 97|92 104 114|56 107 117|50 108 118|45 107 117|44 104 114|46 100 110', sun: '158 1 1|153 56 62|130 88 98|92 104 114|56 110 120|36 178 188|30 180 190|48 112 122|50 100 110', flat: '146 1 1|140 62 74|118 100 118|92 112 128|66 113 122|58 110 118|50 108 117|46 105 115|48 100 110', floppy: '156 1 1|150 54 62|128 86 97|94 102 112|58 108 118|30 206 218|24 210 222|46 112 122|50 100 110', top: '216 1 1|214 84 92|205 92 101|130 86 96|66 98 108|44 156 168|38 160 172|52 106 116|52 98 108'};

/** what one has to know of somebody before the body itself is made: the measures, and how far the clothes stand out (as at the end of person) */
export const frameOf = spec => { const T = TOPS[spec.top[0]]; return {D: measures({...spec, hang: spec.hang ?? T.hang}), fat: lerp(1, spec.wide ?? 1, .8) * lerp(.94, 1.10, clamp01((mm(T.rows)[7][1] - .150) / .062)) * (1 + (spec.belly ?? 0) * .12)}; };
/* ---- making one person ---- */
const FINGER = [[.072, .0300, .0400, .014], [.081, .0102, .0130, .017], [.076, -.0097, -.0135, .020], [.059, -.0290, -.0385, .024]];   // index to little finger: length, where it starts and ends across the palm, how far it hangs in
const POOL = Array.from({length: PARTS.reduce((n, [, r, s]) => max(n, r * (s + 1)), 0)}, () => ({x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, j0: 0, j1: 0, w: 0, look: 0, c: null, fold: 0, rough: .92, fuzz: .45, dark: 0, u: 0, v: 0}));   // the corners of one part, used again for every part of everybody
const bump = (a, b, k) => sin(a * 2.3 + k) * sin(b * 3.1 + k * 1.7) * .5 + sin(a * 4.1 - b * 1.3 + k * 2.9) * .5;   // a small unevenness, so that nothing looks turned on a lathe
export function person(spec, shapes) {
  const d = measures({...spec, hang: spec.hang ?? TOPS[spec.top[0]].hang}), S = d[D.size], first = shapes.n, seed = spec.seed ?? 1, wide = spec.wide ?? 1, hip = d[D.hip], skin = hex(SKIN[spec.skin ?? 2]), dye = (c, k) => { const q = hex(typeof c === 'string' ? DYE[c] ?? HAIR[c] : c); return k ? shade(q, k) : q; };
  const T = TOPS[spec.top[0]], topC = dye(spec.top[1]), top2 = spec.top[2] ? dye(spec.top[2]) : null, L = LEGS[spec.legs[0]], legC = L.look === 'skin' ? skin : dye(spec.legs[1]), belly = spec.belly ?? 0, bust = spec.bust ?? 0, hips = spec.hips ?? 0, child = spec.child ?? 0, hs = (spec.head ?? 1) * 1.10 * lerp(1, .93, child), H = headOf(spec.face ?? 0), eye = d[D.eye], eyeZ = d[D.headZ] + .018 * hs;
  const topLook = spec.tie ? 'print' : T.look, topRough = spec.tie ? 1 : T.sheen ? .55 : T.look === 'quilt' ? .62 : T.look === 'rubber' ? .5 : .93, topFuzz = T.look === 'quilt' ? .35 : T.look === 'rubber' ? .3 : .55, P = []; let turn = 0;
  // one part: at(i, j, t, o) says where a corner lies and what it is; the slopes follow from its neighbors
  const part = (name, at, {pole = 0, normal = null, flip = false, open = false} = {}) => {
    const [is, R, N] = PARTS[turn++], w = N + 1; let n = 0; const Q = POOL; if (is !== name) throw new Error('part out of order: ' + name);
    for (let i = 0; i < R; i++) for (let j = 0; j <= N; j++) { const q = flip ? N - j : j, o = Q[n]; o.j0 = o.j1 = o.w = o.look = o.fold = o.dark = o.u = o.v = 0; o.rough = .92; o.fuzz = .45; o.c = topC; at(i, q, -PI / 2 + q / N * TAU, o); P[n * 3] = o.x; P[n * 3 + 1] = o.y; P[n * 3 + 2] = o.z; n++; }
    for (let i = 0; i < R; i++) for (let j = 0; j <= N; j++) {
      const k = i * w + j, q = Q[k]; if (normal) { normal(k, q); shapes.put(q); continue; }
      const a = (max(0, i - 1) * w + j) * 3, b = (min(R - 1, i + 1) * w + j) * 3, c = (i * w + (j ? j - 1 : open ? 0 : N - 1)) * 3, e = (i * w + (j < N ? j + 1 : open ? N : 1)) * 3, tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2]; let qx = P[e] - P[c], qy = P[e + 1] - P[c + 1], qz = P[e + 2] - P[c + 2];
      let x = qy * tz - qz * ty, y = qz * tx - qx * tz, z = qx * ty - qy * tx; const l = hypot(x, y, z); if (l < 1e-9 || (pole && (i === 0 || (pole > 1 && i === R - 1)))) { x = 0; y = i ? -1 : 1; z = 0; q.nx = x; q.ny = y; q.nz = z; } else { q.nx = x / l; q.ny = y / l; q.nz = z / l; }
      shapes.put(q);
    }
  };
  const nothing = name => part(name, (i, j, t, o) => { o.x = 0; o.y = hip; o.z = 0; });
  // a ring lying flat: half width a, front f, back b, a little squarer than an ellipse
  const ring = (o, t, y, a, f, b, sq = .92) => { const c = cos(t), s = sin(t); o.x = sign(c) * abs(c) ** sq * a; o.z = sign(s) * abs(s) ** sq * (s > 0 ? f : b); o.y = y; };

  /* the upper body */
  const rows = mm(T.rows), long = T.tail === 'coat' || T.tail === 'dress';
  part('torso', (i, j, t, o) => {
    const [h, a, f, b] = rows[i], s = sin(t), low = ss(.42, .10, h) * ss(-.25, .05, h), g = lerp(1, wide, ss(.56, .40, h)), breast = bust * exp(-(((h - .375) / .07) ** 2)) * max(0, s) ** 2 * (.55 + .45 * abs(cos(t)));
    ring(o, t, hip + h * S, a * S * g * (1 + low * belly * .10 + hips * .10 * ss(.10, -.03, h)), (f * g + belly * .085 * low + breast * .045) * S, (b * g + belly * .02 * low + hips * .018 * ss(.10, -.05, h)) * S);
    if (T.look !== 'rubber' && i > 3) { const k = bump(t, h * 9, seed) * (T.look === 'quilt' ? .004 : .0055) * S; o.x += cos(t) * k; o.z += s * k; }
    o.z += (d[D.neckZ] * ss(.35, .55, h)); o.look = LOOK[topLook]; o.fold = T.fold * (.45 + .55 * ss(.30, .05, h)); o.rough = topRough; o.fuzz = topFuzz; o.u = t * a * .9; o.v = T.baffle ? (i - 2) * .05 : h; o.dark = ss(.45, .60, h) * .5 + .3 * ss(.40, .46, h) * abs(cos(t)) ** 6;
    if (T.rib && i === 11) { o.look = LOOK.rib; o.u = j / 14 * 1.0; o.c = shade(topC, .92); }
    if (T.look === 'rubber') { o.c = top2 && h > .292 ? top2 : topC; }
    // the half joint between pelvis and chest carries the waist
    if (h > .34) o.j0 = o.j1 = J.chest; else if (h > .22) { o.j0 = J.belly; o.j1 = J.chest; o.w = ss(.20, .36, h); } else if (h > .02) { o.j0 = J.pelvis; o.j1 = J.belly; o.w = ss(-.02, .20, h); } else { o.j0 = J.pelvis; o.j1 = cos(t) > 0 ? J.hiL : J.hiR; o.w = .55 * abs(cos(t)) * ss(.02, -.12, h) + .62 * max(0, s) * min(1, abs(cos(t)) * 2.5) * ss(.02, -.12, h); }
  });
  const nk = spec.neck ?? [spec.hat?.[0] === 'hood' ? 'up' : T.collar, spec.top[1]], nc = mm(COLLARS[nk[0]]), nColor = nk[0] === 'tee' ? shade(topC, .9) : dye(nk[1]);
  part('collar', (i, j, t, o) => { const [h, a, f, b, dip] = nc[i], s = sin(t), g = nk[0] === 'hood' || nk[0] === 'up' ? 1 : lerp(1, wide, .4); ring(o, t, hip + (h - dip * ss(.0, 1, s)) * S, a * S * g, f * S * g, b * S * g, 1); o.z += d[D.neckZ]; o.c = i < 2 ? shade(nColor, .7) : nColor; o.look = nk[0] === 'stand' ? LOOK.cloth : nk[0] === 'crew' || nk[0] === 'scarf' ? LOOK.rib : nk[0] === 'seal' ? LOOK.rubber : LOOK.cloth; o.u = j / 12 * .5; o.v = h; o.fold = nk[0] === 'hood' || nk[0] === 'scarf' || nk[0] === 'up' ? .9 : .3; o.rough = topRough; o.fuzz = topFuzz; o.dark = i < 2 ? .75 : 0; o.j0 = J.chest; o.j1 = J.neck; o.w = i < 3 ? .55 : .2; if (nk[0] === 'hood') o.w *= .5; });

  /* arms: a round shoulder that starts inside the body, the elbow, a cuff with an inside */
  const TA = T.bare ? [-.028, -.021, .012, .080, .165, .168, .272, .360, .440, .480, .474] : [-.028, -.021, .012, .080, .160, .225, .300, .375, .440, .480, .474], sr = T.sleeve.split(' ').map(x => x / 1000), full = d[D.upper] + d[D.fore], reachA = [.22, .60, .97, 1, 1, 1, 1, 1, 1, 1, 1], el = d[D.upper];
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const j0 = J['sh' + side], up = J['up' + side], eb = J['el' + side], fo = J['fo' + side], ha = J['ha' + side], X = d[D.shX] * s, g = lerp(1, wide, .7), short = T.bare;
    part('arm' + side, (i, j, t, o) => {
      const at = i < 3 ? TA[i] * S : i < 9 ? TA[i] / .518 * full : i === 9 ? full * .962 : full * (short ? .94 : .952), r = sr[i] * reachA[i] * S * (i > 9 && !short ? 1 : g) * (i > 9 && short ? .8 : 1), c = cos(t), q = sin(t), slack = i > 3 && i < 9 && !short ? bump(t * 1.3, i * .9, seed + s) * .005 : 0;
      o.x = X + c * (r + slack) * (i < 3 ? .96 : 1) - s * [.026, .020, .006, 0, 0, 0, 0, 0, 0, 0, 0][i] * S; o.z = d[D.shZ] + q * (r + slack); o.y = d[D.shY] - at; o.look = LOOK[T.vest ? 'cloth' : topLook]; o.u = t * .06; o.v = T.baffle && !T.vest ? (i - 2) * .05 + .025 : -at; o.fold = T.fold * (T.look === 'quilt' ? 1 : .75 + .5 * exp(-(((at - el) / .10) ** 2))); o.rough = topRough; o.fuzz = topFuzz; o.c = T.vest ? top2 ?? topC : T.look === 'rubber' && top2 ? top2 : topC;
      if (short !== undefined && i >= short) { o.c = i === short ? shade(skin, .6) : skin; o.look = LOOK.skin; o.rough = .62; o.fuzz = .16; o.fold = 0; if (i > 9) o.y += .004; }
      if (T.rib && i === 9) { o.look = LOOK.rib; o.c = shade(topC, .92); } if (T.rib && i === 8) { o.look = LOOK.rib; o.u = j / 8 * .3; o.c = shade(topC, .92); }
      o.dark = i === 10 ? .9 : (i < 5 ? .35 * max(0, -c * s) : .12 * max(0, -c * s));
      const e = at - el; if (i < 2) { o.j0 = J.chest; o.j1 = j0; o.w = i ? .9 : .5; } else if (i === 2) { o.j0 = j0; o.j1 = up; o.w = .35; } else if (i === 3) { o.j0 = j0; o.j1 = up; o.w = .85; } else if (e < -.055 * S) { o.j0 = o.j1 = up; } else if (e < 0) { o.j0 = eb; o.j1 = up; o.w = clamp01(-e / (.075 * S)); } else if (e < .075 * S) { o.j0 = eb; o.j1 = fo; o.w = clamp01(e / (.075 * S)); } else { o.j0 = o.j1 = fo; }
    });
  }
  /* hands: a narrow wrist that comes out of the cuff, a palm, four fingers and a thumb; for people further off the fingers are one soft shape. grip: 0 open and easy, 1 closed around something */
  [['L', 1], ['R', -1]].forEach(([side, s], k) => {
    const rosy = blend(skin, [skin[0] * 1.12, skin[1] * .92, skin[2] * .9], .5), ha = J['ha' + side], fo = J['fo' + side], X = d[D.shX] * s, Y = d[D.shY] - full, Z = d[D.shZ], q = d[D.hand] * lerp(1, wide, .3) , grip = spec.grip?.[k] ?? 0, open = [[-.044, .0245, .0200, 0], [.008, .0250, .0180, 0], [.050, .0385, .0165, -.001], [.093, .0415, .0140, .002], [.140, .036, .0110, .012], [.176, .020, .0065, .027]], shut = [[-.044, .0245, .0200, 0], [.008, .0250, .0180, 0], [.050, .0385, .0175, 0], [.093, .0405, .0165, .005], [.104, .037, .0140, .040], [.070, .031, .0105, .052]];
    part('hand' + side, (i, j, t, o) => { const a = open[i], b = shut[i], [y, w, th, inw] = a.map((v, m) => lerp(v, b[m], grip)); o.x = X + cos(t) * th * q - s * inw * q; o.y = Y - y * q; o.z = Z + sin(t) * w * q + (i > 3 ? 0 : .002); o.c = i > 3 ? rosy : skin; o.look = LOOK.skin; o.rough = .6; o.fuzz = .16; o.u = sin(t) * w; o.v = -.3 - y; o.j0 = fo; o.j1 = ha; o.w = [0, .6][i] ?? 1; o.dark = i ? .1 * max(0, -cos(t) * s) : .5; }, {pole: 0});
    const TH = [[.022, .020, .000, .0135], [.052, .044, -.004, .0130], [.082, .056, -.010, .0110], [.104, .058, -.015, .0050]], TG = [[.022, .020, .000, .0135], [.050, .040, -.012, .0130], [.074, .038, -.036, .0110], [.080, .024, -.052, .0055]];
    part('thumb' + side, (i, j, t, o) => { const [y, z, x, r] = TH[i].map((v, m) => lerp(v, TG[i][m], grip)); o.x = X + s * x * q + cos(t) * r * q; o.y = Y - y * q; o.z = Z + z * q + sin(t) * r * q; o.c = skin; o.look = LOOK.skin; o.rough = .6; o.fuzz = .16; o.u = -.3; o.v = -.3; o.j0 = o.j1 = ha; });
    // every finger is a small tube of four rings: straight and a little spread, or rolled in. The sides that look at the next finger are darker: that is the line one sees between them
    for (let f = 0; f < 4; f++) part('finger' + side + f, (i, j, t, o) => {
      const [long, z0, z1, curl] = FINGER[f], e = [0, .40, .74, 1][i], [dn, inn] = [[.082, .003], [.109, .017], [.104, .045], [.074, .054]][i], k = long / .075, a = lerp(e * curl * 26, [.35, 1.0, 2.3, 3.0][i], grip), out = -s * cos(t) * [.0101, .0097, .0086, .0045][i], y = lerp(.082 + e * long * (1 - e * curl * 4), .082 + (dn - .082) * k, grip) - sin(a) * out, x = lerp(.001 + curl * e ** 1.6, inn * lerp(1, k, .5), grip) + cos(a) * out, z = lerp(lerp(z0, z1, e), z0 * .96, grip) + sin(t) * [.0101, .0097, .0086, .0045][i];
      o.x = X - s * x * q; o.y = Y - y * q; o.z = Z + z * q + .002; o.c = i > 1 ? rosy : skin; o.look = LOOK.skin; o.rough = .6; o.fuzz = .16; o.u = -.3; o.v = -.3; o.j0 = o.j1 = ha; o.dark = .42 * abs(sin(t)) * (i < 3 ? 1 : .3); });
  });

  /* legs, from inside the hips to a hem that hangs over the shoe */
  const lr = L.r.split(' ').map(x => x / 1000), TL = L.t ?? [-.075, .0, .115, .235, .350, .425, .500, .600, .720], legLen = d[D.thigh] + d[D.shin], footLook = spec.feet[0], barefoot = footLook === 'bare', knee = d[D.thigh];
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const hf = J['hi' + side], th = J['th' + side], kn = J['kn' + side], si = J['si' + side], X = d[D.hipX] * s, g = lerp(1, wide, .75);
    part('leg' + side, (i, j, t, o) => {
      const hem = legLen - L.drop, y = i < 2 ? TL[i] * S : i < 9 ? TL[i] / .84 * legLen : hem - (i === 10 ? .006 : 0), c = cos(t), q = sin(t); let r = lr[i] * S * g * (i < 3 ? (1 + hips * .06) * [.80, .84, .91][i] : 1); if (i === 10) r *= .86; if (i < 6 && (T.tail || spec.skirt)) r *= [.60, .60, .55, .60, .70, .86][i];   /* nobody sees the thighs under a coat or a skirt, and in a long step they came through it */
      const slack = i > 3 && L.fold > .4 ? bump(t * 1.2, i * 1.1, seed + 3 * s) * .006 * L.fold : 0, calf = i > 5 && i < 9 && r < .062 * S ? .006 : 0; o.x = X + c * (r + slack) - (i < 1 ? s * .02 : 0); o.z = q * (r + slack) * 1.03 - calf + (i < 2 ? -.004 : 0) + (i > 8 ? .008 * S : 0); o.y = hip - y;
      o.look = LOOK[L.look]; o.c = legC; o.u = t * .08; o.v = -y; o.fold = L.fold * (.35 + .65 * (exp(-(((y - knee) / .10) ** 2)) + ss(hem - .22, hem - .02, y) + .5 * ss(.14, 0, y))); o.rough = L.look === 'rubber' ? .5 : .9; o.fuzz = L.look === 'rubber' ? .3 : .4;
      if (L.bare !== undefined && i >= L.bare) { o.c = L.bare && i === L.bare ? shade(skin, .6) : skin; o.look = LOOK.skin; o.rough = .62; o.fuzz = .16; o.fold = 0; }
      o.dark = (i === 10 ? .85 : 0) + .45 * ss(.22, .0, y) * max(0, -c * s) + .15 * max(0, -c * s);
      const e = y - knee; if (i === 0) { o.j0 = J.pelvis; o.j1 = hf; o.w = .5; } else if (i === 1) { o.j0 = hf; o.j1 = th; o.w = .15; } else if (i === 2) { o.j0 = hf; o.j1 = th; o.w = .8; } else if (e < -.09 * S) o.j0 = o.j1 = th; else if (e < 0) { o.j0 = kn; o.j1 = th; o.w = clamp01(-e / (.10 * S)); } else if (e < .10 * S) { o.j0 = kn; o.j1 = si; o.w = clamp01(e / (.10 * S)); } else o.j0 = o.j1 = si;
    });
    // shoes point ahead: heel first, then the toes, with a joint at the ball
    const kid = lerp(1, .74, child) * lerp(1, S, .5), ft = J['ft' + side], to = J['to' + side], boot = footLook === 'boots', ax = X, col = barefoot ? skin : dye(spec.feet[1]);
    const F = barefoot ? [[-.055, .012, .012, .040], [-.045, .030, .002, .080], [.000, .033, .002, .100], [.060, .036, .003, .072], [.118, .043, .002, .040], [.170, .041, .002, .027], [.196, .018, .006, .018]] : boot ? [[-.072, .014, .012, .06], [-.060, .038, 0, .15], [.000, .046, 0, .165], [.062, .045, 0, .098], [.120, .051, 0, .068], [.176, .046, .002, .056], [.208, .016, .012, .034]] : [[-.070, .014, .012, .052], [-.058, .036, 0, .096], [.000, .042, 0, .112], [.062, .045, 0, .088], [.122, .051, 0, .062], [.176, .046, .002, .052], [.208, .016, .012, .032]];
    part('shoe' + side, (i, j, t, o) => { const [z, w, lo, hi] = F[i], c = cos(t), q = sin(t), m = (lo + hi) / 2, sq = .72; o.x = ax + sign(c) * abs(c) ** sq * w * kid - s * (z > .1 ? (z - .1) * .10 : 0); o.y = (m + sign(q) * abs(q) ** sq * (hi - lo) / 2) * kid; o.z = z * kid; o.c = barefoot ? skin : col; o.look = barefoot ? LOOK.skin : LOOK.shoe; o.u = t * .05; o.v = o.y; o.rough = barefoot ? .62 : .75; o.fuzz = .15; o.dark = i === 2 && q > .5 ? .5 : 0; o.j0 = ft; o.j1 = to; o.w = ss(.095, .135, z); });
  }
  if (T.tail === 'dress') nothing('seat'); else part('seat', (i, j, t, o) => { const [h, a, f, b] = mm('62 134 92 92|20 148 100 110|-20 156 101 120|-85 136 70 104|-128 40 24 40')[i], g = wide * (T.tail ? .95 : 1); ring(o, t, hip + h * S, a * S * g * (1 + hips * .10 * ss(.10, -.03, h)), (f * g + belly * .05 * ss(-.1, .1, h)) * S, (b * g + hips * .018 * ss(.10, -.05, h)) * S); if (i === 4) o.z -= .004; o.c = legC; o.look = LOOK[L.look === 'skin' ? 'cloth' : L.look]; if (L.look === 'skin') o.c = dye(spec.legs[1] ?? 'white'); o.fold = L.fold * .6; o.u = t * .15; o.v = h; o.dark = i > 2 ? .55 * (1 - abs(cos(t))) ** .7 : 0; o.j0 = J.pelvis; o.j1 = cos(t) > 0 ? J.hiL : J.hiR; o.w = i < 2 ? 0 : min(.65, abs(cos(t)) * (i - 1) * .3); }, {pole: 0});

  /* the head: the net of one of the faces, turned by nothing, colored by the person */
  const beard = spec.beard ?? 0, hc = dye(spec.hair[1]), bc = shade(hc, .8);
  part('head', (i, j, t, o) => { const k = (i * 17 + j) * 3, x = H.P[k], y = H.P[k + 1], z = H.P[k + 2]; const hairy = beard * ss(-.030, -.052, y) * ss(-.015, .02, z + (y + .05) * .3) * (i < 12 ? 1 : 0), out = 1 + hairy * lerp(.05, .20, ss(-.05, -.10, y)) * beard, lift = hairy * beard; o.x = x * hs * out; o.y = eye + (y - lift * .016 * ss(-.06, -.1, y)) * hs; o.z = eyeZ + (z * out + lift * .004) * hs; o.c = hairy ? blend(skin, bc, min(.94, hairy * 1.2)) : skin; o.look = j >= 4 && j < 12 ? LOOK.face : LOOK.skin; o.u = x; o.v = y; o.fold = hairy; o.rough = lerp(.6, .9, hairy); o.fuzz = lerp(.16, .5, hairy); o.dark = i > 10 ? .55 : i === 10 ? .1 : 0; o.j0 = o.j1 = J.head; }, {normal: (k, q) => { q.nx = H.N[k * 3]; q.ny = H.N[k * 3 + 1]; q.nz = H.N[k * 3 + 2]; }});
  const covered = ['hood', 'beanie', 'tall'].includes(spec.hat?.[0]) || ['bob', 'long', 'curly', 'afro'].includes(spec.hair[0]);
  for (const [side, s] of [['L', 1], ['R', -1]]) part('ear' + side, (i, j, t, o) => { const q = covered ? .55 : 1, y = [.030, .002, -.030][i], r = [.006, .017, .005][i] * q; o.x = s * (.083 + (i === 1 ? .008 : 0) + cos(t) * s * .006) * hs * (covered ? .97 : 1); o.y = eye + (y * q - .004) * hs; o.z = eyeZ + (-.016 + sin(t) * r) * hs; o.c = blend(skin, [skin[0] * 1.1, skin[1] * .8, skin[2] * .75], .5); o.look = LOOK.skin; o.rough = .6; o.fuzz = .3; o.dark = .25; o.j0 = o.j1 = J.head; }, {pole: 2});
  part('neck', (i, j, t, o) => { const r = lerp(.053, .058, wide > 1 ? 1 : .3) * S ** .5 * (1 - .06 * (i === 1)); o.x = cos(t) * r; o.z = lerp(d[D.neckZ] - .004, eyeZ - .018 * hs, 1 - i / 2) + sin(t) * r; o.y = lerp(eye - .070 * hs, d[D.neck] - .02 * S, i / 2); o.c = skin; o.look = LOOK.skin; o.rough = .6; o.fuzz = .1; o.dark = .35; o.j0 = [J.head, J.neck, J.chest][i]; o.j1 = o.j0; });

  /* hair and hats: a net from the crown down */
  const [cut, ] = spec.hair, hat = spec.hat?.[0], hatC = spec.hat ? dye(spec.hat[1] ?? spec.top[1]) : null, put = (o, x, y, z) => { o.x = x * hs; o.y = eye + y * hs; o.z = eyeZ + z * hs; };
  if (hat && hat !== 'hood') {
    const B = mm(HATS[hat]), tip = hat === 'cap' || hat === 'flat' ? -.10 : hat === 'sun' || hat === 'floppy' ? -.06 : hat === 'top' ? -.09 : -.2, ct = cos(tip), st = sin(tip), brim = hat === 'cap' || hat === 'flat';
    part('hair', (i, j, t, o) => { let [y, a, b] = B[i], x = cos(t) * a, z = sin(t) * b - .010 - (hat === 'beanie' || hat === 'tall' ? max(0, y - .09) * .42 : 0); const f = max(0, sin(t));
      if (brim && i > 4 && i < 7) { const out = ss(.55, .85, f) * (hat === 'cap' ? .074 : .034); z += out; y -= out * .20; if (i === 6) y -= .004; } if ((hat === 'sun' || hat === 'floppy') && (i === 5 || i === 6)) y -= (hat === 'floppy' ? .030 : .018) * bump(t, 1, seed) + .012 * f;
      put(o, x, y * ct - z * st + .004, y * st + z * ct); const cuff = (hat === 'beanie' || hat === 'tall') && i > 3; o.c = i === 8 ? shade(hatC, .5) : cuff ? shade(hatC, .94) : hatC; o.look = hat === 'beanie' || hat === 'tall' ? LOOK.rib : hat === 'sun' ? LOOK.stripe : LOOK.cloth; o.u = j / 14 * (cuff ? .5 : .5); o.v = hat === 'sun' ? y * .2 : y; o.fold = .1; o.rough = .92; o.fuzz = .55; o.dark = i > 6 ? .5 : 0; o.j0 = o.j1 = J.head; }, {pole: 1});
  } else {
    // three rules make every cut: how far down the skull it grows (front, side, back), how thick it is, how far it hangs free below
    const K = {crop: [66, 88, 118, .007, .006, 0, 0], short: [67, 92, 122, .024, .013, 0, 0], shaggy: [76, 100, 126, .030, .024, .02, 0], bob: [68, 96, 104, .024, .024, .105, 0], long: [66, 96, 104, .022, .020, .26, 0], curly: [68, 98, 122, .052, .046, .03, .012], afro: [70, 104, 124, .092, .082, .02, .012], bun: [64, 90, 120, .010, .009, 0, 0], tail: [64, 90, 118, .012, .010, 0, 0], bald: [84, 92, 120, .004, .012, 0, 0], none: [20, 20, 20, -.02, -.02, 0, 0], hood: [54, 104, 104, .030, .030, .150, 0]}, hood = hat === 'hood', band = spec.band && !hood ? dye(spec.band[1]) : null, [gf, gs, gb, tk, ts, hang, curl] = K[hood ? 'hood' : cut], col = hood ? hatC : hc;
    part('hair', (i, j, t, o) => {
      const f = sin(t), sd = abs(cos(t)), front = ss(.55, .80, f), back = ss(.15, -.6, f), reachDeg = lerp(lerp(gs, gb, back), gf, front), free = hang * (1 - ss(.50, .72, f)) * (hood ? 1 : lerp(.85, 1, back)), start = cut === 'bald' && !hood ? 74 : 0, over = free > 0 ? 6 : 8, k = band ? (over < 8 ? [0, .28, .55, .72, .735, .88, 1, 1, 1] : [0, .2, .4, .6, .72, .735, .875, .89, 1])[i] : min(1, i / over), bound = band && (over < 8 ? i === 4 || i === 5 : i === 5 || i === 6), e = lerp(start, reachDeg, k) * RAD, lean = hood ? -.12 : -.30, X = cos(t) * sin(e), y0 = cos(e), z0 = f * sin(e), Y = y0 * cos(lean) - z0 * sin(lean), Z = y0 * sin(lean) + z0 * cos(lean);
      const wave = hood ? .003 * bump(t * 2, i, seed) : curl * bump(t * 3.1, i * 1.7, seed) + (cut === 'short' || cut === 'shaggy' ? .006 * bump(t * 2.4, i * 1.3, seed) : .002 * bump(t * 4, i, seed)), thick = lerp(tk, ts, ss(.2, .9, k)) * (i === 8 && !free ? .1 : 1) * ((cut === 'curly' || cut === 'afro') && !hood ? 1 - .62 * ss(.10, .62, f) * ss(.40, .85, k) : 1) * (bound ? .8 : 1) + (bound ? .003 : wave) + (hood ? .022 * back * ss(.3, .1, abs(k - .45)) : 0) - (cut === 'bald' && !hood ? .035 * front : 0), r = H.reach(X, Y, Z) + thick; let x = X * r, y = Y * r, z = Z * r;
      if (free > 0 && i > 5) { const q = (i - 5) / 3, inw = hood ? .10 : cut === 'long' ? .10 : .02; y = lerp(y, -(hood ? .135 : hang === .26 ? .24 : cut === 'shaggy' ? .075 : .105), q); x *= 1 - inw * q; z = z * (1 - inw * q) - (cut === 'long' ? .018 * q : 0) + (hood ? .012 * q * (f > 0 ? 1 : 0) : 0); if (i === 8 && !hood) { x *= .86; z *= .86; y += .012; } }
      put(o, x, y, z); o.c = bound ? band : i === 8 && !free ? shade(col, .8) : col; o.look = bound ? LOOK[spec.band[0] === 'crown' ? 'print' : 'cloth'] : hood ? LOOK[T.look === 'quilt' ? 'cloth' : T.look] : LOOK.hair; o.u = t * .1; o.v = y; o.fold = hood ? .7 : .5; o.rough = hood ? topRough : .55; o.fuzz = hood ? topFuzz : .6; o.dark = i > 7 ? .5 : 0; const low = (cut === 'long' || hood) && free > 0 ? ss(5, 8, i) : 0; o.j0 = J.head; o.j1 = low > .5 ? J.chest : J.neck; o.w = low * .6;
    }, {pole: 1});
  }

  /* what hangs below the waist: a coat to the knee, a wide skirt. Its sides go with the legs, its middle stays between them */
  if (T.tail || spec.skirt) {
    const coat = T.tail === 'coat', len = (spec.skirt ?? (coat ? .40 : .46)) * S, base = coat ? [.196, .139, .148] : [.176, .120, .136], g = wide;
    part('skirt', (i, j, t, o) => { const k = min(1, i / 5), y = -.075 * S - k * len, flare = coat ? 1 + k * .10 : 1 + k * .55, wave = (coat ? .008 : .022) * k * sin(t * (coat ? 4 : 6) + seed); ring(o, t, hip + y, (base[0] * flare + wave) * S * g, (base[1] * flare * (coat ? 1 : 1.05) + wave) * S * g, (base[2] * flare + wave) * S * g); if (i === 6) { o.x *= .94; o.z *= .94; o.y += .01; } if (coat && i > 0) o.z += .01 * k * sign(o.z); o.c = i === 6 ? shade(topC, .5) : topC; o.look = LOOK[T.look]; o.fold = T.fold; o.u = t * .19; o.v = y; o.rough = topRough; o.fuzz = topFuzz; o.dark = i === 6 ? .9 : 0;
      const side = clamp01(cos(t) * .9 + .5); if (i < 1) { o.j0 = J.pelvis; o.j1 = cos(t) > 0 ? J.hiL : J.hiR; o.w = .5 * abs(cos(t)); } else if (i < 2) { o.j0 = J.hiR; o.j1 = J.hiL; o.w = side; } else { o.j0 = J.thR; o.j1 = J.thL; o.w = side; } });
  } else nothing('skirt');

  /* one more soft thing: a bun, a tail of hair, a pompom, a beard, a backpack, a bag */
  const under = {short: [-.052, .010, 100], shaggy: [-.080, .018, 110], crop: [-.050, .004, 95], bob: [-.112, .020, 122], long: [-.250, .020, 122], curly: [-.095, .036, 118], bun: [-.050, .008, 100], tail: [-.050, .008, 100], bald: [-.050, .008, 95], afro: [-.090, .060, 118]}[cut], ex = spec.extra?.[0] ?? (hat && hat !== 'hood' && under ? 'under' : cut === 'bun' ? 'bun' : cut === 'tail' ? 'tail' : null), xc = spec.extra?.[1] ? dye(spec.extra[1]) : hc;
  if (!ex) nothing('extra'); else part('extra', (i, j, t, o) => {
    const e = i / 4, b = sin(e * PI), c = cos(e * PI), hard = e < .02 || e > .98 ? .02 : 1; o.c = xc; o.j0 = o.j1 = J.head; o.u = t * .05; o.v = e * .2; o.look = LOOK.hair; o.rough = .55; o.fuzz = .5; o.fold = .5;
    if (ex === 'under') { const a = (-90 + (j / 8 * 2 - 1) * under[2]) * RAD, x = cos(a), z = sin(a), y = lerp(.045, under[0], e), low = max(0, -.03 - y), l = hypot(x, y * 6, z), r = H.reach(x / l, (y / .1) / hypot(1, y / .1), z / l) * .98 + under[1] * sin(min(1, e + .35) * PI * .62) + (cut === 'curly' || cut === 'afro' ? .012 * bump(a * 3, i * 2, seed) : .003 * bump(a * 4, i, seed)), in1 = 1 - low * (cut === 'long' ? .45 : 1.0), q = max(.074, r * sqrt(max(.2, 1 - (y / .16) ** 2))) * in1; put(o, x * q, y, z * q * 1.02 - .006); o.u = a * .1; o.v = y; o.dark = i === 0 ? .4 : 0; const k = cut === 'long' ? ss(.4, 1, e) : 0; o.j1 = k > .5 ? J.chest : J.neck; o.w = k * .6; }
    else if (ex === 'bun') put(o, cos(t) * b * .038, .118 + c * .030, -.082 + sin(t) * b * .036);
    else if (ex === 'pompom') { put(o, cos(t) * b * .030, .172 + c * .028, -.040 + sin(t) * b * .030); o.look = LOOK.fur; }
    else if (ex === 'tail') { const r = [.004, .024, .030, .025, .004][i]; put(o, cos(t) * r, lerp(.06, -.16, e), -.112 - .030 * sin(e * PI * .8) + sin(t) * r); o.j1 = J.neck; o.w = e * .6; }
    else if (ex === 'pack') { const [h, q] = [[.475, .02], [.452, .74], [.37, 1], [.125, .96], [.100, .02]][i], sq = .6, ct = cos(t), s2 = sin(t); o.x = sign(ct) * abs(ct) ** sq * .135 * q * S; o.z = (-.19 + sign(s2) * abs(s2) ** sq * .078 * q) * S; o.y = hip + h * S; o.look = LOOK.cloth; o.rough = .85; o.fold = .4; o.j0 = o.j1 = J.chest; }
    else if (ex === 'bag') { const sq = .6, ct = cos(t), s2 = sin(t), y = lerp(-.02, -.34, e), q = [.75, .95, 1, 1, .8][i]; o.x = (.235 * wide + .02 + sign(ct) * abs(ct) ** sq * .045 * q) * S; o.z = (-.02 + sign(s2) * abs(s2) ** sq * .15 * q) * S; o.y = hip + y * S; o.look = LOOK.cloth; o.rough = .9; o.fold = .6; o.j0 = J.pelvis; o.j1 = J.pelvis; }
  }, ex === 'under' ? {open: true} : {pole: 2});
  return {first, D: d, spec, hair: b8(hc[0]) + b8(hc[1]) * 256 + b8(hc[2]) * 65536, beard, fat: lerp(1, wide, .8) * lerp(.94, 1.10, clamp01((rows[7][1] - .150) / .062)) * (1 + belly * .12)};
}
/** a place on somebody's clothes: h over the hip joint (meters, for a person of 1.75 m), t around the body (0 left, PI / 2 ahead, PI right), out: so far off the cloth. For a strap or whatever else is worn on top */
export function onCloth(spec, d, h, t, out = 0) {
  const T = TOPS[spec.top[0]], R = mm(T.rows), S = d[D.size], wide = spec.wide ?? 1; let i = 0; while (i < R.length - 2 && R[i + 1][0] > h) i++; const k = clamp01((R[i][0] - h) / (R[i][0] - R[i + 1][0])), at = q => lerp(R[i][q], R[i + 1][q], k) * lerp(1, wide, ss(.56, .40, h)) * S + out + (i > 3 ? bump(t, h * 9, spec.seed ?? 1) * .0055 * S : 0), c = cos(t), s = sin(t);
  const [j0, j1, w] = h > .34 ? [J.chest, J.chest, 0] : h > .22 ? [J.belly, J.chest, ss(.20, .36, h)] : [J.pelvis, J.belly, ss(-.02, .20, h)]; return {x: sign(c) * abs(c) ** .92 * at(1), y: d[D.hip] + h * S, z: sign(s) * abs(s) ** .92 * at(s > 0 ? 2 : 3) + d[D.neckZ] * ss(.35, .55, h), j0, j1, w};
}

