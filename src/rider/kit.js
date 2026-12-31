// The rider, the board, the surfboard: shapes, bones, and how a pose becomes a body. The look comes from reference/rider.html.
// Axes: +z travel, +y up, +x the rider's left when facing travel. Meters, seconds, degrees. Moves and their timing are in moves.js, the bike in bike.js, the skin of all of them in skin.js.
//   const rider = new Rider(), board = new Skateboard();   every picture:  board.place(matrix, {spin, flip, tilt}); rider.pose(p, matrix, board, soft); dress(rider.skin, board.skin);
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import {Skin, RING} from './skin.js';
import {LIGHT} from '../shared/device.js';
const { attribute, float, vec2, vec3, mix, smoothstep: ss, clamp: sat, select, texture, positionView, positionViewDirection, normalView, specularColor, specularColorBlended, specularF90, diffuseColor, metalness } = TSL;

// ---------- small math. The first group is for building and may create things
const { sin, cos, abs, min, max, sqrt, exp, floor, sign, acos, PI } = Math, TAU = PI * 2, RAD = PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), M = () => new THREE.Matrix4(), UP = V(0, 1);
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, f) => a + (b - a) * f, ease = x => (x = clamp(x), x * x * (3 - 2 * x)), len = (x, y, z = 0) => sqrt(x * x + y * y + z * z), bell = (x, c, w) => exp(-(((x - c) / w) ** 2));
const sum = (a, ...r) => { const v = a.clone(); for (let i = 0; i < r.length; i += 2) v.addScaledVector(r[i], r[i + 1]); return v; };   // a + b*k + c*l + ...
const cross = (a, b) => V().crossVectors(a, b), to = (a, b) => V().subVectors(b, a), mul = (...m) => m.reduce((a, b) => a.multiply(b), M()), shift = (x, y, z) => M().makeTranslation(x, y, z), rotX = a => M().makeRotationX(a), rotZ = a => M().makeRotationZ(a);
/** number tables are text: rows split by |, in thousandths (so millimeters) */
const mm = s => s.split('|').map(r => r.trim().split(/\s+/).map(x => x / 1000));
/** a smooth curve through [x, y] keys: cubic with monotone slopes, so it never overshoots a key and hangs at every extreme. It shapes bodies as well as motion. l, r: slope before and after each key */
const curve = keys => { const n = keys.length, s = keys.map((k, i) => i < n - 1 ? (keys[i + 1][1] - k[1]) / (keys[i + 1][0] - k[0]) : 0), m = keys.map((k, i) => { const a = s[i - 1], b = s[i]; return i && i < n - 1 && a * b > 0 ? 2 * a * b / (a + b) : 0; }); return { keys, l: m, r: [...m] }; };
const read = (q, t) => { const k = q.keys, n = k.length; if (t <= k[0][0]) return k[0][1]; if (t >= k[n - 1][0]) return k[n - 1][1]; let i = 0; while (t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, v = 1 - u; return v * v * (1 + 2 * u) * a[1] + u * u * (3 - 2 * u) * b[1] + h * u * v * (v * q.r[i] - u * q.l[i + 1]); };
const steps = (a, b, n) => Array.from({ length: n }, (_, i) => lerp(a, b, i / (n - 1)));
// the second group is for riding: every vector, turn and matrix comes from a ring that is used over and over, so a picture leaves no garbage. Results live until about a thousand more were made: keep nothing here for the next picture
const VS = Array.from({ length: 2048 }, () => V()), QS = Array.from({ length: 256 }, Q), MS = Array.from({ length: 128 }, M); let iv = 0, iq = 0, im = 0;
const v3 = (x, y, z) => { const v = VS[iv = iv + 1 & 2047]; v.x = x; v.y = y; v.z = z; return v; }, dup = a => v3(a.x, a.y, a.z), q4 = () => QS[iq = iq + 1 & 255], m4 = () => MS[im = im + 1 & 127];
const add = (a, b, k) => v3(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), add2 = (a, b, k, c, l) => v3(a.x + b.x * k + c.x * l, a.y + b.y * k + c.y * l, a.z + b.z * k + c.z * l), add3 = (a, b, k, c, l, d, m) => v3(a.x + b.x * k + c.x * l + d.x * m, a.y + b.y * k + c.y * l + d.y * m, a.z + b.z * k + c.z * l + d.z * m);
const dif = (a, b) => v3(b.x - a.x, b.y - a.y, b.z - a.z), cro = (a, b) => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, mid = (a, b, f) => v3(lerp(a.x, b.x, f), lerp(a.y, b.y, f), lerp(a.z, b.z, f)), unit = v => { const l = sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1; v.x /= l; v.y /= l; v.z /= l; return v; };
const leaned = (a, b, k) => { const c = clamp(dot(a, b), -1, 1), w = Math.acos(c), s = Math.sin(w); return s < 1e-4 ? dup(k < .5 ? a : b) : add2(v3(0, 0, 0), a, Math.sin((1 - k) * w) / s, b, Math.sin(k * w) / s); },   // part of the way from one direction to another
  turned = (v, q) => dup(v).applyQuaternion(q), moved = (v, m) => dup(v).applyMatrix4(m), qmul = (a, b) => q4().multiplyQuaternions(a, b), qmix = (a, b, f) => q4().slerpQuaternions(a, b, f), qof = m => q4().setFromRotationMatrix(m);
const mm4 = (a, b) => m4().multiplyMatrices(a, b), mt = (x, y, z) => m4().makeTranslation(x, y, z), mx = a => m4().makeRotationX(a), my = a => m4().makeRotationY(a), mz = a => m4().makeRotationZ(a);
/** a turn from yaw, tilt, roll in degrees (first roll, then tilt, then yaw) */
const face = (yaw, tilt, roll) => { const x = tilt * RAD / 2, y = yaw * RAD / 2, z = roll * RAD / 2, a = cos(x), b = cos(y), c = cos(z), d = sin(x), e = sin(y), f = sin(z), q = q4(); q.set(d * b * c + a * e * f, a * e * c - d * b * f, a * b * f - d * e * c, a * b * c + d * e * f); return q; };
const X1 = V(1), Y1 = V(0, 1), Z1 = V(0, 0, 1), ONE = V(1, 1, 1);

// ---------- Kit: everything a rider or a ride is made of, merged into ONE mesh (one draw call)
/** a surface. two + paint(x,y,z,u,v): second color wherever paint > 0, given as a distance in meters so the shader can draw a crisp edge */
const look = (c, o = {}) => ({ c: new THREE.Color(c), d: new THREE.Color(o.two ?? c), rough: .9, metal: 0, rib: 0, fuzz: 0, ...o });
class Kit {
  a = { color: [], color2: [], aux: [], mat: [] }; V = []; I = []; n = 0; rings = 0; given = 0; tubes = {}; parts = {}; count = 0;
  part(name) { return this.parts[name] ??= this.count++; }
  /** a tube of nu rings x nv points. shape [nu, fn(ring, angle) -> xyz]: a stiff piece of part `name`. shape [nu]: a live tube, its rings are new in every picture. bend {part, share(x,y,z)}: goes with a second part by that share */
  tube(name, [nu, fn, grad], nv, lk, loop, bend) {
    const s = this.n, w = nv + 1, a = this.a, P = [], C = this.V, at = (i, j) => s + i * w + j, one = fn ? this.part(name) : 0, two = bend ? this.part(bend.part) : 0;                 // one spare column, because the seam needs its own u
    for (let i = 0; i < nu; i++) for (let j = 0; j <= nv; j++) { const p = fn ? fn(i, j % nv / nv * TAU) : [0, 0, 0], l = lk.call ? lk(i) : lk, u = j / nv, v = i / (nu - 1); P.push(p); a.color.push(...l.c); a.color2.push(...l.d); a.aux.push(...(l.rib < -.5 && l.rib > -2.5 ? p : [u * (l.wide ?? 1), v * (l.long ?? 1), l.paint?.(...p, u, v) ?? -1])); a.mat.push(l.rough, l.metal, l.rib, l.fuzz); }
    for (let i = 0; i < nu; i++) for (let j = 0; j <= nv; j++) {
      const k = j % nv, near = [at(loop ? (i + nu - 1) % nu : max(0, i - 1), k), at(loop ? (i + 1) % nu : min(nu - 1, i + 1), k), at(i, (k + nv - 1) % nv), at(i, (k + 1) % nv)];
      if (!fn) { const b = k / nv * TAU; C.push(cos(b), sin(b), this.rings + i, 1, 0, 0, 1, 0, ...near); continue; }
      const p = P[i * w + j]; let n; if (grad) n = V(...grad(p)); else { const [e, f, g, h] = near.map(q => P[q - s]); n = V(h[0] - g[0], h[1] - g[1], h[2] - g[2]).cross(V(f[0] - e[0], f[1] - e[1], f[2] - e[2])); } n.normalize(); C.push(...p, 0, n.x, n.y, n.z, one, two, bend ? clamp(bend.share(...p)) : 0, 0, 0);
    }
    const first = this.I.length; for (let i = 0; i < nu - !loop; i++) for (let j = 0; j < nv; j++) { const a = at(i, j), b = at((i + 1) % nu, j); this.I.push(a, a + 1, b, a + 1, b + 1, b); }
    if (fn) {   // whichever way round a piece was written down: if its volume comes out negative it is inside out, and is turned
      let v = 0; const I = this.I, [ox, oy, oz] = P[0]; for (let t = first; t < I.length; t += 3) { const [p, q, r] = [P[I[t] - s], P[I[t + 1] - s], P[I[t + 2] - s]], ax = p[0] - ox, ay = p[1] - oy, az = p[2] - oz, bx = q[0] - ox, by = q[1] - oy, bz = q[2] - oz, cx = r[0] - ox, cy = r[1] - oy, cz = r[2] - oz; v += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx); }
      if (v < 0) { for (let t = first; t < I.length; t += 3) { const k = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = k; } if (!grad) for (let c = s; c < s + nu * w; c++) for (let k = 4; k < 7; k++) C[c * 12 + k] *= -1; } }
    this.n += nu * w; if (!fn) { this.tubes[name] = { r: this.rings, s, nu, nv }; this.rings += nu; }
  }
  /** rings i0 to i1 of a live tube melt into a shape (see skin.js: 1 chest, 2 hips, 3 4 upper arms, 5 6 thighs) within the reach k */
  melt(name, i0, i1, k, a, b = 0) { const g = this.tubes[name], w = g.nv + 1; for (let c = g.s + i0 * w; c < g.s + (i1 + 1) * w; c++) { this.V[c * 12 + 4] = a; this.V[c * 12 + 5] = b; this.V[c * 12 + 6] = k; } }
  /** rings of a live tube lie on the solid of the lower body, as far as on(i) says (0 to 1), and by under(i) meters below its surface */
  onSolid(name, on, under) { const g = this.tubes[name], w = g.nv + 1; for (let i = 0; i < g.nu; i++) for (let c = g.s + i * w; c < g.s + (i + 1) * w; c++) { this.V[c * 12 + 7] = on(i); if (on(i) > 0) this.V[c * 12 + 6] = under(i); } }
  /** the first rows of a live tube are not computed from their rings but given corner by corner */
  hang(name, rows) { const g = this.tubes[name], w = g.nv + 1; for (let i = 0; i < rows * w; i++) { this.V[(g.s + i) * 12] = this.given + i; this.V[(g.s + i) * 12 + 3] = 2; } this.given += rows * w; }
  build(material, profile) {
    const g = new THREE.BufferGeometry(), S = this.skin = new Skin(new Float32Array(this.V), this.rings, this.count, this.given, profile); for (const k in S.attributes) g.setAttribute(k, S.attributes[k]); for (const k in this.a) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(this.a[k]), this.a[k].length / this.n));
    g.setIndex(this.I); g.boundingSphere = new THREE.Sphere(V(), 9); this.a = this.V = this.I = null; const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
  }
  /** move a stiff part */
  place(name, m) { const F = this.skin.F, e = m.elements; let o = this.skin.oM + this.parts[name] * 12; for (let r = 0; r < 3; r++) { F[o++] = e[r]; F[o++] = e[r + 4]; F[o++] = e[r + 8]; F[o++] = e[r + 12]; } }
}
/** rigid shapes: a turned profile [[along, radius]...] on an axis; a rounded rod; a loft of flat-bottomed sections along z, closed at both ends, rows [z, half width, bottom, top, squareness] */
const turn = (a, dir, prof) => { const T = dir.clone().normalize(), U = cross(abs(T.y) > .9 ? V(1) : UP, T).normalize(), W = cross(T, U); return [prof.length, (i, th) => [...sum(a, T, prof[i][0], U, cos(th) * prof[i][1], W, sin(th) * prof[i][1])]]; };
const rod = (a, b, r, q = r) => { const d = to(a, b), L = d.length(), e = min(r * .5, L * .2); return turn(a, d, [[0, 1e-4], [0, r * .75], [e, r], [L - e, q], [L, q * .75], [L, 1e-4]]); };
/** a bent pipe through points [x, y, z, radius], n rings long, closed at both ends or (loop) in itself */
const pipe = (pts, n, loop = false) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2])), loop, 'centripetal'), m = loop ? n : n - 2, P = steps(0, 1, loop ? n + 1 : m).map(u => c.getPoint(u)), k = P.length, F = P.map((_, i) => P[min(k - 1, i + 1)].clone().sub(P[max(0, i - 1)]).normalize()), at = i => { const u = i / (loop ? n : m - 1) * (pts.length - !loop), a = floor(u); return lerp(pts[a % pts.length][3], pts[loop ? (a + 1) % pts.length : min(pts.length - 1, a + 1)][3], u - a); }; let U = cross(abs(F[0].y) > .9 ? V(1) : UP, F[0]).normalize(); const N = F.map(t => U = sum(U, t, -U.dot(t)).normalize());
  return [n, (i, th) => { const end = !loop && (!i || i === n - 1), q = loop ? i : clamp(i - 1, 0, m - 1), r = end ? 1e-4 : at(q); return [...sum(P[q], N[q], cos(th) * r, cross(F[q], N[q]), sin(th) * r)]; }]; };
const loft = rows => [rows.length + 2, (i, th) => { let [z, w, lo, hi, q = 1] = rows[clamp(i - 1, 0, rows.length - 1)]; if (!i || i > rows.length) { w = 1e-4; lo = (lo + hi) / 2 - w; hi = lo + 2 * w; } const c = cos(th), s = sin(th); return [sign(c) * abs(c) ** q * w, (lo + hi) / 2 + sign(s) * abs(s) ** q * (hi - lo) / 2, z]; }];

// ---------- sculpting: signed-distance shapes, and a ball that is shrink-wrapped onto them ray by ray. Makes the head, the hair and the wetsuit hood
const ell = (x, y, z, a, b, c) => { const k = len(x / a, y / b, z / c), q = len(x / a / a, y / b / b, z / c / c); return q ? k * (k - 1) / q : -min(a, b, c); };
const cap = (x, y, z, a, b, ra, rb) => { const e = b[0] - a[0], f = b[1] - a[1], g = b[2] - a[2], t = clamp(((x - a[0]) * e + (y - a[1]) * f + (z - a[2]) * g) / (e * e + f * f + g * g)); return len(x - a[0] - e * t, y - a[1] - f * t, z - a[2] - g * t) - lerp(ra, rb, t); };
const fuse = (a, b, k) => min(a, b) - (max(k - abs(a - b), 0) / k) ** 2 * k / 4, carve = (a, b, k) => -fuse(-a, b, k);
/** the mesh is finest at its pole: on the nose, or on the crown */
const wrap = (f, nu, crown, bias = 1) => [nu, (i, th) => { const a = 1e-3 + (PI - 2e-3) * (i / (nu - 1)) ** bias, u = sin(a) * cos(th), v = sin(a) * sin(th), w = cos(a), d = crown ? [u, w, v] : [-u, v, w]; let r = .26; for (let k = 0; k < 70; k++) { const e = .6 * f(d[0] * r, d[1] * r, d[2] * r); r = max(.02, r - e); if (abs(e) < 2e-6 || r === .02) break; } return d.map(c => c * r); },
  p => p.map((_, k) => { const a = [...p], b = [...p]; a[k] += .0015; b[k] -= .0015; return f(...a) - f(...b); })];

// ---------- material: one shader for cloth, skin, rubber, metal and paint, driven by vertex attributes
/** tiling value noise baked once: far cheaper per pixel than noise functions. r,g,b have detail, a is smooth */
const NZ = (() => { const n = 256, d = new Uint16Array(n * n * 4), r = (x, y, s, k) => { const h = sin((x % s) * 127.1 + (y % s) * 311.7 + k * 74.7 + s) * 43758.5453; return h - floor(h); };
  d.forEach((_, i) => { const c = i & 3, o = c < 3 ? 5 : 1; let v = 0, a = .5; for (let k = 0, s = c ? 8 : 4; k < o; k++, s *= 2, a *= .5) { const x = (i >> 2) % n / n * s, y = floor((i >> 2) / n) / n * s, X = floor(x), Y = floor(y), u = ease(x - X), w = ease(y - Y); v += a * lerp(lerp(r(X, Y, s, c), r(X + 1, Y, s, c), u), lerp(r(X, Y + 1, s, c), r(X + 1, Y + 1, s, c), u), w); } d[i] = THREE.DataUtils.toHalfFloat(v / (1 - .5 ** o)); });
  return Object.assign(new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true }); })(), noise = p => texture(NZ, p);
