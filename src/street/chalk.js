// THE CHALK WAVE on the sidewalk past 34th Avenue. A girl draws it, every evening it is longer: one curl | four meters | past the next door | round the corner | the whole block, and a rider in an orange-red beanie.
//   const chalk = chalkWave(land); chalk.show(day)      day 0 Monday .. 4 Friday
//   girlAt(day) -> [a, d, toward]                         where she kneels, and the point she looks at [a, d]
import * as THREE from 'three/webgpu';
import {texture, uv, attribute, uniform, float, smoothstep, mix, positionWorld, step} from 'three/tsl';
import {scene} from '../shared/sky.js';
import {seeded, W} from '../shared/frame.js';
import {noi} from '../shared/noise.js';
import {LIGHT} from '../shared/device.js';
import {once} from '../shared/lean.js';
const PX = 200, ONE = 2.048, N = 9, LONG = ONE * N, HIGH = 2.56, M = 1.34, AVE = 102.95, R = 2.0, START = AVE + R, D = 9.95;      // drawn in units of M meters; the pattern repeats after nine curls
const DAYS = [[0, 1], [0, 2], [0, 5], [-3.15, 8], [-3.15, 25]].map(([a, b]) => [a * ONE, b * ONE]);
export const girlAt = day => { const x = (DAYS[day][1] + (day === 4 ? 2.0 : .4)) * M; return [START + x, D - .15, [START + x - .8, D + .1]]; };
// ---------- the drawing: sticks of chalk on a dry canvas, x along the block, up away from the road ----------
const C = {ink: '#2f6fae', blue: '#4d97d1', aqua: '#7cc9cf', white: '#f5f1e6', pink: '#ee8fae', sun: '#f7c44e', orange: '#f0803c', lilac: '#a993d6', green: '#8fc27a'};
function draw(g, w, h) {
  const r = seeded(5), X = x => x * PX, Y = y => h - y * PX, wob = k => (r() - .5) * k;
  const line = (P, color, wide, alpha = .9) => { for (let pass = 0; pass < 3; pass++) { g.strokeStyle = color; g.globalAlpha = alpha * (pass ? .55 : .85); g.lineWidth = wide * PX * (pass ? .55 : 1); g.lineCap = g.lineJoin = 'round'; g.beginPath(); const ox = wob(.012), oy = wob(.012); P.forEach(([x, y], i) => { const u = X(x + ox + wob(.006)), v = Y(y + oy + wob(.006)); i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.stroke(); } g.globalAlpha = 1; };
  const curve = (f, n = 26) => Array.from({length: n + 1}, (_, i) => f(i / n)), dot = (x, y, s, c, a = .9) => { g.fillStyle = c; g.globalAlpha = a; g.beginPath(); g.ellipse(X(x), Y(y), s * PX, s * PX * (.8 + .3 * r()), r() * 3, 0, 7); g.fill(); g.globalAlpha = 1; };
  // rubbed-in color under the lines: the flat of the stick
  for (let k = 0; k < 900; k++) { const x = r() * LONG, u = x / ONE % 1, y = .2 + r() * (.35 + .55 * Math.sin(Math.min(u / .62, 1) * 1.57)); line([[x - .16, y - .03], [x + .16, y + .05]], [C.blue, C.aqua, C.blue, C.lilac][r() * 4 | 0], r() < .5 ? .08 : .055, .17); }
  for (let i = 0; i < N; i++) {
    const x0 = i * ONE, big = [1, .8, 1.12, .88, 1.05, .78, 1.15, .92, 1][i], H = 1.18 * big, b = .30, cx = x0 + ONE * .70, cy = b + H * .66, q = H * .34;
    // the back swings up, the lip throws itself forward and rolls into a snail; three more lines follow it inside
    [[0, C.ink, .054], [.08, C.blue, .046], [.155, C.aqua, .042], [.225, C.white, .038]].forEach(([o, c, wide], k) => {
      const back = curve(t => { const e = t * t * (3 - 2 * t); return [x0 + o * .9 + t * (ONE * .70 - o * .9), b + o * .2 + (H * 1.0 - o * 1.2) * Math.pow(e, 1.25)]; }, 20);
      const snail = curve(t => { const a = 1.571 - t * (7.6 - k * .9), s = (q - o * .9) * (1 - t * .78); return [cx + Math.cos(a) * s * 1.12, cy + Math.sin(a) * s]; }, 40); line([...back, ...(q - o * .9 > .05 ? snail : [])], c, wide);
      if (k < 3) line(curve(t => { const e = t * t; return [cx - q * (.55 - o) + t * (ONE * .62), b + o * .35 + (H * .30 - o * .4) * (1 - t) ** 2.2 + .0 * e]; }, 16), c, wide * .9, .8); });
    for (let k = 0; k < 15; k++) { const a = 1.9 - k * .21 + wob(.2), s = q * (1.12 + .32 * r()); dot(cx + Math.cos(a) * s * 1.12, cy + Math.sin(a) * s, .014 + .022 * r(), r() < .8 ? C.white : C.pink, .92); }     // foam flies off the lip
    for (let k = 0; k < 6; k++) { const t = .22 + k * .11, x = x0 + t * ONE * .7, y = b + H * Math.pow(t * t * (3 - 2 * t), 1.25); line([[x + .05, y - .06], [x + .16, y - .20 - .04 * k]], C.white, .018, .6); }
  }
  for (const [o, c, wide] of [[.20, C.ink, .048], [.12, C.blue, .044], [.04, C.aqua, .038]]) line(curve(t => [t * LONG, o + .025 * Math.sin(t * LONG / ONE * 6.2832 + o * 20)], 220), c, wide, .85);
  const star = (x, y, s, c) => { for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .3; line([[x, y], [x + Math.cos(a) * s, y + Math.sin(a) * s]], c, .026); } }, bird = (x, y, s) => line([[x - s, y + s * .25], [x - s * .45, y + s * .5], [x, y], [x + s * .5, y + s * .55], [x + s, y + s * .2]], C.white, .022);
  const sun = (x, y, s) => { line(curve(t => { const a = t * 18.8, q = s * t; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }, 70), C.sun, .045); for (let k = 0; k < 11; k++) { const a = k * .571; line([[x + Math.cos(a) * s * 1.25, y + Math.sin(a) * s * 1.25], [x + Math.cos(a) * s * (1.6 + .2 * r()), y + Math.sin(a) * s * (1.6 + .2 * r())]], k % 2 ? C.orange : C.sun, .034); } };
  const fish = (x, y, s, c) => { line(curve(t => [x + Math.cos(t * 6.283) * s, y + Math.sin(t * 6.283) * s * .42], 22), c, .026); line([[x - s, y], [x - s * 1.5, y + s * .35], [x - s * 1.5, y - s * .35], [x - s, y]], c, .026); dot(x + s * .55, y + s * .1, .014, C.white); };
  const cloud = (x, y, s) => line(curve(t => { const a = 3.14 * (1 - t) , k = Math.abs(Math.sin(t * 9.42)); return [x + Math.cos(a) * s, y + Math.sin(a) * s * .25 + k * s * .24]; }, 40), C.pink, .032);
  const boat = (x, y, s) => { line([[x - s, y + s * .2], [x - s * .7, y - s * .15], [x + s * .7, y - s * .15], [x + s, y + s * .2], [x - s, y + s * .2]], C.orange, .028); line([[x, y + s * .2], [x, y + s * 1.3], [x + s * .75, y + s * .4], [x, y + s * .4]], C.white, .026); };
  const heart = (x, y, s) => line(curve(t => { const a = t * 6.283; return [x + s * .062 * 16 * Math.sin(a) ** 3, y + s * .062 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }, 30), C.pink, .030);
  bird(1.62, 1.98, .14); bird(2.02, 2.18, .10); star(2.42, 1.86, .10, C.sun); sun(4.62, 2.02, .24); cloud(6.3, 2.06, .34); fish(8.05, 1.98, .20, C.orange); fish(8.62, 2.2, .13, C.pink); boat(10.35, 1.92, .22); bird(11.4, 2.2, .12); star(12.5, 1.78, .12, C.pink); star(13.0, 2.2, .08, C.sun); cloud(14.3, 2.12, .30); sun(16.05, 2.06, .20); heart(17.4, 2.02, .13); fish(17.95, 2.26, .12, C.green);
  // the small rider at the end: beside the pattern, 1.6 x 2.56 m of its own
  { const o = LONG + .14, L = (P, c, wide = .05, a = .95) => line(P.map(([x, y]) => [o + x, y]), c, wide, a); line([[o + .02, .62], [o + .30, .55], [o + .78, .64], [o + 1.14, .80]], C.sun, .075); L([[.34, .60], [.40, .80], [.30, .98]], C.ink, .075); L([[.74, .66], [.62, .86], [.46, .98]], C.ink, .075); L([[.34, .98], [.44, 1.34]], C.white, .15); L([[.42, 1.30], [.72, 1.22], [.96, 1.36]], C.white, .055); L([[.40, 1.30], [.14, 1.24], [-.02, 1.40]], C.white, .055); dot(o + .50, 1.54, .10, '#c98d68'); L(curve(t => { const a = 3.3 - t * 3.5; return [.50 + Math.cos(a) * .10, 1.575 + Math.sin(a) * .10]; }, 12), '#ee5328', .075); L([[.42, 1.60], [.58, 1.61]], '#ee5328', .08); dot(o + .50, 1.70, .035, '#ee5328'); for (let k = 0; k < 12; k++) dot(o + .02 + wob(.2), .66 + k * .06 * r(), .016 + .012 * r(), C.white); }
}
export function chalkWave(land) {
  const w = 4096, h = PX * HIGH, cv = document.createElement('canvas'), half = LIGHT ? .5 : 1; cv.width = w * half; cv.height = h * half; { const g = cv.getContext('2d'); g.scale(half, half); draw(g, w, h); g.setTransform(1, 0, 0, 1, 0, 0); }
  { const g = cv.getContext('2d'), I = g.getImageData(0, 0, cv.width, cv.height), p = I.data; g.clearRect(0, 0, w, h); for (let i = 0; i < p.length; i += 4) if (!p[i + 3]) { p[i] = 178; p[i + 1] = 190; p[i + 2] = 196; } g.putImageData(I, 0, 0); }
  const t = once(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.premultiplyAlpha = false;
  // the path: down 34th Avenue's sidewalk, around the corner, along Kirkham. x = 0 where Kirkham's part begins
  const arc = R * Math.PI / 2, at = x => x >= 0 ? [START + x, D, 0, 1] : x > -arc ? (q => [START - Math.sin(q) * R, D + R - Math.cos(q) * R, Math.sin(q), Math.cos(q)])(-x / R) : [AVE, D + R + (-x - arc), 1, 0];
  const p = [], q = [], u = [], ix = [], FINE = 96, ROWS = 12, cell = LONG / FINE, x0 = Math.ceil(DAYS[4][0] / cell) * cell, put = (x, y, U) => { const [a, d, na, nd] = at(x * M), k = (y * HIGH - HIGH / 2) * M, len = Math.hypot(na, nd) || 1, A = a + na / len * k, B = d + nd / len * k; p.push(...W(A, B, land.ground(A, B) + .014)); q.push(x, y); u.push(U, y); };
  const strip = (from, to, U0, U1, n) => { for (let j = 0; j < ROWS; j++) { const k = p.length / 3; put(from, j / ROWS, U0); put(to, j / ROWS, U1); put(to, (j + 1) / ROWS, U1); put(from, (j + 1) / ROWS, U0); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } };
  for (let i = Math.round(x0 / cell); i * cell < DAYS[4][1] - .01; i++) { const m = ((i % FINE) + FINE) % FINE; strip(i * cell, (i + 1) * cell, m / FINE * LONG * PX / w, (m + 1) / FINE * LONG * PX / w); }
  { const e = DAYS[4][1] + .1; for (let i = 0; i < 4; i++) strip(e + i * .4, e + (i + 1) * .4, (LONG + i * .4) * PX / w, (LONG + (i + 1) * .4) * PX / w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); { const a = g.index.array, P = g.attributes.position.array, i = a[0] * 3, j = a[1] * 3, k = a[2] * 3; if ((P[j + 2] - P[i + 2]) * (P[k] - P[i]) - (P[j] - P[i]) * (P[k + 2] - P[i + 2]) < 0) for (let n = 0; n < a.length; n += 3) [a[n + 1], a[n + 2]] = [a[n + 2], a[n + 1]]; } g.computeBoundingSphere();
  const span = uniform(new THREE.Vector2(...DAYS[0])), last = uniform(0), Q = attribute('q', 'vec2'), T = texture(t, uv()), fine = noi(positionWorld.xz.mul(5.3)).g, grain = noi(positionWorld.xz.mul(1.7).add(.31)), worn = noi(positionWorld.xz.mul(.13)).r;
  const m = new THREE.MeshStandardNodeMaterial({transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4}); m.colorNode = T.rgb.mul(1.18);
  const tip = smoothstep(span.x.sub(.02), span.x.add(.10), Q.x).mul(smoothstep(span.y.add(.06), span.y.sub(.06), Q.x)).max(step(DAYS[4][1] + .05, Q.x).mul(last));
  m.opacityNode = smoothstep(.10, .62, T.a.mul(.95).add(fine.sub(.5).mul(.8)).add(grain.g.sub(.5).mul(.4))).mul(T.a.mul(1.3).min(1)).mul(mix(float(.86), float(1), worn)).mul(tip);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'chalk wave'; mesh.receiveShadow = true; mesh.userData = {max: 170, noAO: true}; mesh.renderOrder = 1; scene.add(mesh);
  return {mesh, show(day) { span.value.set(...DAYS[day]); last.value = day === 4 ? 1 : 0; }};
}