const max2 = (a, b) => a.max(b), edge = d => sat(d.div(d.fwidth().max(1e-5)).add(.5), 0, 1), blob = (a, b) => a.mul(a).add(b.mul(b)).negate().exp();   // edge: the zero line of a distance, sharp at any size
/** push the surface normal by a height in meters, using screen derivatives (works on any mesh) */
const bumped = (h, n = normalView) => { const px = positionView.dFdx(), py = positionView.dFdy(), a = py.cross(n), b = n.cross(px), d = px.dot(a); return d.abs().mul(n).sub(d.sign().mul(h.dFdx().mul(a).add(h.dFdy().mul(b)))).normalize(); };
/** a face, drawn in head space, so it stays crisp and costs no polygons. p: place on the head (x to its left, y up, z ahead), her: 1 for the girl, 0 for the guy. live: where the eyes look (x, y from -1 to 1), how far they are shut, how much it smiles */
const live = TSL.uniform(new THREE.Vector4(0, 0, 0, .4)).onObjectUpdate(({ object }) => object.userData.face);
const facePaint = (skin, p, her) => {
  const s = p.x.sign(), x = p.x.abs(), y = p.y, front = ss(.012, .040, p.z), by = (a, b) => mix(float(a), float(b), her), tint = (c, k, m) => c.mul(mix(vec3(1), vec3(...k), m)), put = (c, rgb, d, k = 1) => mix(c, rgb, edge(d).mul(front).mul(k)), smooth = (a, b, v) => ss(a, b, v), flat = v => v.oneMinus().max(0);
  let c = skin;
  // skin: warm cheeks and nose, a little shade in the hollows of the eyes, stubble for him, freckles for her
  c = tint(c, [1.16, .80, .72], blob(x.sub(.046).div(.022), y.add(.022).div(.017)).mul(by(.30, .42)).add(blob(x.div(.013), y.add(.022).div(.011)).mul(.30)).mul(front));
  c = tint(c, [.80, .70, .68], blob(x.sub(.029).div(.021), y.sub(.007).div(.0125)).mul(.42).mul(front));
  const around = TSL.atan(p.x, p.z.add(.018)).mul(.088), grain = noise(vec2(around, y).mul(17)), below = y.sub(x.sub(.024).mul(.62)).add(.047), beard = smooth(.007, -.006, below).max(smooth(.003, -.003, y.add(.0455)).mul(smooth(.031, .024, x))).mul(smooth(-.036, -.012, p.z));
  c = mix(c, vec3(.082, .052, .040), beard.mul(grain.g.sub(.5).mul(.55).add(grain.b.sub(.5).mul(.35)).add(.54)).clamp(0, .8).mul(her.oneMinus()));
  c = tint(c, [.62, .44, .34], smooth(.60, .72, noise(vec2(around, y).mul(43)).b).mul(blob(x.sub(.016).div(.032), y.add(.013).div(.011))).mul(her).mul(.42).mul(front));
  // nose: the shade under its tip, two nostrils
  c = tint(c, [.66, .52, .48], blob(x.div(.0135), y.add(by(.0405, .0380)).div(.0034)).mul(.56).mul(front)); c = mix(c, vec3(.15, .055, .04), blob(x.sub(by(.0070, .0060)).div(.0034), y.add(by(.0390, .0368)).div(.0017)).mul(.74).mul(front));
  // the eye: an almond between two lids. The upper one comes down to shut it
  const X = x.sub(.0328).div(by(.0156, .0169)), X2 = X.mul(X), in1 = flat(X2), Y = y.sub(.0052).sub(X.mul(by(.0005, .0012))), open = in1.pow(.60).mul(by(.0073, .0097)), low = in1.mul(by(-.0045, -.0054)), up = mix(open, low.add(.0004), live.z), eye = up.sub(Y).min(Y.sub(low));
  const I = vec2(p.x.sub(s.mul(.0322)).sub(live.x.mul(.0046)), Y.sub(.0011).sub(live.y.mul(.0024))), r = I.length(), R = by(.0069, .0081);
  let e = vec3(.80, .76, .70).mul(mix(.50, 1, smooth(-.0004, .0042, up.sub(Y)))).mul(mix(1, .74, smooth(.45, 1, X.abs())));
  const iris = mix(vec3(.125, .058, .024), vec3(.085, .140, .100), her).mul(mix(2.0, .62, smooth(R.negate(), R, I.y))).mul(mix(1, .30, smooth(R.mul(.70), R, r))); e = mix(e, iris, edge(R.sub(r))); e = mix(e, vec3(.008, .006, .006), edge(R.mul(.44).sub(r)));
  e = mix(e, vec3(1.25, 1.15, 1.0), edge(float(.00150).sub(vec2(I.x.sub(.0025), I.y.sub(.0027)).length())).mul(.95));
  const near = smooth(1.06, .97, X.abs()), outer = X.mul(.5).add(.5).clamp(0, 1); c = mix(c, e, edge(eye).mul(front).mul(smooth(1, .98, X.abs()))); c = put(c, vec3(.045, .024, .018), by(.0010, .0014).add(outer.mul(by(.0005, .0011))).sub(Y.sub(up).sub(.0004).abs()), near);
  c = tint(c, [.60, .42, .36], smooth(.0014, .0002, Y.sub(open).sub(by(.0036, .0040)).add(X2.mul(.0014)).abs()).mul(near).mul(.55).mul(front)); c = tint(c, [.62, .42, .37], smooth(.0012, .0001, Y.sub(low).add(.0004).abs()).mul(near).mul(.60).mul(front));
  // brows: his straight and strong, hers finer and arched
  const t = x.sub(by(.0125, .0150)).div(by(.0405, .0370)), arch = flat(t.sub(.60).div(.60).pow2()), thick = by(.0043, .0026).mul(t.mul(t).mul(.62).oneMinus()).mul(smooth(-.02, .16, t)), brow = thick.sub(y.sub(by(.0208, .0249)).sub(arch.mul(by(.0030, .0040))).abs()).min(t.min(t.oneMinus()).mul(.03)); c = put(c, mix(vec3(.036, .021, .015), vec3(.150, .085, .042), her), brow.add(grain.r.sub(.5).mul(.0022)), .90);
  // the mouth: two lips, a line that bends up at its ends
  const mx = x.div(by(.0232, .0218)), m2 = mx.mul(mx), lip = smooth(1.02, .94, mx).mul(front).mul(by(.62, .85)), m1 = flat(m2), ym = y.add(.0634).sub(m2.mul(live.w).mul(.0046)), upper = m1.mul(by(.0036, .0052)).sub(blob(x.div(.0042), float(0)).mul(.0011)), lower = m1.pow(.8).mul(by(-.0052, -.0070)), lips = skin.mul(mix(vec3(.80, .56, .52), vec3(.86, .46, .43), her));
  c = tint(c, [.70, .55, .50], blob(x.div(.013), y.add(.0772).div(.0028)).mul(.42).mul(front)); c = mix(c, lips.mul(.80), edge(ym.min(upper.sub(ym))).mul(lip)); c = mix(c, lips.mul(mix(1.12, .95, smooth(-.006, 0, ym))), edge(ym.negate().min(ym.sub(lower))).mul(lip));
  return put(c, vec3(.105, .032, .028), float(.0011).mul(m2.mul(.45).oneMinus()).sub(ym.abs()).min(mx.oneMinus().mul(.02)), .92);
};
/** one small warm lamp for the rider alone: the inside of the bus. x, y, z in the world and how far it reaches; its color, black = off */
export const lampU = TSL.uniform(new THREE.Vector4(0, -1e4, 0, 1)), lampC = TSL.uniform(new THREE.Color(0, 0, 0));
/** 0 the rider as always, 1 a black shape against the sun: the long flight over the beach */
export const inkU = TSL.uniform(0);
/** rim: color of the light that wraps the edges (a node, so it may depend on where the sun is). shadow: fn(shadow) -> node, to add a shadow map of your own */
export function kitMaterial({ rim = vec3(1, .72, .62), shadow } = {}) {
  const m = new THREE.MeshStandardNodeMaterial(), aux = attribute('aux', 'vec3'), k = attribute('mat', 'vec4'), hair = k.z.lessThan(-2.5), face = k.z.lessThan(-.5).and(hair.not());
  // mat.z picks the detail: > 1 knitted ribs per turn, .1 to .5 soft cloth folds, -1 his face, -2 hers, -3 hair (color runs into color2 by aux.z, 0 to 1). mat.y below zero: a coral band that wide runs along the edge of the second color
  const ph = aux.x.mul(k.z).mul(TAU), rib = ph.sin().mul(select(k.z.greaterThan(1), ss(2.2, .7, ph.fwidth()), 0)), w = aux.xy.mul(vec2(1, 1.1)).add(vec2(aux.y.mul(.5), 0));
  const fold = noise(w).a.sub(noise(w.add(vec2(.021, .017))).a).abs().mul(select(k.z.greaterThan(.1).and(k.z.lessThan(1)), k.z.mul(.05), 0));
  // cloth that hangs and gathers: a few broad valleys at a slant, and short level ones where it piles up: at both ends of a sleeve or a leg, in the elbow, the knee, the waist. Their hollows lie in their own shade. (Not in the light version: on a phone nobody sees them)
  let drape = float(0), hollow = float(0); if (!LIGHT) { const soft = select(k.z.greaterThan(.1).and(k.z.lessThan(1)), 1, 0), U = aux.x, W = aux.y, dip = (x, s) => { const q = x.sin(); return float(s).div(q.mul(q).add(s)).sub(s / (1 + s)); }, wob = noise(vec2(U.mul(.8), W.mul(.7))).a.sub(.5).mul(2.4).add(noise(vec2(U.mul(1.9).add(.3), W.mul(1.6))).r.sub(.5).mul(.9)), ends = ss(.26, .05, W).max(ss(.76, .97, W)).max(ss(.13, .02, W.sub(.5).abs()).mul(.8));
    const hang = dip(U.mul(TAU * 1.5).add(W.mul(6)).add(wob), .42).mul(noise(vec2(U.mul(.7).add(.6), W.mul(.6))).a.mul(1.9).sub(.45).clamp(0, 1)).toVar(), pile = dip(W.mul(24).add(U.mul(TAU).sin().mul(1.3)).add(wob), .40).mul(ends).mul(noise(vec2(U.mul(1.6), W.add(.2))).r.mul(2).sub(.45).clamp(0, 1)).toVar(); drape = hang.mul(-.0148).add(pile.mul(-.0104)).mul(soft); hollow = hang.mul(.26).add(pile.mul(.24)).mul(soft); }
  const one = attribute('color', 'vec3'), two = attribute('color2', 'vec3'), comb = noise(vec2(aux.x, aux.y.mul(.16))), strand = comb.g.sub(.5).add(comb.b.sub(.5).mul(.7)).mul(.72), cloth = mix(one, two, select(face, 0, edge(aux.z)));
  const c = select(hair, mix(one, two, aux.z.add(strand.mul(1.1)).clamp(0, 1)).mul(strand.mul(1.5).add(1).max(.25)), mix(cloth, vec3(.76, .135, .062), edge(aux.z.add(k.y.negate().max(0)).min(aux.z.negate())).mul(select(k.y.lessThan(-1e-4), 1, 0)))).mul(rib.mul(.1).add(1)).mul(attribute('crease', 'float').mul(.55).oneMinus()).mul(hollow.oneMinus());
  m.colorNode = select(face, facePaint(c, aux, select(k.z.lessThan(-1.5), 1, 0)), c).mul(inkU.mul(-.93).add(1)); m.roughnessNode = k.x; m.metalnessNode = k.y.max(0); m.normalNode = bumped(rib.mul(.0011).add(fold).add(drape).add(select(hair, strand.mul(.0016), 0)));
  if (shadow) m.receivedShadowNode = shadow;
  // the soft bloom of cloth fibers at grazing angles: it wraps the figure in the light of the low sun. Never thinner than a pixel, or it would break up into dots
  const turned = normalView.dot(positionViewDirection).abs(), away = turned.max(turned.fwidth().mul(.6)).min(1).oneMinus(); m.emissiveNode = mix(m.colorNode, vec3(.62, .50, .42), .30).mul(rim).mul(away.pow(2.4)).mul(k.w.mul(1.25)).mul(inkU.mul(-.45).add(1));
  { const to = lampU.xyz.sub(TSL.positionWorld), far = to.length().max(.05), fall = far.div(lampU.w).oneMinus().max(0); m.emissiveNode = m.emissiveNode.add(m.colorNode.mul(lampC).mul(fall.mul(fall)).mul(TSL.normalWorld.dot(to.div(far)).mul(.55).add(.45).max(0))); }
  // cloth does not turn into a mirror at its edge: without this the sun ahead draws a dotted line around the whole figure
  m.setupSpecular = () => { specularColor.assign(vec3(.04)); specularColorBlended.assign(mix(vec3(.04), diffuseColor.rgb, metalness)); specularF90.assign(max2(metalness, ss(0, .5, turned).mul(k.x.oneMinus().mul(2).min(1)))); };
  return m;
}

// ---------- the rider
/** two people. big: size of the head, neck: its radius in clothes and in rubber */
const PEOPLE = {
  guy: { big: 1.075, neck: [.0545, .060], colors: { top: 0xe9dcc4, rib: 0xdccdb2, legs: 0x687686, skin: 0xc98f6d, hair: 0x3a2517, tips: 0x7d5430, beanie: 0xd8573a, shoe: 0xefe5d3, sole: 0xc78e5f, lace: 0xfaf3e6 }, wet: { top: 0x2c4254, pad: 0x203140, trim: 0x52687a, yoke: 0xe6d6b8, hair: 0x2c1b11, tips: 0x8a5c33 } },
  girl: { big: 1.045, neck: [.0450, .050], colors: { top: 0x2f7f79, yoke: 0xecdfc6, rib: 0x27696a, legs: 0x9c6a45, skin: 0xd39d79, hair: 0x7a4e2b, tips: 0xdba45c, beanie: 0xf0e4cc, band: 0xd8573a, shoe: 0xf3ead9, sole: 0xc9794f, lace: 0xd8573a }, wet: { top: 0x24464e, trim: 0xb5583f } },
};
const BONE = { thigh: .43, shin: .425, upper: .27, fore: .25, spine: .50, chest: .365, hip: .088 };   // how far out the shoulders sit is a matter of the person: broad, below
/** body shapes in mm. Torso and seat: the closing or turned-in rings one by one, then keys: height on the spine, half width, front, back, how square (thousandths), how deep the seam in the middle of the back.
 *  Limbs: t, half width, front, back (or one radius for all), with t 0 at the hip or shoulder, 500 at the joint, 1000 at the end. Measured on fit people of 1.80 and 1.72 m, plus the cloth they wear */
const body = (first, keys, from, n, to = .512) => { const k = mm(keys), T = [1, 2, 3, 4, 5].map(i => { const c = curve(k.map(r => [r[0], r[i] ?? 0])); return steps(from, to, 65).map(s => read(c, s)); }), at = (i, s) => { const f = clamp((s - from) / (to - from)) * 64, j = min(63, floor(f)); return lerp(T[i][j], T[i][j + 1], f - j); }; return { from, to, rings: [...mm(first).map(r => [0, 1, 2, 3, 4, 5].map(i => r[i] ?? 0)), ...steps(from, to, n).map(s => [s, ...[0, 1, 2, 3, 4].map(i => at(i, s))])], profile: Float32Array.from({ length: 65 * 4 }, (_, i) => T[i & 3][i >> 2]) }; };
/** the solid of the lower body (skin.js). hips: the profile without the seat. half: one half of the seat, across, up, ahead of the hip, radius. melt: between the halves, with the hips, with the thighs. close: from where on the hips close, and how deep below */
const lower = (hips, half, melt, close) => ({ hips: body('0', hips, -.05, 2, .13), numbers: [...half, ...melt, ...close].map(x => x / 1000) });
const limb = text => { const k = mm(text); return [1, 2, 3].map(i => curve(k.map(r => [r[0], r[i] ?? r[1]]))); };
/** his: a hoodie over a trained back, straight jeans */
const STREET = {
  torso: body('18 158 103 107|4 172 111 119|8 178 115 123|28 179 116 124|48 175 114 121', '56 179 119 123 60|90 176 126 118 60|150 168 126 112 70|230 178 128 120 80|300 186 129 125 80|350 181 124 120 70|400 172 110 112 50|430 154 99 103 40|455 124 89 95 20|485 86 76 82|512 66 66 68', .056, 34), weld: .055, broad: .178,
  seat: body('-116 .1 .1 .1|-114 40 30 40|-106 84 58 78', '-92 122 80 102 40 9|-70 152 93 116 60 8|-40 167 99 121 70 6|-5 168 101 118 70 4|30 162 102 110 60 2|62 156 102 104 50|96 156 103 104|112 148 98 98', -.092, 20, .112),
  leg: limb('-120 2 2 2|-115 35 34 36|-90 64 60 66|-50 86 82 92|0 92 88 100|60 93 92 100|130 91 93 94|250 85 88 86|400 75 78 76|500 71 74 71|600 69 68 75|700 68 66 76|820 65 65 71|920 65 65 69|1000 65 67 71'), solid: lower('-50 148 94 90 60|0 154 98 95 60|30 157 101 100 60|62 156 102 103 50|112 148 98 98 40|130 146 97 97 40', [69, -43, -38, 76], [74, 56, 64], [-20, 86]), up: .012, arm: limb('-340 30|-250 56|-120 73|0 79|120 76|300 66|500 58|700 56|860 58|910 51|1000 40'),
};
/** hers: a short windbreaker, straight corduroys */
const JACKET = {
  torso: body('44 140 93 97|30 153 102 107|34 158 106 111|54 159 107 112|70 155 105 109', '78 157 109 111 50|115 151 111 105 50|160 143 109 99 60|220 149 117 101 60|280 159 127 105 60|330 159 123 105 50|375 149 105 99 40|410 129 91 93 30|440 103 82 88|475 78 70 76|512 62 62 66', .078, 34), weld: .050, broad: .158,
  seat: body('-114 .1 .1 .1|-112 40 30 40|-104 82 56 76', '-90 120 78 100 40 9|-68 151 90 115 60 8|-38 168 95 121 70 6|-5 169 96 117 70 4|30 158 96 107 60 2|62 146 95 98 50|96 136 92 94|114 128 86 88', -.090, 20, .114),
  leg: limb('-120 2 2 2|-115 33 32 34|-90 62 58 64|-50 84 79 90|0 89 85 98|60 90 88 98|130 88 89 92|250 80 82 82|400 68 70 70|500 64 66 64|600 62 61 68|700 62 60 69|820 63 62 68|920 66 66 71|1000 69 71 76'), solid: lower('-50 150 90 88 60|0 154 93 93 60|30 151 95 97 60|62 144 95 98 50|96 136 92 94 40|130 128 86 88 40', [70, -46, -39, 78], [74, 56, 64], [-20, 86]), up: .006, arm: limb('-340 28|-250 50|-120 63|0 68|120 66|300 57|500 51|700 49|860 51|910 44|1000 35'),
  cuff: mm('-24 41|-15 37|-3 36|13 35|18 33|6 29'), hand: .93,
};
/** hers in rubber: a swimmer's shoulders, a waist, strong legs */
const SUIT_HERS = {
  torso: body('-114 .1 .1 .1|-112 38 28 38|-104 80 54 74', '-90 117 74 96 40 7|-68 148 84 111 50 7|-38 164 88 117 60 6|-5 163 88 112 60 4|40 146 84 97 60 3|100 127 82 86 60 3|140 124 88 84 60 3|200 134 104 90 60 3|262 146 116 98 60 3|310 148 110 100 50 3|360 142 94 96 40 2|400 126 80 88 30|430 104 70 78|458 80 60 68|488 58 52 56|512 46 45 48', -.090, 34), weld: .046, broad: .156,
  leg: limb('-120 2 2 2|-115 27 26 28|-90 54 50 58|-50 76 71 84|0 85 80 96|60 86 84 96|130 84 85 88|250 76 79 76|400 62 65 62|480 57 60 55|520 56 58 54|600 54 52 61|680 53 49 65|760 49 45 60|860 40 39 45|940 36 37 39|1000 37 39 41'), solid: lower('-50 146 86 86 60|0 150 87 92 60|40 145 84 95 60|100 127 82 86 60|130 124 86 84 60', [69, -45, -37, 74], [56, 54, 62], [-20, 84]), up: .008, arm: limb('-340 23|-250 41|-120 52|0 57|100 55|220 47|350 41|500 36|600 37|700 36|850 29|1000 26'), hand: .93,
};
/** his in rubber: broad shoulders, a narrow waist, lean hips and strong legs */
const SUIT = {
  torso: body('-116 .1 .1 .1|-114 38 28 38|-106 80 54 74', '-92 116 74 96 40 7|-70 146 85 110 50 7|-40 160 90 114 60 6|-5 160 90 110 60 4|40 150 88 100 60 4|100 142 90 94 60 3|150 146 98 96 60 4|210 160 110 104 70 5|270 174 118 112 70 5|320 176 114 114 60 4|365 168 102 110 50 2|405 158 90 104 40|435 134 80 94 20|462 100 70 82|490 70 60 68|512 56 52 56', -.092, 34), weld: .044, broad: .176,
  leg: limb('-120 2 2 2|-115 28 27 29|-90 56 52 60|-50 78 73 86|0 86 82 96|60 87 86 96|130 85 88 88|250 79 84 78|400 66 70 66|480 61 65 59|520 60 63 58|600 58 56 66|680 57 53 70|760 53 49 65|860 43 42 49|940 39 40 42|1000 40 42 44'), solid: lower('-50 144 90 86 60|0 148 90 92 60|40 149 88 97 60|100 142 90 94 60|130 144 95 95 60', [67, -42, -36, 72], [58, 54, 62], [-20, 84]), up: .014, arm: limb('-340 25|-250 46|-120 62|0 68|100 67|220 58 58 60|350 50 50 53|500 43 44 42|600 45|700 44|850 34|1000 29'),
};
// where the rings of a limb sit, and what depends on the place alone: how much cloth gathers behind the knee or in the elbow, piles up on the shoe, turns in at the end, swings free
const T_LEG = steps(-.12, 1, 60), T_ARM = steps(-.34, .925, 56), along = (T, f) => Float64Array.from(T, f);
const LEG = { T: T_LEG, soft: .36, f: 40, s: .7, joint: along(T_LEG, t => bell(t, .5, .07)), bend: along(T_LEG, t => bell(t, .5, .13) * .017), pile: along(T_LEG, t => ease((t - .72) / .12) * (1 - ease((t - .96) / .04)) * .017), hem: along(T_LEG, t => ease((t - .94) / .06)), swing: along(T_LEG, t => ease((t - .55) / .45)) };
const ARM = { T: T_ARM, soft: .34, f: 27, s: 1, joint: along(T_ARM, t => bell(t, .5, .07)), bend: along(T_ARM, t => t > .05 ? bell(t, .5, .16) * .024 : 0), pile: along(T_ARM, t => t > .05 ? ease((t - .62) / .2) * .015 + bell(t, .2, .1) * .014 : 0), hem: along(T_ARM, () => 0), swing: along(T_ARM, t => bell(t, .66, .2)) };
const CUFF = mm('-24 46|-15 41|-3 40.5|13 39.5|18 37|6 32');
const COLLAR = [0, .43, .455, .46, 1];                                       // a wetsuit ends half way up the neck: where its rings sit between nape and jaw
const PALM = mm('0 24 20|18 27 21|18 34 20.5|18 41 19.5|17 43 18|11 42 15.5|6 37 11|2 12 3'), THUMB = mm('0 12|14 15.5|16 15|16 14|14 12.5|9 9|4 1');
/** fingers from the thumb side: mm across the palm, mm past the knuckles, length, radius; then the shape of one: share of the length, share of the radius */
const FINGERS = mm('30 -9 78 10.6|10 -4 88 11|-10 -6 82 10.6|-28 -15 64 9.4'), FINGER = mm('0 900|200 1030|220 980|190 980|170 920|130 830|60 580|15 80');
const side = [1, -1], Nn = [0, 0, 0], STILL = { hem: V(), hood: V(), cuff: [V(), V()], sleeve: [V(), V()], hair: V() };   // left, right; the last normal found by capsule(); cloth at rest
// how a shoulder turns: with the hand ahead and low (HAND: out, up, ahead) the elbow points down and back (ELBOW). The shortest turn from there to any other direction takes the elbow along; that fails only behind the shoulder blade, where no hand gets
const HAND = [.301, -.622, .723], ELBOW = [.369, -.623, -.690];
/** distance to a capsule from a to b, its normal goes to Nn */
const capsule = (p, a, b, ra, rb) => { const x = p.x - a.x, y = p.y - a.y, z = p.z - a.z, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = clamp((x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz)), X = x - dx * t, Y = y - dy * t, Z = z - dz * t, l = sqrt(X * X + Y * Y + Z * Z) || 1; Nn[0] = X / l; Nn[1] = Y / l; Nn[2] = Z / l; return l - lerp(ra, rb, t); };

export class Rider {
  /** wet: the wetsuit. colors: see PEOPLE. helmet: on the bike it takes the place of the beanie. who: 'guy' or 'girl' */
  constructor(wet = false, colors = {}, helmet = false, who = 'guy') {
    const her = who === 'girl', me = this.me = PEOPLE[who], c = { ...me.colors, ...(wet && me.wet), ...colors }, K = this.kit = new Kit(), S = this.S = wet ? her ? SUIT_HERS : SUIT : her ? JACKET : STREET; this.wet = wet; this.helmet = helmet; this.who = who; this.big = V(me.big, me.big, me.big); this.hs = S.hand ?? 1; this.cuff = wet ? SEAL : S.cuff ?? CUFF; this.seat = S.seat?.rings; this.broad = S.broad; this.up = S.up;
    const skin = look(c.skin, { rough: .55, fuzz: .16 }), neo = (a, b, paint) => look(a, { rough: .55, fuzz: .2, two: b, paint });   // rubber in one color from the neck to the ankles, with a panel in a second one
    const top = wet ? neo(c.top, c.trim, (x, y, z, u, v) => (.050 * ease((v - .36) / .20) - .003 - min(u, 1 - u, abs(u - .5))) * .6) : her ? look(c.top, { rough: .62, fuzz: .30, rib: .22, two: c.yoke, metal: -.021, paint: (x, y, z, u, v) => min(v - .66, .935 - v) * .60 }) : look(c.top, { fuzz: .5, rib: .25 }), leg = i => wet ? neo(c.top, her ? c.trim : c.pad, her ? (x, y, z, u, v) => (.048 * ease((v - .15) / .20) - .003 - (i ? abs(u - .5) : min(u, 1 - u))) * .5 : (x, y, z, u, v) => (1 - ((u - .25) / .17) ** 2 - ((v - .545) / .085) ** 2) * .035) : look(c.legs, { rough: .86, fuzz: .32, rib: her ? 34 : .3 }), hem = look(c.rib, { rib: 60, fuzz: .5 }), cuff = look(c.rib, { rib: 26, fuzz: .5 });
    const suit = wet && !her, band = f => look(c.top, { rough: .55, fuzz: .2, two: c.yoke, metal: -.022, paint: f });   // his suit: slate, the shoulders cream, a coral band between them
    const sleeve = suit ? band((x, y, z, u, v) => (.37 - v) * .72) : wet ? neo(c.top, c.trim, (x, y, z, u, v) => (.047 - min(u, 1 - u, abs(u - .5))) * .5) : !her ? top : look(c.top, { rough: .62, fuzz: .30, rib: .22, two: c.yoke, metal: -.021, paint: (x, y, z, u, v) => (.40 - v) * .72 });   // hers: sea-green, the shoulders cream, a coral band between them
    K.tube('torso', [S.torso.rings.length], 40, suit ? band((x, y, z, u, v) => (v - .70) * .62) : wet ? top : i => i < 5 ? hem : top); K.tube('neck', [5], 16, i => wet && i < 3 ? suit ? look(c.yoke, { rough: .55, fuzz: .2 }) : top : skin);
    for (const i of [0, 1]) {
      K.tube('leg' + i, [T_LEG.length + 2], 24, leg(i)); K.tube('arm' + i, [T_ARM.length + (wet ? 2 : 6)], 22, j => wet || j < T_ARM.length ? sleeve : cuff);
      K.tube('palm' + i, [PALM.length], 16, skin); FINGERS.forEach((_, f) => K.tube('finger' + i + f, [FINGER.length], 8, skin)); K.tube('thumb' + i, [THUMB.length], 9, skin); if (!wet && !her) K.tube('string' + i, [7], 6, look(c.lace)); this.shoe('shoe' + i, c);
    }
    if (!wet) { K.tube('seat', [this.seat.length], 40, look(c.legs, { rough: .86, fuzz: .32, rib: her ? 58 : .3 })); if (!her) K.tube('hood', [40], 16, top, true); }
    this.sculpt(c, skin, her); if (her) this.mane = new Mane(this, c); const end = S.torso.rings.length - 1; K.melt('torso', end - (wet ? 21 : 26), end - 5, S.weld, 3, 4); if (!wet) K.hang('torso', 16); { const at = (wet ? S.torso : S.seat).rings.map(q => q[0]); K.onSolid(wet ? 'torso' : 'seat', i => wet ? 1 - ease((at[i] - .03) / .08) : 1, i => .003 * ease((-.06 - at[i]) / .035)); }
    for (const i of [0, 1]) { K.melt('arm' + i, 4, 22, S.weld, 1); K.onSolid('leg' + i, k => k < T_LEG.length ? 1 - ease((T_LEG[k] - .11) / .16) : 0, k => .004 * (1 - ease((T_LEG[k] - .01) / .08))); }   // hips, seat and thighs: one skin, so nothing hangs between the legs
    this.mesh = K.build(Rider.mat ??= kitMaterial(), Float32Array.of(...S.torso.profile, ...S.solid.hips.profile)); this.face = this.mesh.userData.face = new THREE.Vector4(0, 0, 0, .4); this.eyes = { t: 0, next: 1.3, b: 9, x: 0, y: 0, dart: 0, dx: 0, dy: 0, n: her ? 40 : 0, u: V(0, 0, 1), smile: .4, squint: 0 }; this.smile = .4; this.squint = 0; this.skin = K.skin; const T = n => K.tubes[n]?.r * RING; this.r = { torso: T('torso'), neck: T('neck'), seat: T('seat'), hood: T('hood'), leg: [T('leg0'), T('leg1')], arm: [T('arm0'), T('arm1')], palm: [T('palm0'), T('palm1')], thumb: [T('thumb0'), T('thumb1')], string: [T('string0'), T('string1')], finger: [0, 1].map(i => [0, 1, 2, 3].map(f => T('finger' + i + f))) };
    this.legR = S.leg.map(c => along(T_LEG, t => read(c, t))); this.armR = S.arm.map(c => along(T_ARM, t => read(c, t))); this.legEnd = S.leg.map(c => read(c, 1)); const mean = (L, t) => (read(L[0], t) * 2 + read(L[1], t) + read(L[2], t)) / 4; this.fat = { leg0: mean(S.leg, .05), leg1: mean(S.leg, .45), arm0: mean(S.arm, 0), arm1: mean(S.arm, .45), lap0: read(S.leg[1], .05), lap1: read(S.leg[1], .45) }; this.belly = S.torso.rings.map(r => { const k = bell(r[0], .09, .13); return !wet && k > .02 ? k : 0; }); this.breath = S.torso.rings.map(r => bell(r[0], .30, .12));
    this.rows = Float64Array.from(S.torso.rings.flatMap((q, i) => [q[0], q[1], q[2], q[3], this.breath[i], this.belly[i], 0, 0])); this.bag = Float64Array.from({ length: 40 }, (_, i) => i / 40 * TAU).reduce((G, a, i) => { const b = ease((1 - cos(a)) / 2), k = ease((b - .45) / .55), x = -sin(a), z = cos(a); G.set([x, z, k, ...(her ? [x * (.070 + .010 * k), z * (.070 + .020 * k) - .006, -.052 + .062 * sin(min(1, b * 1.5) * PI / 2) - k * .012] : [x * (.078 + .036 * k), z * (.070 + .016 * k) - .004, -.064 + .070 * sin(min(1, b * 1.5) * PI / 2) - k * .026])], i * 8); return G; }, new Float64Array(320));
    { const F = this.skin.F, hips = S.solid.hips, seam = (r, L) => L?.forEach((q, i) => { F[r + i * RING + 22] = q[5]; F[r + i * RING + 23] = q[4]; }); seam(this.r.torso, S.torso.rings); seam(this.r.seat, this.seat); F[this.skin.oW + 64] = S.torso.from; F[this.skin.oW + 65] = 1 / (S.torso.to - S.torso.from); F[this.skin.oW + 66] = hips.from; F[this.skin.oW + 67] = 1 / (hips.to - hips.from); F.set(S.solid.numbers, this.skin.oW + 68); }   // these never change
    const J = this.J = {}; for (const k of ['hip', 'chest', 'neck', 'head', 'mouth']) J[k] = V(); for (const k of ['hj', 'knee', 'ankle', 'ball', 'sh', 'elbow', 'wrist']) J[k] = [V(), V()]; for (const k of ['qp', 'qc', 'qh']) J[k] = Q(); J.footQ = [Q(), Q()];
    this.foot = side.map(() => ({ right: V(), up: V(), fwd: V(), pole: V(), n: V(0, 1), x: V(1) })); this.arm = side.map(() => ({ f: V(), dir: V(), palm: V(), pole: V() })); this.sp = steps(0, 1, 11).map(() => ({ c: V(), q: Q() })); this.at = { c: V(), q: Q() };
    this.dt = 0; this.fresh = true; this.was = [0, 1, 2, 3].map(() => ({ u: V(0, -1, 0), f: V(0, -1, 0), pace: 0, late: 0 }));   // how arms and legs were in the last picture, seen from chest and pelvis
    this.late = V(); this.under = [-9, -9]; this.goal = side.map(() => ({ w: 0, p: V(), d: V(0, 0, 1), n: V(0, -1, 0) }));   // a place a hand goes to by itself (the road beside the board, a thing in the world): how much of the way (0 to 1), the wrist, where the fingers point and where the palm looks, in the space the root stands in. road: a hand on its way there never swings through the ground, and its fingers bend up when they meet it
    this.over = 0;   // how much higher than usual the knees must stay (in the air there is a board where the ground would be)
    this.push = new Float64Array(2); this.to = [V(), V()]; this.raise = 0; this.hang = 0; this.plane = { up: 0, k: 0, n: V(0, 1), z: V(0, 0, 1), d: 0 };   // or a tilted deck that the knees stay above, instead of the ground. k: 0 none, 1 all of it
    this.low = new Float64Array(3);   // height of the ground under each foot and under the hands, for poses that stand on it
    this.hem = S.torso.rings.slice(0, 16).map((r, i) => wet || r[0] > .125 ? -1 : i ? .008 : .004);   // how far each ring of the hem stays outside of hips and thighs
    this.raw = new Float64Array(17 * 41 * 4); this.lift = new Float64Array(40); this.most = new Float64Array(40); this.dir = new Float64Array(120); this.ringAt = K.a; this.around = Float64Array.from({ length: 41 * 2 }, (_, j) => j % 2 ? sin((j >> 1) % 40 / 40 * TAU) : cos((j >> 1) % 40 / 40 * TAU));
  }
  shoe(n, c) {
    const K = this.kit, up = look(c.shoe, { rough: .7, fuzz: .15 }), toe = { part: n.replace('shoe', 'toe'), share: (x, y, z) => ease((z + .035) / .05) }, add = (rows, nv, l) => K.tube(n, loft(mm(rows)), nv, l, false, toe);   // toes stay flat when the heel lifts
    if (this.wet) return add('-178 6 30 50|-172 30 12 90 800|-150 38 4 115 800|-110 40 3 125 850|-60 41 3 100 800|-20 45 3 74 750|20 50 3 58 720|60 49 4 47 720|90 38 6 38 750|106 16 10 28', 20, look(0x20262e, { rough: .7, fuzz: .15 }));
    add('-186 10 30 60|-181 32 20 92 800|-165 41 18 108 780|-130 45 18 118 800|-95 46 18 116 800|-60 47 18 102 780|-20 50 18 84 740|20 54 18 69 700|55 54 18 60 680|82 46 18 53 700|100 30 19 44 800|108 10 22 34', 22, up);
    add('-196 8 8 22|-191 34 2 30 600|-170 45 0 31 500|-110 49 0 31 450|-40 53 0 31 450|20 60 0 31 450|60 60 1 32 450|92 49 4 34 500|112 30 8 36 600|119 8 14 30', 22, look(c.sole, { rough: .6 }));
    add('-88 6 112 118|-82 24 104 128 700|-66 26 96 118 700|-50 24 90 106 700|-40 10 90 98', 12, up);
    for (let k = 0; k < 4; k++) K.tube(n, rod(V(-.026, .101 - k * .0118, -.055 + k * .021), V(.026, .101 - k * .0118, -.055 + k * .021), .0056), 8, look(c.lace, { rough: .6 }), false, toe);
  }
  /** head, hair and beanie are sculpted once in head space (face toward +z), then placed as rigid parts */
  sculpt(c, skin, her) {
    const K = this.kit, H = her ? { top: [.0755, .100, .100], low: [.0505, .0705, .0640], bone: [.0420, .0235], jaw: [[.0410, -.0450, .0000], [.0118, -.0905, .0625], .0120], chin: [.0930, .0148, .0128, .0170], brow: [.0290, .0072, .0048], nose: [-.0268, .1080, .0030, .0061], wing: [.0060, .0046], lip: [.0068, .0080] }
      : { top: [.0780, .101, .101], low: [.0565, .0790, .0660], bone: [.0440, .0225], jaw: [[.0510, -.0510, -.0020], [.0205, -.1010, .0600], .0145], chin: [.1035, .0225, .0145, .0190], brow: [.0262, .0100, .0078], nose: [-.0300, .1138, .0048, .0095], wing: [.0090, .0068], lip: [.0056, .0064] };
    const skull = (x, y, z) => { const a = abs(x); let d = fuse(ell(x, y - .031, z + .013, ...H.top), ell(x, y + .040, z - .024, ...H.low), .05);
      d = fuse(d, ell(a - H.bone[0], y + .0125, z - .0530, H.bone[1], .0185, .0265), .030); d = fuse(d, cap(a, y, z, H.jaw[0], H.jaw[1], H.jaw[2], H.jaw[2]), .030); return fuse(d, ell(x, y + H.chin[0], z - .0655, H.chin[1], H.chin[2], H.chin[3]), .026); };   // cheekbones, the line of the jaw, the chin
    const ear = her ? .86 : 1, brow = [[0, H.brow[0], .0880], [.0430, H.brow[0] + .0005, .0730], [.0640, H.brow[0] + .0010, .0290]], nose = [[0, .0100, .0890], [0, H.nose[0], H.nose[1]]], up = [[0, -.0588, .0885], [.0135, -.0610, .0835]], down = [[0, -.0692, .0868], [.0105, -.0685, .0835]];
    const head = (x, y, z) => { const a = abs(x); let d = carve(skull(x, y, z), ell(a - .0335, y - .0050, z - .1140, .0205, .0135, .0205), .020);             // the hollows of the eyes
      d = fuse(d, min(cap(a, y, z, brow[0], brow[1], H.brow[1], H.brow[2]), cap(a, y, z, brow[1], brow[2], H.brow[2], .0010)), .022);   // the ridge of the brows runs out into the temples: where it ended at once, low light drew a dark spot
      d = fuse(d, cap(x, y, z, ...nose, H.nose[2], H.nose[3]), .023); d = fuse(d, ell(a - H.wing[0], y + .0335, z - .0990, H.wing[1], .0064, .0090), .013);
      d = fuse(d, cap(a, y, z, ...up, H.lip[0], .0034), .010); d = fuse(d, cap(a, y, z, ...down, H.lip[1], .0044), .010);
      return fuse(d, carve(ell(a + (z + .02) * .3 - .0805, y + .006, z + .014, .0090, .0300 * ear, .0200 * ear), ell(a - .0905, y + .004, z + .008, .0090, .0190 * ear, .0125 * ear), .008), .010); };
    const face = { ...skin, rib: her ? -2 : -1 }, strands = (o = {}) => look(c.hair, { rough: .46, fuzz: .34, rib: -3, two: c.tips, wide: 3, long: 1, paint: () => .05, ...o }), swing = { part: 'hair', share: (x, y, z) => ease((.040 - y) / .13) };   // what hangs out below the beanie swings
    /** a lock: a flat band along a curve that tapers and closes at both ends. w, t: half its width and thickness */
    const lock = (pts, w, t, n = 10, mid = V(0, .02, -.012), root = .70, tip = .20) => { const line = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), F = steps(0, 1, n - 2).map(u => { const p = line.getPoint(u), T = line.getTangent(u).normalize(), out = to(mid, p), N = sum(out, T, -out.dot(T)).normalize(); return [p, cross(T, N), N, (root + (1 - root) * ease(u * 4)) * (1 - (1 - tip) * u ** 3.4)]; });
      return [n, (i, th) => { const [p, B, N, k] = F[clamp(i - 1, 0, n - 3)], e = !i || i === n - 1 ? .02 : 1; return [...sum(p, B, cos(th) * w * k * e, N, -sin(th) * t * k * e)]; }]; };
    const put = (pts, w, t, l, n, root) => K.tube('head', lock(pts, w, t, n, undefined, root), 7, l, false, swing), tuft = strands({ wide: 1, long: 1.2, paint: (x, y, z, u, v) => .02 + .30 * ease((v - .45) / .5) });
    /** hair that lies on the head. line: where it begins, height over the angle around the head (0 = the forehead); high(x, y, z, over): how thick, over = height above the line. Rings run from the crown exactly to that line and tuck under */
    const grow = (line, high, rows, cols, l) => {
      const edge = (x, z) => { const a = Math.atan2(x, z + .012); return read(line, abs(a)) + (sin(a * 13 + 1) * .0011 + sin(a * 23 - 2) * .0009) * (1 - ease((abs(a) - .8) / .5)); }, f = (x, y, z) => skull(x, y, z) - high(x, y, z, y - edge(x, z)), at = (a, th) => { const d = [sin(a) * cos(th), cos(a), sin(a) * sin(th)]; let r = .24; for (let k = 0; k < 46; k++) { const e = .62 * f(d[0] * r, d[1] * r, d[2] * r); r = max(.02, r - e); if (abs(e) < 4e-6 || r === .02) break; } return d.map(v => v * r); };
      const last = Array.from({ length: cols }, (_, j) => { const th = j / cols * TAU; let lo = .5, hi = 2.75; for (let k = 0; k < 13; k++) { const a = (lo + hi) / 2, p = at(a, th); p[1] > edge(p[0], p[2]) ? lo = a : hi = a; } return lo; });
      K.tube('head', [rows + 1, (i, th) => { const p = at(max(.001, last[Math.round(th / TAU * cols) % cols] * min(1, i / (rows - 1))), th); return i === rows ? p.map(v => v * .95) : p; }], cols, l); return f; };
    K.tube('head', wrap(head, 50, 0, 1.25), 44, face);
    if (her) {
      // parted in the middle, drawn back over the ears; what is long hangs on chains of its own (Mane)
      const waves = (x, y, z) => { const a = Math.atan2(abs(x), z + .012); return (sin(a * 14 + y * 26) * .0017 + sin(a * 21 - y * 34 + 1.3) * .0011) * ease((.118 - y) / .035) * (this.wet ? 1.9 : 1 - bell(y, .046 + .024 * z / len(x, z), .017)); };
      const wet = this.wet ? .45 : 1, hair = grow(curve([[0, this.wet ? .0700 : .0730], [.40, this.wet ? .0665 : .0690], [.75, .0530], [1.05, .0320], [1.36, .0170], [1.70, -.0060], [2.05, -.0500], [2.6, -.0690], [3.2, -.0710]]), (x, y, z, over) => (.0016 + (.0080 + .0080 * ease((.02 - z) / .10) + waves(x, y, z)) * ease(over / .045)) * wet - .0046 * wet * bell(x, 0, .0040) * ease((z + .055) / .05) * ease((y - .05) / .03), 28, 88, strands({ wide: 8, long: 1.4, paint: (x, y, z) => .04 + .30 * bell(abs(x), .018, .022) * ease((y - .06) / .05) }));
      if (this.helmet) return this.shell(c, head);
      if (this.wet) { const on = (x, y, z, up) => { const l = len(x, y, z); let r = .2; for (let k = 0; k < 46; k++) r -= .62 * min(hair(x / l * r, y / l * r, z / l * r), head(x / l * r, y / l * r, z / l * r)); return [x / l * (r + up), y / l * (r + up), z / l * (r + up)]; }, one = strands({ rough: .36, wide: 1, long: 1.6, paint: (x, y, z, u, v) => .05 + .34 * ease(v / .8) });
        for (const s of side) { for (let k = 0; k < 4; k++) { const t = k / 3; K.tube('head', lock([on(s * .004, .100, lerp(.062, .004, t), -.0040), on(s * .044, lerp(.080, .102, t), lerp(.072, .004, t), .0014), on(s * .078, lerp(.030, .070, t), lerp(.030, -.030, t), .0024), on(s * .070, lerp(.006, .034, t), lerp(-.052, -.080, t), .0026), on(s * .012, -.040 + .010 * t, -.100, .0010)], .0125, .0034, 14, undefined, .10), 7, one); }   // combed back over the ears
          put([on(s * .062, .050, .056, -.001), on(s * .0725, .020, .044, .0022), [s * .0745, -.020, .040], [s * .0715, -.056 - .010 * (s > 0), .043]], .0042, .0024, one, 11); }   // one wet strand beside each cheek
        return; }
      // the headband: cream with a coral line, a little lower behind than on the forehead; it lies flat on the hair, whichever way that slopes
      const all = (x, y, z) => min(hair(x, y, z), head(x, y, z)), n = 56; let ring = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, y = .046 + .024 * cos(a); let r = .2; for (let k = 0; k < 50; k++) r -= .6 * all(sin(a) * r, y, cos(a) * r); return V(sin(a) * r, y, cos(a) * r); });
      for (let k = 0; k < 3; k++) ring = ring.map((p, i) => ring[(i + n - 1) % n].clone().add(ring[(i + 1) % n]).addScaledVector(p, 2).multiplyScalar(.25)); let N = ring.map(p => V(...[0, 1, 2].map(k => { const a = [...p], b = [...p]; a[k] += .006; b[k] -= .006; return all(...a) - all(...b); })).normalize()); for (let k = 0; k < 3; k++) N = N.map((p, i) => N[(i + n - 1) % n].clone().add(N[(i + 1) % n]).addScaledVector(p, 2).normalize());
      return K.tube('head', [n, (i, th) => { const p = ring[i], T = to(ring[(i + n - 1) % n], ring[(i + 1) % n]).normalize(), B = cross(N[i], T).normalize(); return [...sum(p, N[i], .0048 + cos(th) * .0030, B, -sin(th) * .0105)]; }], 12, look(c.beanie, { rough: .8, fuzz: .4, two: c.band, paint: (x, y, z, u, v) => .0038 - abs(sin(u * TAU)) * .0105 }), true);
    }
    // his beard: short on the cheeks, full at the chin. Its rings begin exactly at the lips and end exactly at the beard's line, so both edges are clean, and the hairs run away from the mouth
    const rnd = i => { const h = sin(i * 127.1 + 4.7) * 43758.5453; return h - floor(h); };
    { const C = [0, -.0640, .0200], hit = (d, T) => { let r = .13; for (let k = 0; k < 44; k++) { const e = .6 * (head(d[0] * r, C[1] + d[1] * r, C[2] + d[2] * r) - T); r = max(.01, r - e); if (abs(e) < 4e-6) break; } return [d[0] * r, C[1] + d[1] * r, C[2] + d[2] * r]; }, ray = (a, th) => [-sin(a) * cos(th), sin(a) * sin(th), cos(a)];
      const lips = p => len(p[0] / .0240, (p[1] + .0655) / .0092) - 1, line = ([x, y, z]) => min(lerp(-.0445, (abs(x) - .024) * .62 - .0455, ease((abs(x) - .018) / .016)) - y, z - lerp(-.020, .010, ease((-.046 - y) / .062)), y + .136), COL = 60, ROW = 24;
      const cut = (lo, hi, th, ok) => { for (let k = 0; k < 11; k++) { const a = (lo + hi) / 2; if (ok(hit(ray(a, th), 0))) lo = a; else hi = a; } return lo; }, ends = Array.from({ length: COL }, (_, j) => { const th = j / COL * TAU, a0 = cut(.01, 1.3, th, p => lips(p) < 0); let q = a0 + .08; while (q < 2.5 && line(hit(ray(q, th), 0)) > 0) q += .07; return [a0, cut(q - .07, q, th, p => line(p) > 0)]; });
      const full = ([x, y, z], th) => .0048 + .0028 * ease((-.070 - y) / .03) + .0058 * bell(x, 0, .030) * ease((-.078 - y) / .022) + .0014 * bell(abs(x), .014, .012) * ease((y + .060) / .006) + (sin(th * 13 + y * 70) * .0007 + sin(th * 29 - z * 90) * .0005), over = (v, w) => sin(clamp(v / w) * PI / 2);
      const beard = (a, th, j) => { const [a0, a1] = ends[j], p = hit(ray(a, th), 0), far = len(p[0], p[1] - C[1], p[2] - C[2]); return hit(ray(a, th), full(p, th) * over((a - a0) * far, .008) * over((a1 - a) * far, .016) - .0004); };
      const hairs = strands({ rough: .60, wide: 9, long: .9, paint: (x, y, z, u, v) => .03 + .26 * ease((v - .35) / .5) }), one = strands({ rough: .60, wide: 1, long: 1, paint: (x, y, z, u, v) => .06 + .26 * ease((v - .3) / .6) });
      K.tube('head', [ROW + 2, (i, th) => { const j = Math.round(th / TAU * COL) % COL, [a0, a1] = ends[j]; if (!i || i > ROW) return hit(ray(i ? a1 : a0, th), -.003); const t = (i - 1) / (ROW - 1); return beard(lerp(a0, a1, t - sin(t * TAU) * .08), th, j); }], COL, hairs);
      const on = (a, th, up) => { const j = (Math.round(th / TAU * COL) % COL + COL) % COL, p = beard(clamp(a, ends[j][0], ends[j][1]), th, j), o = to(V(0, -.072, .030), V(...p)).normalize(); return [p[0] + o.x * up, p[1] + o.y * up, p[2] + o.z * up]; };
      for (let i = 0; i < 9; i++) { const g = rnd(i + 200), h = rnd(i * 3 + 61), u = clamp(i / 4 - 1 + (g - .5) * .16, -1, 1), th = PI * 1.5 + u * .92, long = (.011 - .006 * u * u) * (.55 + .75 * h), e = on(1.0, th, .0012); K.tube('head', lock([on(.46, th - .05, -.0024), on(.74, th, .0012), e, [e[0] * (1.02 - .10 * g), e[1] - long, e[2] - .006 + .004 * h]], .0125 + .003 * h, .0052, 10, V(0, -.070, .030), .30, .52), 7, one); }
      const under = (x, y, T) => { const d = to(V(...C), V(x, y, .092 - x * x * 9)).normalize(); return hit([d.x, d.y, d.z], T); };   // the mustache: two locks on either side
      for (const s of side) for (const [y0, w, t, d] of [[0, .0056, .0034, 0], [.0040, .0050, .0030, .0034]]) K.tube('head', lock([[.0012, -.0506, .0016], [.0080, -.0514, .0046], [.0160, -.0540, .0056], [.0240, -.0600, .0062], [.0300, -.0690, .0062], [.0325, -.0790, .0050]].map(([x, y, T], i) => under(s * (x + d * (i > 0)), y - y0 * (i > 1 ? 1.4 : .6), T)), w, t, 12, V(0, -.060, .010), .55), 7, one); }
    // his hair: shaggy, down to the collar, in two layers that never line up. In the water all of it shows: wet, parted, falling to both sides of the face
    const cap0 = grow(curve([[0, this.wet ? .0770 : .0800], [.52, .0725], [.74, .0560], [.92, .0240], [1.08, -.0120], [1.24, -.0320], [1.42, .0020], [1.70, -.0040], [2.05, -.0480], [2.6, -.0640], [3.2, -.0660]]), (x, y, z, over) => .0012 + (this.wet ? .0056 : .0040) * ease(over / .030), 24, 84, strands({ wide: 5, rough: this.wet ? .36 : .46 }));
    if (this.wet) { const strand = strands({ rough: .36, wide: 1, long: 1.3, paint: (x, y, z, u, v) => .02 + .34 * ease((v - .40) / .5) }), on = (x, y, z, up) => { const l = len(x, y, z); let r = .2; for (let k = 0; k < 46; k++) r -= .62 * cap0(x / l * r, y / l * r, z / l * r); return [x / l * (r + up), y / l * (r + up), z / l * (r + up)]; }, part = .014;
      for (const s of side) for (let k = 0; k < 9; k++) { const t = max(0, k - 1) / 7, g = rnd(k * 7 + s * 40 + 90), z = lerp(.056, -.078, t); put(k ? [on(part + s * .001, .118, z, -.0035), on(part + s * .040, .106 - .012 * t, z + .012 - .020 * t, .0030), on(s * .086, .054, lerp(.050, -.078, t), .0038 + .0024 * (k & 1)), on(s * .090, .010 - .012 * t, lerp(.040, -.086, t), .0050 + .0024 * (k & 1)), [s * (.084 - .018 * t + .010 * g), lerp(-.020, -.066, t ** .7) - .014 * g, lerp(.043, -.090, t)]]
        : [on(part + s * .002, .104, .070, -.0030), on(part + s * .026, .088, .080, .0026), on(s * .062, .064, .072, .0046), on(s * .078, .030, .052, .0050), [s * .0815, -.004 - .010 * (s > 0), .048]], k ? .0165 : .0125, .0056, strand, 15, k ? .70 : .30); }
      put([on(part, .104, .062, -.002), on(part - .010, .084, .086, .0030), on(part - .030, .062, .092, .0042), on(part - .041, .038, .090, .0046)], .0052, .0030, strand, 11, .3); }
    for (let layer = 0; layer < 2; layer++) for (let i = 0, n = layer ? 12 : 13; i < n; i++) {
      const f = (i + (layer ? .5 : 0)) / (n - 1) * 2 - 1; if (this.wet && abs(f) > .80) continue; const a = clamp(f, -1, 1) * 2.05 + (rnd(i + layer * 40) - .5) * .08, w = abs(f), q = rnd(i * 3 + layer * 71), g = rnd(i * 5 + layer * 13) - .5, bx = -sin(a), bz = -cos(a), out = layer ? .013 : .005, low = (layer ? -.040 : -.074) + w * w * (layer ? .018 : .040) - q * .016;
      put([...(this.wet ? [[bx * .030, .108, bz * .040 - .013], [bx * .066, .092, bz * .078 - .013]] : []), [bx * (this.wet ? .080 : .072), .062, bz * (this.wet ? .101 : .092) - .013], [bx * (.079 + out), .018, bz * (.101 + out) - .013], [bx * (.0755 + out) + g * .008, lerp(.018, low, .55), bz * (.098 + out) - .014], [bx * (.076 + out + q * .012) + g * .020, low, bz * (.097 + out + q * .012) - .013]], .0150 + .005 * q, .0062, tuft, this.wet ? 14 : 10); }
    if (this.wet) return;
    for (const [x, d, l] of [[-.050, .004, .8], [-.031, .012, 1], [-.010, .016, 1.05], [.012, .014, 1], [.032, .007, .8]]) { const q = (u, y, z) => [u, y, sqrt(max(0, 1 - (u / .088) ** 2)) * (z + .010) - .010]; put([q(x, .080, .068), q(x + .005, .061, .083), q(x + .016, .046 - d * .3, .0935), q(x + .032, .043 - d, .0940)], .0085 * l, .0032, tuft, 10, .5); }   // the fringe comes out below the beanie, swept to his left
    if (this.helmet) return this.shell(c, head);
    const B = mm('30 84 98|26 93 107|34 97 111.5|52 97.5 112|70 96.5 111|76 93 107.5|74.5 89.5 103.5|90 91 105|108 88 101|124 79 91|138 63 72.5|148 42 49|154 20 23.5|155.5 .6 .7'), ct = cos(-.2), st = sin(-.2);
    K.tube('head', [B.length, (i, th) => { const [y, a, b] = B[i], z = sin(th) * b - .012 - max(0, y - .085) * .46; return [-cos(th) * a, y * ct - z * st + .006, y * st + z * ct]; }], 34, look(c.beanie, { rib: 46, fuzz: .6 }));
  }
  /** the helmet for the trail: a deep shell with long vents, a short peak and straps, in the red of the beanie. Built in slices from ear to ear, so that every vent has a clean edge */
  shell(c, head) {
    const k0 = .925, small = fn => (i, th) => { const q = fn(i, th); return [q[0] * k0, .031 + (q[1] - .036) * k0, -.013 + (q[2] + .012) * k0]; }, whole = (x, y, z) => [x / k0, .036 + (y - .031) / k0, -.012 + (z + .013) / k0];
    const K = this.kit, W = .119, H = .140, Y0 = .036, Z0 = -.012, slots = [[0, .0100, .50, 1.30], [0, .0100, 1.72, 2.50], [.040, .0090, .40, 1.12], [.040, .0090, 1.46, 2.12], [.040, .0085, 2.40, 2.86], [.0775, .0080, .62, 1.30], [.0775, .0080, 1.62, 2.42]];
    const vent = (x, a) => { let d = -1; for (const [x0, w, a0, a1] of slots) d = max(d, min(w - abs(abs(x) - x0), min(a - a0, a1 - a) * .13)); return d; }, half = [0, .007, .010, .0205, .031, .034, .040, .046, .049, .0592, .0695, .0725, .0775, .0825, .0855, .096, .105, .112, .1165, W - .0004], X = [...half.slice(1).reverse().map(v => -v), ...half];
    const at = (x, a, d = 0) => { const r = sqrt(max(0, 1 - (x / W) ** 2)), l = (cos(a) > 0 ? .131 : .146) - d; return [x * (1 - d / W * r), Y0 + (H - d) * r * sin(a) * (1 - .05 * max(0, cos(a))), Z0 + l * r * cos(a) * (1 - .06 * sin(a) ** 2)]; }, rim = z => lerp(-.036, .050, ease((z + .115) / .165));
    // each slice: from the brow over the crown to the neck, and back on the inside
    const ends = X.map(x => { let a = PI / 2, b = PI / 2; while (a > -1 && at(x, a)[1] > rim(at(x, a)[2])) a -= .01; while (b < 4.2 && at(x, b)[1] > rim(at(x, b)[2])) b += .01; return [a, b]; }), red = look(c.beanie, { rough: .40, fuzz: .10, two: 0x231210, paint: (x1, y1, z1) => { const [x, y, z] = whole(x1, y1, z1); let a = Math.atan2((y - Y0) / H, (z - Z0) / (z > Z0 ? .131 : .146)); if (a < -1.2) a += 2 * PI; return vent(x, a) * (len(x / W, (y - Y0) / H, (z - Z0) / (z > Z0 ? .131 : .146)) > .82 ? 1 : 0) + .0002; } }), dark = look(0x26231f, { rough: .8, fuzz: .1 });
    K.tube('head', [X.length, small((i, th) => { const x = X[i], [a0, a1] = ends[i], u = 1 - th / (2 * PI), out = u < .70, k = out ? u / .70 : 1 - (u - .70) / .30, a = lerp(a0, a1, k), v = out ? vent(x, a) : -1; return at(x, a, out ? (v > .0015 ? .011 : 0) + .004 * (bell(k, 0, .02) + bell(k, 1, .02)) : .016); })], 74, red);
    // the peak: short, a little raised, only over the brow
    K.tube('head', [20, small((i, th) => { const u = i / 19 * 2 - 1, a = u * .66, L = .006 + .050 * (1 - abs(u) ** 2.6) ** .6, r0 = .118, r = r0 + L * (cos(th) + 1) / 2, y = .066 + .012 * (1 - u * u) + (r - r0) * .22 - sin(th) * .0030; return [sin(a) * r * .92, y, cos(a) * r - .008]; })], 14, look(c.beanie, { rough: .5, fuzz: .10 }));
    // straps follow the cheek: points as directions from the middle of the head, laid onto its surface
    const on = d => { const l = len(...d), e = d.map(v => v / l); let r = .2; for (let k = 0; k < 60; k++) r -= .6 * head(...e.map(v => v * r)); return [...e.map(v => v * (r + .003)), .0036]; };
    for (const s of side) { for (const q of [[[.92, .30, .42], [.93, -.06, .24], [.86, -.42, .16]], [[.90, .22, -.36], [.93, -.08, -.10], [.86, -.42, .16]], [[.86, -.42, .16], [.62, -.86, .34], [.02, -1.0, .52]]]) K.tube('head', pipe(q.map(d => on([d[0] * s, d[1], d[2]])), 12), 6, dark); }
  }

  /** two-bone IK. The last few percent of reach stretch the bones a little, so a limb never snaps straight and the foot never leaves its spot */
  ik(a, c, l1, l2, pole, out) {
    const d = dif(a, c), L = d.length(), full = l1 + l2, soft = full * (full > .7 && this.firm || .05), lim = full - soft, k = L / (L > lim ? lim + soft * (1 - exp(-(L - lim) / soft)) : L); d.divideScalar(L || 1); l1 *= k; l2 *= k;
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); out.copy(add2(a, d, x, unit(add(pole, d, -dot(pole, d))), sqrt(max(0, l1 * l1 - x * x))));
  }
  /** a knee near a tilted deck turns around the line from hip to ankle, the front one toward the nose and the back one toward the tail, until it is clear of it. Gives back how much is still missing */
  clear(i, hip, ankle, pole, knee, high) {
    const B = this.plane, d = unit(dif(hip, ankle)), e = unit(add(pole, d, -dot(pole, d))), g = cro(d, e); if (dot(g, B.z) * side[i] < 0) g.negate(); const r = dot(dif(hip, knee), e), C = add(knee, e, -r), a = r * dot(e, B.n), b = r * dot(g, B.n), need = high - dot(C, B.n) + B.d; if (a >= need) return 0;
    const most = sqrt(a * a + b * b), open = need >= most ? 0 : acos(need / most); let top = Math.atan2(b, a); if (top < -PI / 2) top += TAU; const turn = top >= 0 ? min(.85, max(0, top - open)) : max(-.5, min(0, top + open)); knee.copy(add2(C, e, r * cos(turn), g, r * sin(turn))); return max(0, need - a * cos(turn) - b * sin(turn));
  }
  /** the shin of a bent knee beside the board passes over the edge of the deck, not through it: how far the knee has to come up for that. The last few centimeters are the cloth's (see lay) */
  edge(o, ball, ankle, knee, x, wide) {
    const x0 = x - dot(ball, o.x), a = dot(ankle, o.x) + x0, k = dot(knee, o.x) + x0, e = k < 0 ? -wide : wide, t = (e - a) / (k - a); if (abs(k) < wide || !(t > .2 && t < 1)) return -9;
    const y0 = dot(ball, o.n), h = dot(ankle, o.n) - y0; return (.034 - h - (dot(knee, o.n) - y0 - h) * t) / t;
  }
  /** A limb swings no faster than limbs do, whatever hand or foot is asked to reach next: it gathers speed, travels, and settles. Seen from chest or pelvis; while nothing hurries this changes nothing.
   *  a: shoulder or hip, c: hand or ankle, k: elbow or knee, o: how it was in the last picture, l1 l2: its bones, v1 v2: degrees a second of the upper part and of the joint. dt is set by the figure before the pose, 0 = off */
  swing(o, a, c, k, frame, l1, l2, v1, v2) {
    const inv = q4().copy(frame).conjugate(), U = turned(unit(dif(a, k)), inv), dt = this.dt; let F = turned(unit(dif(k, c)), inv), changed = false; if (this.fresh) o.late = o.pace = 0; else {
      const most = v1 * RAD * dt, far = acos(clamp(dot(o.u, U), -1, 1)), bent = acos(clamp(dot(o.u, o.f), -1, 1)), quick = v2 * RAD * dt; if (!o.late && (far > most * .9 || abs(acos(clamp(dot(U, F), -1, 1)) - bent) > quick * .9)) o.late = 1;
      if (o.late) { const soft = min(1, .55 + .07 * o.late), go = min(far * soft, most, o.pace + most * .4); if (go < most) o.late++;   // it settles softly at first and has caught up a tenth of a second later
        if (go < far) U.copy(unit(leaned(o.u, U, go / far))); o.pace = go; changed = true;
        F = turned(unit(dif(add(a, turned(U, frame), l1), c)), inv); const x = dot(U, F), e = acos(clamp(x, -1, 1)), e1 = bent + clamp((e - bent) * soft, -quick, quick); let n = add(F, U, -x); if (n.lengthSq() < 1e-6) n = add(o.f, U, -dot(o.f, U)); unit(n); const n0 = add(o.f, U, -dot(o.f, U)); if (n0.lengthSq() > 1e-4) { const b = acos(clamp(dot(unit(n0), n), -1, 1)); if (b > .02) n = unit(leaned(n0, n, min(b * soft, 1500 * RAD * dt) / b)); }
        F.copy(add2(v3(0, 0, 0), U, cos(e1), n, sin(e1))); const knee = add(a, turned(U, frame), l1), at = add(knee, turned(F, frame), l2); if (at.distanceTo(c) < .012 && far < 3 * RAD) o.late = 0; k.copy(knee); c.copy(at); } else o.pace = far; }
    o.u.copy(U); o.f.copy(F); return changed;
  }
  /** trousers lie on the board or pedal, not in it: rings of the lower leg that would dip under the plane n·x = d come up */
  lay(r1, n, d) { const F = this.skin.F; for (let r = r1 - 24 * RING; r < r1; r += RING) { const wy = F[r + 8] * n.x + F[r + 9] * n.y + F[r + 10] * n.z, uy = F[r + 4] * n.x + F[r + 5] * n.y + F[r + 6] * n.z, a = uy * F[r + 3], b = wy * (wy < 0 ? F[r + 7] : F[r + 11]), u = min(.07, d - F[r] * n.x - F[r + 1] * n.y - F[r + 2] * n.z + sqrt(a * a + b * b)); if (u > 0) { F[r] += n.x * u; F[r + 1] += n.y * u; F[r + 2] += n.z * u; } } }
  /** remembers a limb as it is drawn, for the next picture */
  keep(o, a, c, k, frame) { const inv = q4().copy(frame).conjugate(); o.u.copy(turned(unit(dif(a, k)), inv)); o.f.copy(turned(unit(dif(k, c)), inv)); }
  /** one ring of a live tube, r: where its numbers start. Half width ru along U, rf in front and rb behind along W */
  ring(r, C, U, W, ru, rf = ru, rb = ru) { const F = this.skin.F; F[r] = C.x; F[r + 1] = C.y; F[r + 2] = C.z; F[r + 3] = ru; F[r + 4] = U.x; F[r + 5] = U.y; F[r + 6] = U.z; F[r + 7] = rf; F[r + 8] = W.x; F[r + 9] = W.y; F[r + 10] = W.z; F[r + 11] = rb; }
  /** the rings of the belly and chest, all at once: place on the spine, breath, and the cloth that gathers at the waist when the body bends and twists. Written out, because this runs through every ring in every picture */
  trunk(p) {
    const F = this.skin.F, G = this.rows, n = G.length / 8, sp = this.sp, breath = p.breath[0], bend = min(1, max(0, p.chest[1] / 50)), wring = p.chest[0] / 60, turn = abs(wring); let r = this.r.torso;
    for (let i = 0; i < n; i++, r += RING) {
      const g = i * 8, s = G[g], f = min(1, max(0, s / BONE.spine)) * 10, j = min(9, floor(f)), a = sp[j], b = sp[j + 1], q = SPQ.slerpQuaternions(a.q, b.q, f - j), u = f - j, x = q.x, y = q.y, z = q.z, w = q.w, m = s < 0 ? s : max(0, s - BONE.spine), ux = 2 * (x * y - w * z), uy = 1 - 2 * (x * x + z * z), uz = 2 * (y * z + w * x), air = breath * G[g + 4], k = G[g + 5];
      F[r] = a.c.x + (b.c.x - a.c.x) * u + ux * m; F[r + 1] = a.c.y + (b.c.y - a.c.y) * u + uy * m; F[r + 2] = a.c.z + (b.c.z - a.c.z) * u + uz * m; F[r + 3] = G[g + 1] + air * .3; F[r + 4] = 2 * (y * y + z * z) - 1; F[r + 5] = -2 * (x * y + w * z); F[r + 6] = -2 * (x * z - w * y); F[r + 7] = G[g + 2] + air; F[r + 8] = 2 * (x * z + w * y); F[r + 9] = 2 * (y * z - w * x); F[r + 10] = 1 - 2 * (x * x + y * y); F[r + 11] = G[g + 3];
      if (k) { F[r + 12] = s * 36; F[r + 13] = 1 + wring; F[r + 14] = 1; F[r + 16] = k * (.018 + .012 * turn); F[r + 17] = k * .022 * bend; F[r + 18] = 0; F[r + 19] = 0; F[r + 20] = 0; F[r + 21] = 0; }
    }
    return r;
  }
  /** the hood lying on the back: a thin collar around the throat that widens behind the neck into a flat, soft fold hanging down between the shoulders. (As a ring of one thickness it was a doughnut around his neck) */
  pouch(C0, cx, cy, cz, loose) {
    const F = this.skin.F, G = this.bag, flat = this.mane ? .10 : 1; let r = this.r.hood; for (let i = 0, g = 0; i < 40; i++, g += 8, r += RING) {
      const x = G[g], z = G[g + 1], k = G[g + 2], q = z < 0 ? -z * sqrt(-z) : 0, a = G[g + 3], b = G[g + 4], c = G[g + 5], ox = cx.x * x + cz.x * z, oy = cx.y * x + cz.y * z, oz = cx.z * x + cz.z * z; let wx = cy.x - ox * k * .28, wy = cy.y - oy * k * .28, wz = cy.z - oz * k * .28, l = 1 / sqrt(wx * wx + wy * wy + wz * wz); wx *= l; wy *= l; wz *= l; const d = ox * wx + oy * wy + oz * wz; let ux = ox - wx * d, uy = oy - wy * d, uz = oz - wz * d; l = 1 / (sqrt(ux * ux + uy * uy + uz * uz) || 1); ux *= l; uy *= l; uz *= l;
      F[r] = C0.x + cx.x * a + cz.x * b + cy.x * c + loose.x * k; F[r + 1] = C0.y + cx.y * a + cz.y * b + cy.y * c + loose.y * k; F[r + 2] = C0.z + cx.z * a + cz.z * b + cy.z * c + loose.z * k; F[r + 3] = .012 + (.006 * k + .014 * q) * flat; F[r + 4] = ux; F[r + 5] = uy; F[r + 6] = uz; F[r + 7] = .016 + (.004 * k + .016 * q) * flat; F[r + 8] = wx; F[r + 9] = wy; F[r + 10] = wz; F[r + 11] = .026 + .138 * q * flat; F[r + 15] = q * .024 * flat; }
  }
  /** its cloth: diagonal ridges that fade in and out around the tube, never tidy rings. A fold needs five rings of the mesh, or it turns into dashes */
  folds(r, phase, x, y, a, front = 0, back = 0, back2 = 0, hemF = 0, hemB = 0) { const F = this.skin.F; F[r + 12] = phase; F[r + 13] = x; F[r + 14] = y; F[r + 16] = a; F[r + 17] = front; F[r + 18] = back; F[r + 19] = back2; F[r + 20] = hemF; F[r + 21] = hemB; }
  /** a limb: a tube that starts inside the body, rounds the hip or shoulder, then rounds the knee or elbow. The inside of a bend is flattened where it would fold through itself. loose: how far free cloth hangs behind */
  limb(r, D, R, root, A, K, B, front, endUp, seed, loose) {
    const { T, soft } = D, [Rw, Rf, Rb] = R, n = T.length, arm = unit(dif(A, K)), U = unit(cro(front, unit(dif(A, B)))), P0 = mid(A, K, .2), P1 = mid(K, A, soft), P2 = mid(K, B, soft), a = dif(P1, K), c = dif(K, P2), low = unit(dup(c)), sharp = 4 * cro(a, c).length(), flex = 1 - max(0, dot(a, c)) / (a.length() * c.length() + 1e-9), F = this.skin.F, wet = this.wet, leg = D === LEG;
    for (let i = 0; i < n; i++, r += RING) {
      const t = T[i], rad = Rw[i], k = (t - .5) / soft + .5; let inner = 9, x, y, z, tx, ty, tz, p, q, s, u; const bent = t < .1 || k > 0 && k < 1;
      if (bent) { if (t < .1) { p = root; q = A; s = P0; u = (t - T[0]) / (.1 - T[0]); } else { p = P1; q = K; s = P2; u = k; } const e = 1 - u, f = e * e, g = 2 * u * e, h = u * u, l = 1 - 2 * u; x = p.x * f + q.x * g + s.x * h; y = p.y * f + q.y * g + s.y * h; z = p.z * f + q.z * g + s.z * h; tx = q.x * l + s.x * u - p.x * e; ty = q.y * l + s.y * u - p.y * e; tz = q.z * l + s.z * u - p.z * e; const L = sqrt(tx * tx + ty * ty + tz * tz) || 1; if (t >= .1) inner = (2 * L) ** 3 / sharp * .86; tx /= L; ty /= L; tz /= L; }
      else if (k <= 0) { u = t * 2; x = lerp(A.x, K.x, u); y = lerp(A.y, K.y, u); z = lerp(A.z, K.z, u); tx = arm.x; ty = arm.y; tz = arm.z; } else { u = t * 2 - 1; x = lerp(K.x, B.x, u); y = lerp(K.y, B.y, u); z = lerp(K.z, B.z, u); tx = low.x; ty = low.y; tz = low.z; }
      if (endUp && t > .8) { const e = -ease((t - .8) / .2) * 1.6; tx += endUp.x * e; ty += endUp.y * e; tz += endUp.z * e; const L = sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= L; ty /= L; tz /= L; }
      if (endUp && t > .7 && !wet) { const c = tx * endUp.x + ty * endUp.y + tz * endUp.z, low = (x - B.x) * endUp.x + (y - B.y) * endUp.y + (z - B.z) * endUp.z + .070 - (rad + .014) * sqrt(max(0, 1 - c * c)); if (low < 0) { x -= endUp.x * low; y -= endUp.y * low; z -= endUp.z * low; } }   // the hem lies on the shoe: no ring sinks through the sole
      const vx = arm.y * tz - arm.z * ty, vy = arm.z * tx - arm.x * tz, vz = arm.x * ty - arm.y * tx, co = arm.x * tx + arm.y * ty + arm.z * tz, h = (vx * U.x + vy * U.y + vz * U.z) / (1 + co + 1e-9), ux = U.x * co + vy * U.z - vz * U.y + vx * h, uy = U.y * co + vz * U.x - vx * U.z + vy * h, uz = U.z * co + vx * U.y - vy * U.x + vz * h, kb = flex * D.joint[i], w = D.swing[i];   // U carried along the limb without a twist
      F[r] = x + loose.x * w; F[r + 1] = y + loose.y * w; F[r + 2] = z + loose.z * w; F[r + 3] = rad * (1 + kb * .06); F[r + 4] = ux; F[r + 5] = uy; F[r + 6] = uz; F[r + 7] = Rf[i] + kb * .022; F[r + 8] = ty * uz - tz * uy; F[r + 9] = tz * ux - tx * uz; F[r + 10] = tx * uy - ty * ux; F[r + 11] = min(Rb[i], inner); if (wet) continue;
      if (leg) { const m = D.pile[i], e = D.hem[i]; this.folds(r, (t + seed) * D.f, D.s, D.s, 1.3 * m, .5 * m, -.5 * m, D.bend[i] * flex, .012 * e, .004 * e); } else { const b = D.bend[i]; this.folds(r, (t + seed) * D.f, 1, 1, .4 * b + D.pile[i], 0, b * flex); }
    }
    return r;
  }
  /** the spine at height s: place and turn, into this.at */
  spine(s) { const f = clamp(s / BONE.spine) * 10, i = min(9, floor(f)), a = this.sp[i], b = this.sp[i + 1], { c, q } = this.at; q.slerpQuaternions(a.q, b.q, f - i); c.lerpVectors(a.c, b.c, f - i).addScaledVector(turned(Y1, q), s < 0 ? s : max(0, s - BONE.spine)); return this.at; }
  row(r, s, a, f, b) { const { c, q } = this.spine(s), x = turned(X1, q); x.negate(); this.ring(r, c, x, turned(Z1, q), a, f, b); }

  /** p: numbers from moves.js; root: where the rider is, y pointing out of the ground or wave; ride: what feet and hands hold; soft: how far hood, hem, trousers and hair hang behind the body */
  pose(p, root, ride, soft = STILL) {
    const { J, S, wet, sp, r: R, skin: { F } } = this, body = mm4(root, mz(-p.lean[0] * RAD)), bq = qof(body), aim = (yaw, tilt, roll) => face(yaw - 90, tilt, roll);
    // 1 hips and feet. The target is the ball of the foot in the ride's own space, so a foot cannot slide
    J.qp.multiplyQuaternions(bq, aim(p.pelvis[0], p.pelvis[1], p.pelvis[2])); J.hip.set(p.hip[0], p.hip[1], p.hip[2]).applyMatrix4(body); const X = turned(X1, J.qp), Y = turned(Y1, J.qp), Z = turned(Z1, J.qp);
    for (let i = 0; i < 2; i++) {
      const s = side[i], f = p.f[i], a = p.air[i], w = p.tuck[i], g = p.step[i], q = J.footQ[i], b = J.ball[i], o = this.foot[i]; ride.contact(i, f, b, q); o.n.copy(Y1).applyQuaternion(q); o.x.copy(X1).applyQuaternion(q); q.multiply(aim(f[3], f[4], f[5]));
      if (w) { b.lerp(v3(s * a[0], a[1], a[2]).applyQuaternion(J.qp).add(J.hip), w); q.slerp(qmul(J.qp, aim(90, a[3], 0)), w); }                             // tucked: carried by the hips
      if (g) { const t = p.at[i]; b.lerp(v3(t[0], t[1], t[2]), g); q.slerp(aim(f[3] + (p.about || 0), f[4], 0), g); }                                                         // stepping: on the ground
      o.right.copy(X1).applyQuaternion(q); o.up.copy(Y1).applyQuaternion(q); o.fwd.copy(Z1).applyQuaternion(q); if (p.floor) b.y = max(b.y, this.low[i] + .19 * o.fwd.y, this.low[i] - .12 * o.fwd.y); J.ankle[i].copy(add2(b, o.up, .094, o.fwd, -.118));
    }
    for (let k = 0; k < 6; k++) { const i = k % 2; J.hj[i].copy(add2(J.hip, X, side[i] * BONE.hip, Y, -.02)); const d = dif(J.hj[i], J.ankle[i]), over = d.length() - BONE.thigh - BONE.shin, by = over > 0 ? over : min(0, over + .555); if (by) { unit(d); const free = p.step[i] < .02 ? this.hang : 0; J.hip.addScaledVector(d, by * (1 - free)); J.ankle[i].addScaledVector(d, -by * free); J.ball[i].addScaledVector(d, -by * free); } }   // hips give way if a leg cannot reach, and come up before a knee folds further than knees do. A foot that hangs in the water gives way itself
    // 2 knees point over the toes, and always ahead of the line from hip to ankle, also when that lies level as in sitting. One that comes near the ground in a deep, leaning crouch swings out a little, and if that is not enough the hips come up
    const B = this.plane, push = this.push; push[0] = push[1] = 0;
    if (B.k) { const h = dot(J.hip, B.n) - B.d, low = .31; J.hip.addScaledVector(B.n, ((h + low + sqrt((h - low) ** 2 + .0036)) / 2 - h) * B.k); }   // nobody squats lower than this, however the deck tilts
    const y0 = J.hip.y, raise = B.k ? 0 : this.raise; for (let n = 0; n < 3; n++) {
      let near = B.k ? 0 : -9; for (let i = 0; i < 2; i++) { const o = this.foot[i], h = J.hj[i].copy(add2(J.hip, X, side[i] * BONE.hip, Y, -.02)); o.pole.copy(add2(v3(0, 0, 0), o.fwd, .75, cro(unit(dif(h, J.ankle[i])), X), .55)).addScaledVector(X, side[i] * (.16 + p.knee[i])); if (push[i] > 0) o.pole.addScaledVector(Y1, min(.8, push[i]));
        this.ik(h, J.ankle[i], BONE.thigh, BONE.shin, o.pole, J.knee[i]); if (B.k) near = max(near, this.clear(i, h, J.ankle[i], o.pole, J.knee[i], .110 + this.over - (1 - B.k) * .35)); else { const u = max(.16 + this.over - J.knee[i].y + this.low[i], ride.wide && p.step[i] < .5 && p.tuck[i] < .3 ? this.edge(o, J.ball[i], J.ankle[i], J.knee[i], p.f[i][0], ride.wide) + .055 - p.step[i] * .4 : -9); push[i] = max(push[i], u * 6); near = max(near, u); } }
      if (B.k) { if (n) break; const up = clamp(near, 0, .20); B.up = this.dt > 0 && !this.fresh ? up + (B.up - up) * 2 ** (-this.dt / .045) : up; if (B.up < .001) break; J.hip.addScaledVector(B.n, B.up); } else { const sunk = near - .055; if (n ? sunk <= 0 : near <= 0) break; if (sunk > 0 && n < 2) J.hip.y += sunk * 1.3; }
    }
    if (!B.k) { const full = J.hip.y - y0, soft = this.raise = this.dt > 0 && !this.fresh ? max(full + (raise - full) * 2 ** (-this.dt / .05), full - .02) : full; if (abs(soft - full) > .002) { J.hip.y = y0 + soft; for (let i = 0; i < 2; i++) { const e = dif(J.hj[i], J.knee[i]), h = J.hj[i].copy(add2(J.hip, X, side[i] * BONE.hip, Y, -.02)); this.ik(h, J.ankle[i], BONE.thigh, BONE.shin, e, J.knee[i]); } } } else this.raise = 0;   // the hips give way to the ground softly
    // a leg that cannot follow so fast: a foot in the air comes later, but a foot that stands stays where it stands, and it is the hips that come later
    if (this.dt > 0) { const miss = v3(0, 0, 0), to = this.to; let n = 0; for (let i = 0; i < 2; i++) { const a = J.ankle[i], g = p.step[i], stands = p.tuck[i] < .02 && (!wet || B.k > .5 || g > .98) && (g > .98 ? p.at[i][1] - this.low[i] < .012 : g < .02 && p.f[i][1] < .012); to[i].copy(a); if (this.swing(this.was[2 + i], J.hj[i], a, J.knee[i], J.qp, BONE.thigh, BONE.shin, 1060, 1150)) { if (stands) { miss.add(to[i]).sub(a); n++; a.copy(to[i]); } else J.ball[i].add(dif(to[i], a)); } }
      const late = this.late; if (n) miss.multiplyScalar(1 / n); if (this.fresh) late.set(0, 0, 0); else late.lerp(miss, 1 - 2 ** (-this.dt / .022));   // softly, or the hips tremble while a foot turns on the spot
      if (late.lengthSq() > 1e-7) { J.hip.add(late); for (let i = 0; i < 2; i++) { const e = dif(J.hj[i], J.knee[i]), h = J.hj[i].copy(add2(J.hip, X, side[i] * BONE.hip, Y, -.02)); this.ik(h, J.ankle[i], BONE.thigh, BONE.shin, e, J.knee[i]); this.keep(this.was[2 + i], h, J.ankle[i], J.knee[i], J.qp); } } }
    // 3 spine: an even bend from pelvis to chest
    J.qc.multiplyQuaternions(bq, aim(p.pelvis[0] + p.chest[0], p.pelvis[1] + p.chest[1], p.pelvis[2] + p.chest[2])); const cx = turned(X1, J.qc), cy = turned(Y1, J.qc), cz = turned(Z1, J.qc);
    for (let i = 0; i <= 10; i++) { const o = sp[i]; if (i) o.c.copy(add(sp[i - 1].c, turned(Y1, qmix(J.qp, J.qc, ease((i - .5) / 10))), BONE.spine / 10)); else o.c.copy(J.hip); o.q.slerpQuaternions(J.qp, J.qc, ease(i / 10)); } J.chest.copy(this.spine(BONE.chest).c); J.neck.copy(this.spine(BONE.spine).c);
    // 4 arms. A free hand is pushed out of the thighs and belly before the elbow is solved. Near the ground it lies flat and never goes through it: under is the height of the ground below each hand, told by the figure
    const ahead = turned(Z1, bq);
    for (let i = 0; i < 2; i++) {
      const s = side[i], h = p.h[i], hold = clamp(p.hold[i]), g = this.goal[i], free = (1 - hold) * (1 - g.w), w = J.wrist[i].set(h[0], h[1], h[2]).applyQuaternion(qmix(bq, J.qc, p.hug[i])).add(J.chest), o = this.arm[i]; o.dir.set(0, 0, 0); o.palm.set(0, 0, 0);
      for (let k = 0; k < 3; k++) { const d = .06 - (k ? capsule(w, J.hj[k - 1], J.knee[k - 1], wet ? .088 : .094, wet ? .065 : .078) : capsule(w, J.hip, J.chest, wet ? .115 : .145, wet ? .12 : .150)), u = (d + sqrt(d * d + 4e-4)) / 2 * free; w.x += Nn[0] * u; w.y += Nn[1] * u; w.z += Nn[2] * u; } if (p.floor) w.y = max(w.y, this.low[2] + .05);
      if (hold && ride.grip) { const at = v3(0, 0, 0); ride.grip(i, at, o.dir, o.palm); w.lerp(at, hold); } const aim = min(1, g.w * 2); if (g.w) { w.lerp(g.p, g.w); o.dir.lerp(g.d, aim); o.palm.lerp(g.n, aim); }
      let sh = add2(J.chest, cx, s * this.broad, cy, this.up), r = dif(sh, w); const raise = clamp(dot(r, cy) / .45, -.3, 1); J.sh[i].copy(sh = add3(sh, cy, raise * .05, cx, -s * max(0, raise) * .02, cz, clamp(dot(r, cz) / .5, -.6, 1) * .03));   // the collar bone follows the hand
      r = dif(sh, w); { const l = r.length(); if (l < .18 && l > .02) { J.sh[i].copy(sh = add(sh, r, -min(.045, (.18 - l) * .8) / l)); r = dif(sh, w); } }   // a hand close to its shoulder pushes the shoulder back
      const all = BONE.upper + BONE.fore, L = r.length(), a0 = all * .80, a1 = all * .975, L2 = L > a0 ? a0 + (a1 - a0) * (1 - Math.exp((a0 - L) / (a1 - a0))) : L < .24 ? .17 + .07 * Math.exp((L - .24) / .07) : L; w.copy(add(sh, r, min(all * .988, lerp(L, L2, free)) / (L || 1)));   // an arm never locks, never folds up and never grows, whatever it holds
      const e = p.elbow[i], to = unit(dif(sh, w)), bx = s * dot(to, cx), by = dot(to, cy), bz = dot(to, cz), m = (ELBOW[0] * bx + ELBOW[1] * by + ELBOW[2] * bz) / max(.12, 1 + HAND[0] * bx + HAND[1] * by + HAND[2] * bz);
      o.pole.copy(add2(v3(0, 0, 0), cx, s * (ELBOW[0] - m * (HAND[0] + bx) + e), cy, ELBOW[1] - m * (HAND[1] + by) + e)).addScaledVector(cz, ELBOW[2] - m * (HAND[2] + bz)); this.ik(sh, w, BONE.upper, BONE.fore, o.pole, J.elbow[i]); if (this.dt > 0) this.swing(this.was[i], sh, w, J.elbow[i], J.qc, BONE.upper, BONE.fore, 1180, 1380); const road = this.under[i], palm = road + .072 - .03 * hold; if (hold < .98 && w.y < palm + .10) { const u = w.y - palm, y = palm + (u + sqrt(u * u + .0009)) / 2; w.y = lerp(y, w.y, hold); this.ik(sh, w, BONE.upper, BONE.fore, o.pole, J.elbow[i]); this.keep(this.was[i], sh, w, J.elbow[i], J.qc); } o.f.copy(unit(dif(J.elbow[i], w))); const f = o.f;
      const loose = (1 - hold) * (1 - aim); if (loose) { const flat = 1 - abs(f.y), low = ease(p.floor ? (.5 + this.low[2] - w.y) / .4 : (.30 + road - w.y) / .2), D = unit(add2(f, Y1, -.18 - low * (f.y - .16), ahead, low * (p.floor ? .6 : -.5))), N = add2(v3(0, 0, 0), cx, -s * (1 - flat * .8) * (1 - low), Y1, -flat - low); o.dir.lerp(D, loose); o.palm.lerp(unit(add(N, D, -dot(N, D))), loose); }
      unit(o.dir); if (hold < .5) { const most = -max(0, w.y - road - .028) / .19; if (o.dir.y < most) { const flat = sqrt(max(1e-4, 1 - most * most) / max(1e-4, o.dir.x * o.dir.x + o.dir.z * o.dir.z)); o.dir.set(o.dir.x * flat, max(-1, most), o.dir.z * flat); } } unit(o.palm.addScaledVector(o.dir, -dot(o.palm, o.dir)));
    }
    this.first = this.fresh; this.fresh = false;
    // 5 head: looks where the gaze points; hug 2 ties it to the chest
    J.qh.multiplyQuaternions(bq, aim(p.gaze[0], -p.gaze[1], p.gaze[2])).slerp(qmul(J.qc, aim(90, p.hug[2] * 42, 0)), .12 + .88 * p.hug[2]); const hy = turned(Y1, J.qh), hz = turned(Z1, J.qh); J.head.copy(add3(J.neck, cy, .036, hy, .110, hz, .020));

    // ---- rings and matrices for the skin
    let r = this.trunk(p); const rings = S.torso.rings;
    for (let i = 0; i < 2; i++) {
      const s = side[i], f = this.foot[i], end = add2(J.ankle[i], f.up, wet ? .01 : -.018, f.fwd, wet ? 0 : .005), [q, qf, qb] = this.legEnd, W = unit(cro(f.right, f.up)), sway = soft.cuff[i], sunk = dot(sway, f.up) + .008; if (sunk < 0) sway.addScaledVector(f.up, -sunk);   // the hem lies on the shoe, not in it
      r = this.limb(R.leg[i], LEG, this.legR, add3(J.hip, X, s * .058, Y, .06, Z, -.012), J.hj[i], J.knee[i], end, f.pole, f.up, s, sway); if (!wet && p.step[i] < .5) this.lay(r, f.n, dot(J.ball[i], f.n) + .012); end.add(sway);
      if (wet) { this.ring(r, add2(end, f.up, -.028, f.fwd, .004), f.right, W, q * .90, qf * .90, qb * .84); this.ring(r + RING, add2(end, f.up, -.050, f.fwd, .008), f.right, W, q * .6, qf * .6, qb * .5); }   // rubber runs into the boot
      else { this.ring(r, add(end, f.up, .002), f.right, W, q - .005, qf - .005, qb - .003); this.ring(r + RING, add(end, f.up, .047), f.right, W, q - .012, qf - .012, qb - .010); }   // turned-in hem
      const m = m4().compose(J.ball[i], J.footQ[i], ONE), toe = clamp(p.f[i][4], 0, 48) * (1 - ease((p.f[i][4] - 62) / 50)) * RAD; this.kit.place(SHOE[i], m); this.kit.place(TOE[i], toe > .01 ? mm4(mm4(mm4(m, mt(0, .012, -.012)), mx(-toe)), mt(0, -.012, .012)) : m);
      const a = this.arm[i], hand = J.wrist[i]; r = this.limb(R.arm[i], ARM, this.armR, add2(J.chest, cx, s * .055, cy, .012), J.sh[i], J.elbow[i], hand, a.pole, null, s, soft.sleeve[i]); const V = unit(cro(a.f, cro(a.palm, a.dir))), U = cro(V, a.f), cuff = this.cuff;
      for (let k = 0; k < cuff.length; k++, r += RING) { const e = cuff[k][1]; this.ring(r, add(hand, a.f, cuff[k][0]), U, V, e * 1.04, e * .92, e * .92); }
      this.hand(i, hand, a.dir, a.palm, s, p.curl[i]);
    }
    const nape = add(J.neck, cy, -.03), jaw = add2(J.head, hy, -.055, hz, -.016), left = v3(-cx.x, -cx.y, -cx.z), front = cro(cy, left); for (let i = 0; i < 5; i++) this.ring(R.neck + i * RING, mid(nape, jaw, wet ? COLLAR[i] : i / 4), left, front, wet && i < 3 ? this.me.neck[1] * (i === 2 ? .945 : 1) : this.me.neck[0]);
    // ---- the shapes the limbs grow out of
    const o = this.skin.oW, G = this.fat; this.shape(o, J.chest, J.qc, BONE.chest); this.shape(o + 16, J.hip, J.qp, 0); for (let i = 0; i < 2; i++) { this.stick(o + 32 + i * 8, J.sh[i], J.elbow[i], G.arm0, G.arm1); this.stick(o + 48 + i * 8, J.hj[i], J.knee[i], G.leg0, G.leg1); }
    if (!wet) {
      for (let i = 0; i < this.seat.length; i++) { const q = this.seat[i]; this.row(R.seat + i * RING, q[0], q[1], q[2], q[3]); } this.drape(X, Y, Z, soft.hem);
      if (!this.mane) this.pouch(J.neck, cx, cy, cz, soft.hood);
      if (!this.mane) for (let i = 0; i < 2; i++) for (let k = 0; k < 7; k++) { const h = k / 6, s = side[i]; this.ring(R.string[i] + k * RING, add3(J.neck, cx, s * (.030 + .008 * h), cz, .092 + .042 * ease(h * 1.6), cy, -.040 - .15 * h).addScaledVector(soft.hood, h * h * .8), cx, cz, k % 6 ? k > 4 ? .0055 : .0038 : 6e-4); }
    }
    const head = m4().compose(J.head, J.qh, this.big), hair = soft.hair; this.kit.place('head', head); J.mouth.set(0, -.0635, .094).applyMatrix4(head); this.alive(hz); if (this.mane) this.mane.step(this.dt, J, cy, cz); if (this.kit.parts.hair !== undefined) this.kit.place('hair', hair.x || hair.z ? mm4(mm4(mm4(mm4(head, mt(0, .050, -.012)), mx(hair.x)), mz(hair.z)), mt(0, -.050, .012)) : head);
  }
  /** the eyes: they blink, they dart, and they turn before the head does. Written into the numbers of the face (see facePaint). hz: where the head points */
  alive(hz) {
    const E = this.eyes, dt = this.dt, f = this.face; if (!(dt > 0)) return; const rnd = () => { const h = sin(++E.n * 91.7 + 3.1) * 43758.5453; return h - floor(h); }; E.t += dt; E.b += dt;
    if (this.first) E.u.copy(hz); const rate = clamp(dot(cro(E.u, hz), Y1) / dt, -9, 9); E.u.copy(hz);   // how fast the head turns: plus is to its left
    if (E.t > E.next || abs(rate) > 4.5 && E.b > 1.4) { E.b = 0; E.next = E.t + 1.9 + 3.6 * rnd(); } if ((E.dart -= dt) < 0) { E.dart = .7 + 2.1 * rnd(); const wide = rnd() < .3 ? .8 : .28; E.dx = (rnd() - .5) * wide; E.dy = (rnd() - .5) * wide * .6; }
    const go = 1 - 2 ** (-dt / .028), x = clamp(E.dx + rate * .26, -1, 1); E.x += (x - E.x) * go; E.y += (E.dy - E.y) * go; E.smile += (this.smile - E.smile) * (1 - 2 ** (-dt / .16)); E.squint += (this.squint - E.squint) * (1 - 2 ** (-dt / .12)); const b = E.b < .19 ? sin(PI * min(1, E.b / .19)) ** .7 : 0; f.set(E.x, E.y, max(b, E.squint * .55), E.smile);
  }
  shape(o, c, q, s) { const F = this.skin.F, x = turned(X1, q), y = turned(Y1, q), z = turned(Z1, q); F[o] = c.x; F[o + 1] = c.y; F[o + 2] = c.z; F[o + 3] = s; F[o + 4] = x.x; F[o + 5] = x.y; F[o + 6] = x.z; F[o + 8] = y.x; F[o + 9] = y.y; F[o + 10] = y.z; F[o + 12] = z.x; F[o + 13] = z.y; F[o + 14] = z.z; }
  stick(o, a, b, ra, rb) { const F = this.skin.F; F[o] = a.x; F[o + 1] = a.y; F[o + 2] = a.z; F[o + 3] = ra; F[o + 4] = b.x; F[o + 5] = b.y; F[o + 6] = b.z; F[o + 7] = rb; }
  /** the hoodie hem rests ON the thighs. Ring by ring from the waist down, each ring hangs from the one above; what a thigh would cover is lifted off it, outward when standing, upward as the knee
   *  comes up, and slides a little toward the knee. With both knees up the cloth spans the lap. Neighboring columns share the lift, or the edge would be jagged and jump. loose: how far the hem swings */
  drape(X, Y, Z, loose) {
    const { raw, lift, most, dir, J, skin, around } = this, F = skin.F, G = skin.oG, n = 40, w = 41, W = w * 4, R = this.r.torso;
    for (let i = 0; i < 17; i++) { const r = R + i * RING, k = ((16 - i) / 16) ** 1.6, x = loose.x * k, y = loose.y * k, z = loose.z * k; for (let j = 0, q = i * W; j < w; j++, q += 4) { skin.corner(r, around, j * 2, raw, q); raw[q] += x; raw[q + 1] += y; raw[q + 2] += z; } }
    const Ta = unit(dif(J.hj[0], J.knee[0])), Tb = unit(dif(J.hj[1], J.knee[1])), apart = dif(Ta, Tb), open = abs(dot(apart, X)), lap = 1 - ease(abs(dot(apart, Y)) * 1.6);
    for (let j = 0; j < W; j++) lastRow[j] = raw[16 * W + j];
    for (let i = 15; i >= 0; i--) {
      const q = i * W, o = G + q; for (let j = 0; j < w; j++) { const k = j * 4; for (let m = 0; m < 3; m++) F[o + k + m] = raw[q + k + m] + lastRow[k + m] - raw[q + W + k + m]; F[o + k + 3] = raw[q + k + 3]; }
      if (i) { let cx = 0, cy = 0, cz = 0; for (let j = 0; j < n; j++) { cx += raw[q + j * 4]; cy += raw[q + j * 4 + 1]; cz += raw[q + j * 4 + 2]; } cx /= n; cy /= n; cz /= n;
        MID[0] = cx; MID[1] = cy; MID[2] = cz; MID[3] = open; MID[4] = lap;
        for (let l = 0; l < 2; l++) {
          const T = l ? Tb : Ta; this.cover(l, T, J.hj[l], X, Y, Z, q, o);
          for (let j = 0; j < n; j++) most[j] = max(lift[(j + n - 1) % n], lift[j], lift[(j + 1) % n]);
          for (let j = 0; j < w; j++) { const a = j % n, e = (most[(a + n - 1) % n] + 2 * most[a] + most[(a + 1) % n]) / 4, k = o + j * 4; F[k] += dir[a * 3] * e + T.x * e * .5; F[k + 1] += dir[a * 3 + 1] * e + T.y * e * .5; F[k + 2] += dir[a * 3 + 2] * e + T.z * e * .5; }
        }
      }
      const u = this.hem[i]; if (u > 0) for (let j = 0; j < w; j++) skin.outside(o + j * 4, u);
      for (let j = 0; j < W; j++) lastRow[j] = F[o + j];
    }
  }
  /** how far one thigh lifts each of the 40 corners of a ring of the hem, and where to. q, o: where the ring starts in raw and in F; its middle, how far the knees are apart and how much of a lap they make are in MID */
  cover(l, T, H, X, Y, Z, q, o) {
    const { raw, lift, dir } = this, F = this.skin.F, top = unit(cro(T, X)), tx = T.x, ty = T.y, tz = T.z, hang = min(1, max(0, -(tx * Y.x + ty * Y.y + tz * Y.z))), up = 1 - hang / 2, ux = top.x * up, uy = top.y * up, uz = top.z * up, cx = MID[0], cy = MID[1], cz = MID[2], open = MID[3], lap = MID[4], r0 = this.fat.lap0, r1 = this.fat.lap1, hx = H.x, hy = H.y, hz = H.z, Xx = X.x, Xy = X.y, Xz = X.z, Zx = Z.x, Zy = Z.y, Zz = Z.z, inside = 1 - .65 * lap, sd = side[l], near = BONE.hip * 2;   // along the thigh, its upper side, how much it hangs
    for (let j = 0; j < 40; j++) {
      const a = q + j * 4, b = o + j * 4; let dx = raw[a] - cx, dy = raw[a + 1] - cy, dz = raw[a + 2] - cz, e = 1 / (sqrt(dx * dx + dy * dy + dz * dz) || 1); dx *= e; dy *= e; dz *= e; const front = dx * Zx + dy * Zy + dz * Zz; e = dx * tx + dy * ty + dz * tz; dx = (dx - tx * e) * hang + ux; dy = (dy - ty * e) * hang + uy; dz = (dz - tz * e) * hang + uz; e = 1 / (sqrt(dx * dx + dy * dy + dz * dz) || 1); dx *= e; dy *= e; dz *= e; dir[j * 3] = dx; dir[j * 3 + 1] = dy; dir[j * 3 + 2] = dz;
      const vx = F[b] - hx, vy = F[b + 1] - hy, vz = F[b + 2] - hz, far = vx * tx + vy * ty + vz * tz, high = vx * dx + vy * dy + vz * dz, ax = ty * dz - tz * dy, ay = tz * dx - tx * dz, az = tx * dy - ty * dx, away = vx * ax + vy * ay + vz * az, out = (ax * Xx + ay * Xy + az * Xz < 0 ? -away : away) * sd, wide = out > 0 ? out : -out * inside, r = r0 + (r1 - r0) * min(1, max(0, far / .39)) + .014, x = sqrt(max(0, r * r - wide * wide)) - high;
      let g = min(1, max(0, (far + .03) / .09)), h = min(1, max(0, (r + .02 - wide) / .04)), k = min(1, max(0, front * 2 + 1.2)), m = min(1, max(0, (near + far * open + out) / .06 + 1)); g *= g * (3 - 2 * g); h *= h * (3 - 2 * h); k *= k * (3 - 2 * k); m *= m * (3 - 2 * m); lift[j] = (x + sqrt(x * x + 2e-5)) / 2 * g * h * k * (1 + (m - 1) * lap);
    }
  }
  /** palm, four fingers that curl one after the other, and a thumb. d: where the hand points, n: out of the palm. HND holds place, direction and palm side while they walk from ring to ring */
  hand(i, wrist, d, n, s, curl) {
    let r = this.r.palm[i]; const hs = this.hs, H = HND, K = KNU, B = THB, ax = (n.y * d.z - n.z * d.y) * s, ay = (n.z * d.x - n.x * d.z) * s, az = (n.x * d.y - n.y * d.x) * s;
    H[0] = wrist.x - d.x * .012; H[1] = wrist.y - d.y * .012; H[2] = wrist.z - d.z * .012; H[3] = d.x; H[4] = d.y; H[5] = d.z; H[6] = n.x; H[7] = n.y; H[8] = n.z;
    for (let k = 0; k < PALM.length; k++, r += RING) { const q = PALM[k]; ARG[0] = curl * .06; ARG[1] = q[0] * hs; ARG[2] = q[1] * hs; ARG[3] = q[2] * hs; this.joint(r); if (k === 2) B.set(H); }
    K.set(H); const open = 2.2 * max(0, 1 - curl);
    for (let f = 0; f < 4; f++) {
      const q = FINGERS[f], x = q[0] * hs, z = q[1] * hs, L = q[2] * hs, r0 = q[3] * hs, w = x * open, b = curl * (.36 + .07 * f); r = this.r.finger[i][f]; for (let m = 0; m < 9; m++) H[m] = K[m]; H[0] += ax * x + K[3] * z; H[1] += ay * x + K[4] * z; H[2] += az * x + K[5] * z; const X = K[3] + ax * w, Y = K[4] + ay * w, Z = K[5] + az * w, l = 1 / sqrt(X * X + Y * Y + Z * Z); H[3] = X * l; H[4] = Y * l; H[5] = Z * l;
      for (let k = 0; k < FINGER.length; k++, r += RING) { const g = FINGER[k]; ARG[0] = k ? b : 0; ARG[1] = g[0] * L; ARG[2] = ARG[3] = g[1] * r0; this.joint(r); } }
    // thumb: starts beside the palm and leans toward the fingers from ring to ring
    const F = this.skin.F, dx = B[3], dy = B[4], dz = B[5], nx = B[6], ny = B[7], nz = B[8], k0 = .12 + curl * .25, k1 = .10 + curl * .05, k2 = curl * .16; let x = ax * .8 + dx * .62 + nx * k0, y = ay * .8 + dy * .62 + ny * k0, z = az * .8 + dz * .62 + nz * k0, l = 1 / sqrt(x * x + y * y + z * z), X = B[0] + ax * .016 + nx * .004, Y = B[1] + ay * .016 + ny * .004, Z = B[2] + az * .016 + nz * .004; x *= l; y *= l; z *= l; r = this.r.thumb[i];
    for (let k = 0; k < THUMB.length; k++, r += RING) {
      const q = THUMB[k], a = q[0] * hs, g = q[1] * hs; x += dx * k1 + nx * k2; y += dy * k1 + ny * k2; z += dz * k1 + nz * k2; l = 1 / sqrt(x * x + y * y + z * z); x *= l; y *= l; z *= l; X += x * a; Y += y * a; Z += z * a; const t = nx * x + ny * y + nz * z; let wx = x * t - nx, wy = y * t - ny, wz = z * t - nz; l = 1 / (sqrt(wx * wx + wy * wy + wz * wz) || 1); wx *= l; wy *= l; wz *= l;
      F[r] = X; F[r + 1] = Y; F[r + 2] = Z; F[r + 3] = F[r + 7] = F[r + 11] = g; F[r + 4] = wy * z - wz * y; F[r + 5] = wz * x - wx * z; F[r + 6] = wx * y - wy * x; F[r + 8] = wx; F[r + 9] = wy; F[r + 10] = wz; }
  }
  /** one step along a palm or finger. ARG: bend, how far, half width, half height */
  joint(r) {
    const F = this.skin.F, H = HND, c = cos(ARG[0]), q = sin(ARG[0]), L = ARG[1], x = H[3] * c + H[6] * q, y = H[4] * c + H[7] * q, z = H[5] * c + H[8] * q, u = H[6] * c - H[3] * q, v = H[7] * c - H[4] * q, w = H[8] * c - H[5] * q; H[3] = x; H[4] = y; H[5] = z; H[6] = u; H[7] = v; H[8] = w; H[0] += x * L; H[1] += y * L; H[2] += z * L;
    F[r] = H[0]; F[r + 1] = H[1]; F[r + 2] = H[2]; F[r + 3] = ARG[2]; F[r + 4] = w * y - v * z; F[r + 5] = u * z - w * x; F[r + 6] = v * x - u * y; F[r + 7] = F[r + 11] = ARG[3]; F[r + 8] = -u; F[r + 9] = -v; F[r + 10] = -w;
  }
}
/** long hair: a few flat locks, each a chain of seven points that hangs from the head, feels weight, wind and every turn, and lies on the back instead of in it. Worked out around the head, in the directions of the world: a sudden jump of the rider moves nothing.
 *  Loose on the board, tied low under the helmet, one braid in the water */
class Mane {
  constructor(rider, c) {
    const K = rider.kit, wet = rider.wet, tied = rider.helmet, list = []; this.rider = rider; this.wet = wet; this.tied = tied;   // each: root in head space, where it leads first, length, half width, thickness
    if (wet) list.push([0, .010, -.106, 0, -.050, -.104, .40, .0200, .0165]);
    else if (tied) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; list.push([sin(a) * .010, -.052 + cos(a) * .006, -.082, sin(a) * .016, -.082 + cos(a) * .010, -.100, .30 + .03 * (i % 3), .0150, .0085]); }
    else { for (let i = 0; i < 9; i++) { const f = i / 4 - 1, a = f * 1.52, w = abs(f), bx = -sin(a), bz = -cos(a); list.push([bx * .077, .002 + w * .010, bz * .101 - .012, bx * (.080 + .006 * w), -.044, bz * .104 - .010, .330 - .035 * w * w + .020 * (i % 2), .0275 - .004 * w, .0100]); } for (const s of side) list.push([s * .0715, .046, .040, s * .0790, .022, .036, .27, .0088, .0036]); }
    this.list = list; const n = this.n = list.length, k = this.k = 7; this.rings = wet ? 22 : 16; this.x = new Float64Array(n * k * 3); this.o = new Float64Array(n * k * 3); this.g = new Float64Array(n * k * 3); this.at = V(); this.v = V(); this.a = V(); this.was = V(); this.t = 0; this.new = true; this.ball = new Float64Array(9 * 5);
    const l = look(c.hair, { rough: .44, fuzz: .36, rib: -3, two: c.tips, wide: 1, long: wet ? 3 : 2, paint: (x, y, z, u, v) => (wet ? .10 : .03) + (wet ? .35 : .85) * ease((v - .30) / .7) }); for (let i = 0; i < n; i++) K.tube('mane' + i, [this.rings], 9, l); if (wet || tied) K.tube('tie', [3], 9, look(c.band, { rough: .8, fuzz: .3 }));
  }
  /** a ball the hair does not go through. p: its middle, r: how big, w: how much of it counts sideways (the back is wide: hair slides off it neither left nor right) */
  put(i, p, r, w, H, E) { const dx = p.x - H.x, dy = p.y - H.y, dz = p.z - H.z, b = this.ball, B = i * 5; b[B] = E[0] * dx + E[4] * dy + E[8] * dz; b[B + 1] = E[1] * dx + E[5] * dy + E[9] * dz; b[B + 2] = E[2] * dx + E[6] * dy + E[10] * dz; b[B + 3] = r; b[B + 4] = 1 - w; }
  /** dt: seconds, 0 = stands still. cy, cz: up and ahead of the chest */
  step(dt, J, cy, cz) {
    const R = this.rider, E = (R.mesh.parent?.matrix ?? ONE4).elements, { x, o, g, n, k, list, ball } = this, s = R.me.big, turn = J.qh, F = R.skin.F, H = J.head, w = this.was, v = this.v, A = this.a, slim = this.wet ? .82 : 1, first = this.first ??= list.map((_, i) => R.kit.tubes['mane' + i].r * RING);
    const X = E[0] * H.x + E[4] * H.y + E[8] * H.z + E[12], Y = E[1] * H.x + E[5] * H.y + E[9] * H.z + E[13], Z = E[2] * H.x + E[6] * H.y + E[10] * H.z + E[14], fresh = this.new || R.first || abs(X - w.x) + abs(Y - w.y) + abs(Z - w.z) > 5;
    if (dt > .002 || fresh) { if (fresh) { v.set(0, 0, 0); A.set(0, 0, 0); } else { const f = 1 - 2 ** (-dt / .03), vx = (X - w.x) / dt, vy = (Y - w.y) / dt, vz = (Z - w.z) / dt; A.x += (clamp((vx - v.x) / dt, -30, 30) - A.x) * f; A.y += (clamp((vy - v.y) / dt, -30, 30) - A.y) * f; A.z += (clamp((vz - v.z) / dt, -30, 30) - A.z) * f; v.set(vx, vy, vz); } w.set(X, Y, Z); }
    // what it must not go through, seen from the head: the head itself, the shoulders, the back
    this.put(0, add(H, turned(Y1, turn), .018 * s), .092 * s, 1, H, E); this.put(1, J.sh[0], .082 * slim, 1, H, E); this.put(2, J.sh[1], .082 * slim, 1, H, E); this.put(3, add2(J.neck, cy, -.075, cz, .006), .112 * slim, .3, H, E); this.put(4, add2(J.chest, cy, -.055, cz, .016), .142 * slim, .3, H, E); this.put(5, mid(J.neck, H, .30), .060, 1, H, E);
    this.put(6, add2(J.neck, cy, -.020, cz, -.004), this.wet ? .058 : .074, 1, H, E); for (const i of [0, 1]) this.put(7 + i, add(H, turned(v3(side[i] * .070 * s, -.006 * s, -.012 * s), turn), 1), .024 * s, 1, H, E);
    const cx = cro(cy, cz), lx = E[0] * cx.x + E[4] * cx.y + E[8] * cx.z, ly = E[1] * cx.x + E[5] * cx.y + E[9] * cx.z, lz = E[2] * cx.x + E[6] * cx.y + E[10] * cx.z, bx = E[0] * cz.x + E[4] * cz.y + E[8] * cz.z, by = E[1] * cz.x + E[5] * cz.y + E[9] * cz.z, bz = E[2] * cz.x + E[6] * cz.y + E[10] * cz.z, dx0 = E[0] * cy.x + E[4] * cy.y + E[8] * cy.z, dy0 = E[1] * cy.x + E[5] * cy.y + E[9] * cy.z, dz0 = E[2] * cy.x + E[6] * cy.y + E[10] * cy.z;
    for (let i = 0; i < n; i++) { const q = list[i]; for (let j = 0, hold = fresh || q[2] < 0 ? 2 : 1; j < hold; j++) { const p = turned(v3(q[j * 3] * s, q[j * 3 + 1] * s, q[j * 3 + 2] * s), turn), m = (i * k + j) * 3, a = E[0] * p.x + E[4] * p.y + E[8] * p.z, b = E[1] * p.x + E[5] * p.y + E[9] * p.z, c = E[2] * p.x + E[6] * p.y + E[10] * p.z; o[m] = fresh ? a : x[m]; o[m + 1] = fresh ? b : x[m + 1]; o[m + 2] = fresh ? c : x[m + 2]; x[m] = a; x[m + 1] = b; x[m + 2] = c; }
      if (fresh) { const L = q[6] / (k - 1.5), behind = q[2] < 0, u = behind ? -.78 : -.4, f = behind ? -.62 : .3, w = behind ? 0 : -.8; for (let j = 2; j < k; j++) { const m = (i * k + j) * 3, l = m - 3; x[m] = o[m] = x[l] + (dx0 * u + bx * f) * L; x[m + 1] = o[m + 1] = x[l + 1] + (dy0 * u + by * f + w) * L; x[m + 2] = o[m + 2] = x[l + 2] + (dz0 * u + bz * f) * L; } } }
    if (fresh) this.new = false; if (dt > 0) this.t += dt;
    const many = fresh ? 40 : dt > 0 ? min(4, Math.ceil(dt * 130)) : 0, h = fresh ? 1 / 60 : dt / (many || 1), hh = h * h, t = this.t, fast = min(17, sqrt(v.x * v.x + v.y * v.y + v.z * v.z)), blow = (this.wet ? .055 : .15) * fast, gust = blow * fast * .16 / k, keep = .985 ** (h * 240), wx = -blow * v.x - A.x * .8, wy = -9.4 - blow * v.y - A.y * .8, wz = -blow * v.z - A.z * .8;
    for (let u = 0; u < many; u++) for (let i = 0; i < n; i++) {
      const q = list[i], L = q[6] / (k - 1.5), thick = q[8] * .8, free = q[2] < 0 ? 2 : 1, home = q[2] < 0 ? 1.5 : 0, hx = wx - bx * home, hy = wy - by * home, hz = wz - bz * home;
      for (let j = free; j < k; j++) { const m = (i * k + j) * 3, p = j * .8 + i * 1.7, f1 = sin(t * 11 - p) * gust * j, f2 = sin(t * 8.3 - p * 1.3 + 2) * gust * j, a = x[m], b = x[m + 1], c = x[m + 2]; x[m] = a + (a - o[m]) * keep + (hx + f1 * E[0]) * hh; x[m + 1] = b + (b - o[m + 1]) * keep + (hy + f2 * .8) * hh; x[m + 2] = c + (c - o[m + 2]) * keep + (hz + f1 * E[2]) * hh; o[m] = a; o[m + 1] = b; o[m + 2] = c; }
      for (let r = 0; r < 3; r++) for (let j = free; j < k; j++) { const m = (i * k + j) * 3, l = m - 3;
        for (let B = 0; B < 45; B += 5) { let dx = x[m] - ball[B], dy = x[m + 1] - ball[B + 1], dz = x[m + 2] - ball[B + 2]; const flat = (dx * lx + dy * ly + dz * lz) * ball[B + 4]; dx -= lx * flat; dy -= ly * flat; dz -= lz * flat; const d = sqrt(dx * dx + dy * dy + dz * dz), R = ball[B + 3] + thick; if (d < R) { const f = R / (d || 1) - 1; x[m] += dx * f; x[m + 1] += dy * f; x[m + 2] += dz * f; const hold = B === 15 || B === 20 || B === 30 ? .72 : .20; o[m] += (x[m] - o[m]) * hold; o[m + 1] += (x[m + 1] - o[m + 1]) * hold; o[m + 2] += (x[m + 2] - o[m + 2]) * hold; } }
        const dx = x[m] - x[l], dy = x[m + 1] - x[l + 1], dz = x[m + 2] - x[l + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1, e = (d - L) / d, a = j > free ? .5 : 0, z = 1 - a; x[m] -= dx * e * z; x[m + 1] -= dy * e * z; x[m + 2] -= dz * e * z; if (a) { x[l] += dx * e * a; x[l + 1] += dy * e * a; x[l + 2] += dz * e * a; } } }
    for (let m = 0; m < n * k * 3; m += 3) { const a = x[m], b = x[m + 1], c = x[m + 2]; g[m] = E[0] * a + E[1] * b + E[2] * c + H.x; g[m + 1] = E[4] * a + E[5] * b + E[6] * c + H.y; g[m + 2] = E[8] * a + E[9] * b + E[10] * c + H.z; }
    // the rings: a smooth line through the points, flat against the head and the back
    for (let i = 0; i < n; i++) { const q = list[i], M = this.rings; let r = first[i];
      for (let e = 0; e < M; e++, r += RING) { const u = e / (M - 1), f = u * (k - 1), j = min(k - 2, floor(f)), y = f - j, a = (i * k + max(0, j - 1)) * 3, b = (i * k + j) * 3, c = b + 3, d = (i * k + min(k - 1, j + 2)) * 3, y2 = y * y, y3 = y2 * y, w0 = (1 - 3 * y + 3 * y2 - y3) / 6, w1 = (3 * y3 - 6 * y2 + 4) / 6, w2 = (-3 * y3 + 3 * y2 + 3 * y + 1) / 6, w3 = y3 / 6, d0 = -(1 - 2 * y + y2) / 2, d1 = (3 * y2 - 4 * y) / 2, d2 = (-3 * y2 + 2 * y + 1) / 2, d3 = y2 / 2;
        const P = v3(g[a] * w0 + g[b] * w1 + g[c] * w2 + g[d] * w3, g[a + 1] * w0 + g[b + 1] * w1 + g[c + 1] * w2 + g[d + 1] * w3, g[a + 2] * w0 + g[b + 2] * w1 + g[c + 2] * w2 + g[d + 2] * w3), T = unit(v3(g[a] * d0 + g[b] * d1 + g[c] * d2 + g[d] * d3, g[a + 1] * d0 + g[b + 1] * d1 + g[c + 1] * d2 + g[d + 1] * d3, g[a + 2] * d0 + g[b + 2] * d1 + g[c + 2] * d2 + g[d + 2] * d3));
        const out = add2(dif(H, P), cy, .10, cz, .02), N = unit(add(out, T, -dot(out, T))), U = cro(T, N), end = e === M - 1 ? .06 : 1; let thick;
        if (this.wet) { const s1 = sin(u * 17), tail = u > .86 ? 1 - (u - .86) / .14 * .55 : u > .82 ? .55 : 1; thick = (.80 + .28 * abs(s1)) * (1 - .30 * u) * tail * end; if (u < .82) P.addScaledVector(U, s1 * .0055); }
        else { const wave = ease(u * 3) * .0085, z = u * 11 + i * 2.1; P.addScaledVector(U, sin(z) * wave).addScaledVector(N, cos(z * .9 + i) * wave * .35 + (i & 1 ? .0052 : 0) * ease(u * 4)); thick = (.42 + .58 * ease(u * 6)) * (1 - .82 * max(0, (u - .48) / .52) ** 1.7) * end; }
        R.ring(r, P, U, N, q[7] * thick, q[8] * thick, q[8] * thick); } }
    if (this.wet || this.tied) { const e = (this.wet ? 18 : 1) * RING, q = first[0] + e, U = v3(F[q + 4], F[q + 5], F[q + 6]), N = v3(F[q + 8], F[q + 9], F[q + 10]), T = cro(N, U), P = v3(0, 0, 0), w = this.wet ? .0125 : .0215; for (let i = 0; i < n; i++) { const m = first[i] + e; P.x += F[m] / n; P.y += F[m + 1] / n; P.z += F[m + 2] / n; } let r = this.tieAt ??= R.kit.tubes.tie.r * RING; for (let i = 0; i < 3; i++, r += RING) { const b = i === 1 ? w : w * .86; R.ring(r, add(P, T, (i - 1) * .007), U, N, b, b * .9, b * .9); } }
  }
}
const ONE4 = M();
const SHOE = ['shoe0', 'shoe1'], TOE = ['toe0', 'toe1'], SEAL = [[-.004, .031], [-.008, .026]], lastRow = new Float64Array(41 * 4), MID = new Float64Array(5), SPQ = Q(), HND = new Float64Array(9), KNU = new Float64Array(9), THB = new Float64Array(9), ARG = new Float64Array(4);

// ---------- rides. Each knows where feet and hands touch it, in its own space
const D = [0, 0];                                                               // height and slope of a deck at a point
class Ride {
  kit = new Kit(); frame = M();
  /** tilt in degrees, minus is left: a deck leans on its trucks, a bike on its tires, a surfboard on its rail. Feet and hands lean with it */
  lean(m, y, tilt) { return this.frame.copy(tilt ? mm4(mm4(mm4(m, mt(0, y, 0)), mz(tilt * RAD)), mt(0, -y, 0)) : m); }
  add(part, shape, nv, lk, loop) { this.kit.tube(part, shape, nv, lk, loop); }
  done() { this.mesh = this.kit.build(Rider.mat ??= kitMaterial()); this.skin = this.kit.skin; }
  contact(i, f, pos, q) { this.deck(f[0], f[2]); pos.set(f[0], D[0] + f[1], f[2]).applyMatrix4(this.frame); q.setFromRotationMatrix(this.frame).multiply(q4().setFromAxisAngle(X1, -D[1])); }
}
const METAL = look(0xc0c4ca, { rough: .3, metal: 1 }), DARK = look(0x26282e, { rough: .75 });
export class Skateboard extends Ride {
  constructor() {
    super(); this.wide = .092; const wood = look(0xd8a066, { rough: .5, two: 0xe2603c, paint: (x, y, z) => .030 - abs(x * .8 + sin(z * 14) * .022) }), urethane = look(0xf4e9d2, { rough: .45, two: 0xe2703f, paint: (x, y, z) => .0165 - len(y, z) });
    const plate = (dy, lk, inset) => this.add('deck', [45, (i, th) => { const z = -.406 + .812 * i / 44, w = .104 * sqrt(max(4e-4, 1 - max(0, (abs(z) - .295) / .112) ** 2)) - inset, c = cos(th), x = sign(c) * abs(c) ** .5 * w; return [x, this.deck(x, z)[0] + dy - (sin(th) > 0 ? 0 : abs(sin(th)) ** .5 * .0055), z]; }], 20, lk);
    plate(-.0005, look(0x45434a, { rough: .97, fuzz: .1 }), 8e-4); plate(-.0055, wood, 0);
    for (const z of [-.2, .2]) {
      this.add('deck', loft([[z - .042, .026, .066, .082, .3], [z + .042, .026, .066, .082, .3]]), 12, METAL); this.add('deck', rod(V(0, .072, z * .94), V(0, .038, z * 1.03), .015, .012), 12, METAL); this.add('truck' + z, rod(V(-.112, .028, 0), V(.112, .028, 0), .0045), 8, METAL);
      this.add('truck' + z, turn(V(-.062, .036, 0), V(1), mm('0 1|0 10|20 13.5|62 21|104 13.5|124 10|124 1')), 12, METAL);
      for (const x of [-.092, .092]) this.add('wheel' + x + z, turn(V(-.018), V(1), mm('2 9|-1 16|0 22.5|4 26.8|10 28|26 28|32 26.8|36 22.5|37 16|34 9')), 26, urethane);
    }
    this.done();
  }
  /** deck height and slope at a point: concave across, kicked up at both ends */
  deck(x, z) { const k = max(0, abs(z) - .232); D[0] = .094 + .60 * k ** 1.35 + .85 * x * x; D[1] = sign(z) * .81 * k ** .35; return D; }
  /** a stiff sole bridges the bend of nose and tail: it rests on two points of the deck, not on one */
  contact(i, f, pos, q) { const a = this.deck(f[0], f[2] + .075)[0], b = this.deck(f[0], f[2] - .075)[0]; pos.set(f[0], (a + b) / 2 + f[1], f[2]).applyMatrix4(this.frame); q.setFromRotationMatrix(this.frame).multiply(q4().setFromAxisAngle(X1, (b - a) / .15)); }
  /** flip spins only the board about its long axis and flat turns it like a plate (plus is to the right), the feet stay in the steady frame above it. tilt leans deck and feet; the wheels stay on the road and the trucks steer */
  place(m, spin = 0, flip = 0, tilt = 0, flat = 0) {
    const K = this.kit, d = dup4(this.lean(flat ? mm4(m, my(-flat * RAD)) : m, .062, flip)); K.place('deck', this.lean(d, .05, tilt)); this.lean(m, .05, tilt);
    for (let i = 0; i < 2; i++) { const z = i ? .2 : -.2, t = mm4(mm4(d, mt(0, 0, z)), my(-sign(z) * tilt * .5 * RAD)), s = mx(spin); K.place(TRUCK[i], t); for (let j = 0; j < 2; j++) K.place(WHEEL[i * 2 + j], mm4(mm4(t, mt(j ? .092 : -.092, .028, 0)), s)); }
  }
}
const TRUCK = ['truck-0.2', 'truck0.2'], WHEEL = ['wheel-0.092-0.2', 'wheel0.092-0.2', 'wheel-0.0920.2', 'wheel0.0920.2'], dup4 = m => m4().copy(m);
/** Two meters with a round nose: long enough to walk on, short enough to turn. S of the ride is the point of water under its middle; y 0 is its bottom there */
export class Surfboard extends Ride {
  /** what each hand holds, written by the body in its own space before the pose: wrist, where the fingers point, where the palm looks */
  hold = [0, 1].map(() => ({ p: V(), d: V(0, 0, 1), n: V(0, -1, 0) }));
  constructor() {
    super(); this.add('board', [52, (i, th) => { const z = -cos(i / 51 * PI) * (i < 26 ? .995 : 1), h = this.thick(z) + .0012, c = cos(th), s = sin(th); return [sign(c) * abs(c) ** .85 * this.half(z), this.rock(z) + h + sign(s) * abs(s) ** (s > 0 ? 1 : .55) * h, z]; }], 30, look(0xf7f0e2, { rough: .22, two: 0xe8683f, paint: (x, y, z) => z - .56 + abs(x) * .9 }));
    this.add('board', loft(Array.from({ length: 26 }, (_, i) => { const z = -.94 + 1.86 * i / 25, y = this.top(0, z); return [z, .0024, y - .004, y + 8e-4]; })), 6, look(0x5b4434, { rough: .4 }));   // stringer
    this.add('board', loft(steps(-.87, -.55, 16).map(z => [z, .128 * (1 - (abs(z + .71) / .161) ** 5) ** .3, this.top(0, z) - .012, this.top(0, z) + .005 + .016 * ease((-.79 - z) / .07), .4])), 20, look(0x2c3440, { rough: .95, two: 0x4a5666, paint: (x, y, z) => .0012 - abs((abs(x) * .7 + z + 1) % .03 - .015) }));   // tail pad with grooves and a kick
    for (const [x, z] of [[0, -.81], [.135, -.66], [-.135, -.66]]) this.add('board', [7, (i, th) => { const h = i / 6; return [x * (1 + h * .27) - sin(th) * .0032 * (1 - h * .7), this.rock(z) + .004 - h * .105, z - h * .055 + cos(th) * (.058 * (1 - h) ** .55 + .002)]; }], 10, look(0x31566a, { rough: .25 }));
    this.done();
  }
  half(z) { return z > 0 ? .260 * max(0, 1 - z ** 2.5) ** .66 + .0015 : .260 * max(0, 1 - (-z) ** 3.1) ** .50 + .0015; }
  rock(z) { return z > 0 ? .150 * z ** 2.6 : .050 * (-z) ** 2.2; }
  thick(z) { return .033 * max(0, 1 - abs(z) ** 3.4) ** .5; }
  top(x, z) { const h = this.thick(z); return this.rock(z) + h + h * sqrt(max(0, 1 - (x / this.half(z)) ** 2)); }
  deck(x, z) { D[0] = this.top(x, z); D[1] = (this.top(x, z + .02) - this.top(x, z - .02)) / .04; return D; }
  grip(i, wrist, dir, palm) { const h = this.hold[i]; wrist.copy(h.p); dir.copy(h.d); palm.copy(h.n); }
  place(m, tilt = 0) { this.kit.place('board', this.lean(m, .03, tilt)); }
}

export { Kit, Ride, look, rod, loft, turn, pipe, mm, METAL, DARK, bumped, noise, edge, BONE, V, Q, M, mul, shift, rotX, rotZ, sum, curve, read, RAD, clamp, lerp, ease, bell, v3, dup, q4, m4, add, add2, add3, dif, cro, dot, mid, unit, turned, moved, qmul, qmix, qof, mm4, mt, mx, my, mz, dup4, face, X1, Y1, Z1, ONE, STILL };
