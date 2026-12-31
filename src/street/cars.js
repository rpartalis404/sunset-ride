// THE CARS: the parked ones the rules know (they stand where the course says), more around the corners, and what everybody needs who shows a car (src/folk/fleet.js, src/park/crossings.js).
// The shapes come from carbody.js: near (inside 24 m, windows one looks through), middle (to 130 m), and from here a plain stand-in for all that is further off. The same stand-in throws every shadow.
//   carParts()                 the shapes as geometries, made once: [{near, glass, middle}, ...] in the order of KINDS: 0 hatchback, 1 station wagon, 2 surfer's van
//   carLook({ahead, head, tail})   the two materials: {solid, glass}. ahead: where the car points in the world (x, z), head and tail: how bright its lamps burn
//   carCrowd({...})            many standing cars; update(camera position, camera) before every picture
//   cars.touch(o, hard, q, u)  somebody lands on a parked car: it dips on its springs, leans to that side and rocks for a second. o: its row in course.things, hard: meters a second he came down with, q: -1 on its edge toward the street's left, 1 right (left out: the side of the road), u: meters ahead of its middle.  cars.low: how much lower the edge of its roof is at this moment (meters, 0 or less), for whoever stands on it.  The same function hangs on the course: course.touch
import * as THREE from 'three/webgpu';
import {attribute, varying, float, vec2, vec3, texture, positionLocal, positionWorld, cameraPosition, normalWorld, frontFacing, mix, select, smoothstep, clamp, abs, min, max, dot, length, normalize, pow, sin, fract, floor, step, reflect, fwidth, atan, uniform} from 'three/tsl';
import {rnd, W, D3, N3} from '../shared/base.js';
import {Kit, bx, frame} from '../shared/kit.js';
import {picture} from '../shared/picture.js';
import {Crowd} from '../shared/crowd.js';
import {noi} from '../shared/noise.js';
import {skyNow, dayC, fogU} from '../shared/sky.js';
import {JUDAH, A43, RA, NINETEENTH} from '../world/land.js';
import {stalls} from '../shore/highway.js';
import {carShapes, drawLines, LINES, SHEET, SIZE, TAG, PLATES} from './carbody.js';
import {CAR_LINE} from '../rules/cartop.js';
import {LIGHT} from '../shared/device.js';
import {once} from '../shared/lean.js';
export {LAMPS} from './carbody.js';
export const PAINT = [0xdedbd4, 0x3d4348, 0x9aa1a5, 0x7b2f2b, 0x35526d, 0x75856f, 0xc3beb2, 0x262b30, 0xb3bec2, 0xe6e2d8, 0x5d7f8c, 0xa98f6c, 0xcfd2d0, 0x51585c];
const ALIKE = [0, 1, 2, 3, 4, 5, 0, 1, 2, 0, 6, 7, 0, 1], VANS = [5, 10, 4, 3, 11, 10];   // which colors look alike from a few meters; the colors of the vans under their cream roof

/* ---------- the shapes as geometries ---------- */
let parts = null, lineT = null;
/** thirty-two invented license plates, written into the fourth channel of the picture of lines, which nothing else uses: 255 is bare metal, 0 is ink. California never gave out a number that begins with a zero, so none of them belongs to anybody */
const NUMBERS = '0FOG415 0SUN204 0WAV637 0GUM318 0KEL026 0DUN753 0SEA491 0TAN862 0ELM075 0PIN540 0OAK129 0GUL386 0RYE714 0BAY953 0FIR268 0LUP601 0MOS847 0OWL172 0DEW439 0IVY590 0REE365 0PEL718 0ASH054 0FIN923 0TID286 0SKY147 0FER670 0HIL835 0CLO512 0MAP389 0JAY956 0ROW241'.split(' ');
function drawPlates(D) {
  if (typeof document === 'undefined') return D; const {w, h, across, rows} = PLATES, c = document.createElement('canvas'); c.width = w * across; c.height = h * rows; const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = g.strokeStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < across * rows; i++) { const x = (i % across) * w, y = Math.floor(i / across) * h; g.font = 'italic 600 13px "Snell Roundhand","Brush Script MT",Georgia,serif'; g.fillText('California', x + w / 2, y + 10, 62); g.font = '700 39px "Arial Narrow","Helvetica Neue",Arial,sans-serif'; g.fillText(NUMBERS[i % NUMBERS.length], x + w / 2, y + 36, w - 14); g.font = '600 8px Arial,sans-serif'; g.fillText('OUTER SUNSET', x + w / 2, y + 58, 60); for (const [a, b] of [[12, 9], [w - 12, 9], [12, h - 7], [w - 12, h - 7]]) { g.beginPath(); g.arc(x + a, y + b, 2, 0, 7); g.fill(); } }
  const P = g.getImageData(0, 0, c.width, c.height).data; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) D[(y * SHEET.wide + x) * 4 + 3] = P[(y * c.width + x) * 4]; return D;
}
/** where on that sheet a car's own plate lies: one of the thirty-two, picked by a number that stays with the car */
const plateAt = seed => { const i = floor(fract(seed).mul(PLATES.across * PLATES.rows - .01)), row = floor(i.div(PLATES.across)); return varying(vec2(i.sub(row.mul(PLATES.across)).mul(PLATES.w / SHEET.wide), row.mul(PLATES.h / SHEET.high))); };
/** what is written on it: blue figures, a red name above. px: how many meters of car lie in one point of the picture */
const inkOf = (sign, a, t, c, px) => mix(c, mix(vec3(.016, .030, .130), vec3(.360, .022, .018), step(.72, t)), sign.mul(a.oneMinus()).mul(smoothstep(.0085, .0035, px).mul(.85).add(.15)));
/** pieces of four corners as triangles, all numbers of a corner side by side in one buffer */
const solidOf = (...lists) => {
  const n = lists.reduce((s, a) => s + a.length, 0), all = new Float32Array(n); let o = 0; for (const a of lists) { all.set(a, o); o += a.length; }
  const g = new THREE.BufferGeometry(), b = new THREE.InterleavedBuffer(all, SIZE), q = n / SIZE / 4, index = new (q * 4 < 65536 ? Uint16Array : Uint32Array)(q * 6); for (let i = 0; i < q; i++) index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  for (const [name, size, at] of [['position', 3, 0], ['normal', 3, 3], ['tone', 4, 6], ['surf', 4, 10], ['drawn', 4, 14]]) g.setAttribute(name, new THREE.InterleavedBufferAttribute(b, size, at)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g;
};
export function carParts() { return parts ??= carShapes().map(s => ({near: solidOf(s.near.solid), glass: solidOf(s.near.glass), middle: solidOf(s.middle.solid, s.middle.glass)})); }

/* ---------- the two materials ---------- */
/** what paint, chrome and glass mirror: the road, the row of houses across the street, the sky of this moment */
const around = (R, ahead, soft) => { const flat = length(R.xz).max(1e-4), e = R.y.div(flat), along = dot(R.xz, ahead).div(flat), roof = float(1).sub(along.mul(along)).max(0).mul(.40).add(.02), day = dayC.mul(.5).add(.05); return mix(mix(day.mul(vec3(.20, .185, .20)), day.mul(vec3(.38, .32, .30)), smoothstep(-.16, .02, e)), skyNow(normalize(vec3(R.x, max(R.y, .012), R.z))), smoothstep(roof.sub(soft), roof.add(soft), e)); };
/** the light version: one short program. Paint with the gaps of its doors, wheels with five openings, lamps; what is smooth mirrors the sky by itself (easylight.js). Panes one looks through and the patch below a car are plain and dark */
function shortLook(head, tail, plate) {
  const tone = varying(attribute('tone', 'vec4')), surf = varying(attribute('surf', 'vec4')), drawn = varying(attribute('drawn', 'vec4')), paint = varying(attribute('paintColor', 'vec3')), on = varying(vec2(head, tail)), code = tone.w.add(.02), tag = floor(code).toVar(), is = k => step(abs(tag.sub(k)), .4);
  const solid = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide, metalness: 0}), px = length(fwidth(varying(attribute('position', 'vec3')))), sign = is(TAG.sign), t = texture(lineT, drawn.xy.add(plateAt(plate).mul(sign))).toVar(), q = abs(t.rgb.sub(.50196)).toVar(), gap = smoothstep(px.mul(.7).add(.0030), .0012, min(min(q.r, q.g), q.b).mul(SHEET.reach * 2.008)).mul(clamp(float(.0050).div(px), 0, 1)).mul(sign.oneMinus()), r = length(drawn.zw).toVar(), hole = step(9.5, tag).mul(step(tag, 12.5)).mul(step(abs(r.sub(.120)), .052)).mul(step(.15, sin(atan(drawn.w, drawn.z).mul(5))));
  solid.colorNode = inkOf(sign, t.a, drawn.w, mix(tone.rgb, paint, fract(code).sub(.02).mul(2).clamp(0, 1)).mul(gap.mul(.92).oneMinus()).mul(hole.mul(.94).oneMinus()), px); solid.roughnessNode = surf.x.add(gap).add(hole).clamp(.12, 1);
  solid.emissiveNode = is(TAG.tail).mul(on.y).mul(vec3(2.2, .14, .04)).add(is(TAG.bowl).mul(on.x).mul(vec3(2.4, 2.0, 1.5)));
  const glass = new THREE.MeshBasicNodeMaterial({side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, forceSinglePass: true}), u = drawn.zw.mul(2).sub(1), isShade = is(TAG.shade); glass.colorNode = mix(vec3(.05, .045, .05), vec3(0), isShade); glass.opacityNode = isShade.mul(smoothstep(1, .22, abs(u.x))).mul(smoothstep(1, .52, abs(u.y))).mul(fogU.mul(-.45).add(.76)).add(is(TAG.pane).mul(.66)).add(is(TAG.lens).mul(.24));
  const flat = step(abs(floor(attribute('tone', 'vec4').w.add(.02)).sub(TAG.shade)), .4); glass.userData.lay = P => { const t = cameraPosition.sub(P), l = length(t).max(.1); return P.add(t.div(l).mul(l.mul(.004).add(.02).min(.3)).mul(flat)); }; glass.positionNode = glass.userData.lay(positionLocal); return {solid, glass};
}
export function carLook({ahead = attribute('ahead', 'vec2'), head = float(0), tail = float(0), plate = dot(attribute('paintColor', 'vec3'), vec3(31.7, 57.3, 91.1))} = {}) {
  if (!lineT) { lineT = new THREE.DataTexture(drawPlates(drawLines(LINES)), SHEET.wide, SHEET.high); lineT.minFilter = lineT.magFilter = THREE.LinearFilter; lineT.generateMipmaps = false; lineT.needsUpdate = true; once(lineT); }
  if (LIGHT) return shortLook(head, tail, plate);
  const tone = varying(attribute('tone', 'vec4')), surf = varying(attribute('surf', 'vec4')), drawn = varying(attribute('drawn', 'vec4')), p = varying(attribute('position', 'vec3')), paint = varying(attribute('paintColor', 'vec3')), way = varying(ahead), on = varying(vec2(head, tail)), code = tone.w.add(.02), tag = floor(code), own = fract(code).sub(.02).mul(2).clamp(0, 1), is = k => step(abs(tag.sub(k)), .4);
  const e = cameraPosition.sub(positionWorld), far = length(e), V = e.div(far), N = normalWorld, nv = abs(dot(N, V)), graze = pow(float(1).sub(nv).clamp(0, 1), 5), R = reflect(V.negate(), N);
  // ---- everything one cannot see through
  const solid = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide, metalness: 0}); {
    const seed = paint.x.mul(37).add(paint.z.mul(71)), n = noi(vec2(p.z.mul(.55).add(p.x.mul(.35)).add(seed), p.y.mul(.8).add(seed))), px = length(fwidth(p));   // px: how many meters of car lie in one point of the picture
    // the gaps of the doors, drawn from the picture of distances
    const sign = is(TAG.sign), q = texture(lineT, drawn.xy.add(plateAt(plate).mul(sign))).toVar(), d = min(min(abs(q.r.sub(.50196)), abs(q.g.sub(.50196))), abs(q.b.sub(.50196))).mul(SHEET.reach * 2.008), plain = sign.oneMinus(), gap = smoothstep(px.mul(.7).add(.0030), .0012, d).mul(clamp(float(.0050).div(px), 0, 1)).mul(plain), dim = smoothstep(.022, 0, d).mul(.22).mul(plain);
    // paint grows dull: dust along the sills, bleached on top, fine salt everywhere
    const isPaint = is(TAG.paint), low = smoothstep(.60, .22, p.y.add(n.r.sub(.5).mul(.30))), dust = isPaint.mul(low.mul(.46).add(n.g.sub(.45).max(0).mul(.22))), top = isPaint.mul(smoothstep(.62, .96, N.y)); let c = mix(tone.rgb, paint, own).toVar(); const gray = dot(c, vec3(.3, .5, .2));
    c = mix(c, mix(c, vec3(gray), .35).mul(1.10), top); c = mix(c, vec3(.150, .130, .112), dust); c = c.mul(float(1).sub(dim)).mul(float(1).sub(gap.mul(.94))); c = inkOf(sign, q.a, drawn.w, c, px);
    // ribs of the lamps, bars of the grille
    const fine = (size, x) => sin(x.mul(6.2832 / size)).mul(smoothstep(size * .6, size * .22, px)), lampy = is(TAG.tail).add(is(TAG.blink)), rib = fine(.0105, p.y), bars = is(TAG.grille); c = c.mul(mix(1, rib.mul(.32).add(.86), lampy)); c = c.add(bars.mul(smoothstep(.1, .8, fine(.0215, p.y))).mul(.26));
    // the disc of a wheel: 10 with round holes, 11 a smooth cap, 12 five spokes. drawn.zw is the place on it in meters
    const s = drawn.zw, r = length(s), a = atan(s.y, s.x).div(6.2832), arc = k => abs(fract(a.mul(k)).sub(.5)).mul(6.2832 / k).mul(r), soft = px.add(.0012), cut = (x) => smoothstep(soft.negate(), soft, x), holes = cut(float(.0205).sub(length(vec2(arc(10), r.sub(.150))))), spokes = cut(min(min(r.mul(.6283).sub(.017).sub(arc(5)), r.sub(.070)), float(.174).sub(r))), hub = cut(float(.058).sub(r)), ring = smoothstep(.006, .001, abs(r.sub(.062))).add(smoothstep(.007, .001, abs(r.sub(.182)))).mul(.35), wheel = step(9.5, tag).mul(step(tag, 12.5)), open = is(10).mul(holes).add(is(12).mul(spokes)).mul(wheel);
    c = c.mul(float(1).sub(ring.mul(wheel))).mul(float(1).sub(open.mul(.96))); c = c.mul(mix(1, .82, wheel.mul(is(10)).mul(hub.oneMinus()))); c = c.add(is(TAG.tire).mul(smoothstep(.004, .001, abs(r.sub(.232)))).mul(.014));
    const inner = frontFacing, shut = float(1).sub(gap).mul(float(1).sub(open)), g = surf.z.mul(shut).mul(float(1).sub(dust.mul(.75))), f = surf.y, F = f.add(float(1).sub(f).mul(graze)), low2 = smoothstep(-.10, .75, p.y).mul(.5).add(.5);
    solid.colorNode = select(inner, c, vec3(.060, .056, .054)); solid.roughnessNode = surf.x.add(dust.mul(.45)).add(open).clamp(.12, 1); solid.aoNode = select(inner, fract(surf.w).mul(2).mul(low2).mul(float(1).sub(open.mul(.8))), .30);
    const glow = is(TAG.tail).mul(smoothstep(.12, .03, tone.g)).mul(on.y).mul(rib.mul(.25).add(.85)).mul(vec3(2.6, .16, .05)).add(is(TAG.bowl).mul(on.x).mul(vec3(2.4, 2.0, 1.5)));
    solid.emissiveNode = select(inner, around(R, way, surf.x.mul(.16)).mul(F).mul(g), vec3(0)).add(glow);
  }
  // ---- windows, the ribbed glass of the lamps, and the soft dark patch on the road below a car
  const glass = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide, transparent: true, depthWrite: false, metalness: 0, roughness: .14}); {
    const isPane = is(TAG.pane), isLens = is(TAG.lens), isShade = is(TAG.shade), s = drawn.zw, edge = isPane.mul(smoothstep(.06, 0, min(min(s.x, s.x.oneMinus()), min(s.y, s.y.oneMinus())))), F = graze.mul(.94).add(.06), closed = smoothstep(10, 23, far), haze = pow(float(1).sub(nv), 3);
    const cover = mix(haze.mul(.34).add(.34), 1, closed), flute = sin(s.x.mul(6.2832 * 16)).mul(.5).add(.5), lens = flute.mul(.18).add(.16).add(haze.mul(.3)), u = s.mul(2).sub(1), spread = smoothstep(1, .22, abs(u.x)).mul(smoothstep(1, .52, abs(u.y))).mul(fogU.mul(-.30).add(.76)),   /* in the fog the light comes from the whole sky and reaches under a car */
      A = isPane.mul(cover).add(isLens.mul(lens)).add(isShade.mul(spread)).clamp(.02, 1);
    glass.colorNode = mix(vec3(.012, .014, .015), vec3(.55, .55, .53), isLens).mul(isShade.oneMinus()).mul(edge.mul(.5).oneMinus()); glass.opacityNode = A; glass.roughnessNode = mix(float(.14), 1, isShade); glass.metalnessNode = isShade;   /* the patch is dull and black: smooth as glass it mirrored the bright west, a white patch under every car in the shade */
    glass.emissiveNode = around(R, way, float(.03)).mul(F).mul(isShade.oneMinus()).div(A).add(isLens.mul(on.x).mul(vec3(2.4, 2.0, 1.5)).mul(flute.mul(.4).add(.8)));
    // the patch lies on the road: drawn a little nearer to the eye, so that no bump of the asphalt comes through
    const flat = step(abs(floor(attribute('tone', 'vec4').w.add(.02)).sub(TAG.shade)), .4); glass.userData.lay = P => { const t = cameraPosition.sub(P), l = length(t).max(.1); return P.add(t.div(l).mul(l.mul(.004).add(.02).min(.3)).mul(flat)); }; glass.positionNode = glass.userData.lay(positionLocal);
  }
  return {solid, glass};
}

/* ---------- the stand-in: a few boxes for each body in one geometry. Every car shows the ones of its own kind and folds the rest away ---------- */
//           skin: half width, back, front, height of bonnet and tail | house: foot back and front, half width, roof back and front, half width, height | cream upper part
const FULL = LIGHT ? 90 : 130;   // up to here every car has its whole shape
const PLAIN = [[.80, -1.88, 1.88, .70, .93, -1.80, .98, .73, -1.28, .16, .56, 1.38, 0], [.83, -2.18, 2.18, .76, .89, -2.14, .80, .78, -1.98, .22, .64, 1.42, 0], [.85, -2.10, 2.06, 1.0, 1.05, -2.06, 1.95, .80, -1.96, 1.46, .70, 1.78, 1]];
function standIn() {
  const L = new Kit(), who = [], o = frame([0, 0, 0], [1, 0, 0], [0, 0, 1]), P = o.P, w1 = [1, 1, 1], gl = [.05, .055, .065], cream = [.66, .60, .49];
  PLAIN.forEach(([x, z0, z1, hf, hb, a0, a1, xa, b0, b1, xb, y1, two], k) => {
    const mark = (own = 1) => { while (who.length < L.p.length / 3) who.push(k + own * .5); }, top = two ? cream : w1; const y0 = hb - .02, q = (...a) => L.quad(...a);
    q(P(-x, .28, z1), P(x, .28, z1), P(x, hf, z1), P(-x, hf, z1), w1); q(P(x, .28, z0), P(-x, .28, z0), P(-x, hb, z0), P(x, hb, z0), w1); for (const s of [1, -1]) { const a = P(s * x, .28, z1), b = P(s * x, .28, z0), c = P(s * x, hb, z0), d = P(s * x, hb, a1), e = P(s * x, hf, z1); if (s > 0) { q(a, b, c, d, w1); q(a, d, e, e, w1); } else { q(b, a, d, c, w1); q(d, a, e, e, w1); } } q(P(-x, hf, z1), P(x, hf, z1), P(x, hb, a1), P(-x, hb, a1), w1); q(P(-x, hb, a0 + .01), P(x, hb, a0 + .01), P(x, hb, z0), P(-x, hb, z0), w1); mark();
    for (const z of k === 0 ? [1.235, -1.245] : k === 1 ? [1.44, -1.24] : [1.26, -1.17]) for (const s of [-x - .01, x - .17]) bx(L, o, s, s + .18, .02, .56, z - .24, z + .24, [.02, .02, .02]); mark(0);
    // the house: walls in the color of the body (the van's in cream), the panes a finger's breadth before them, so that from afar it has posts and a frame like the real one
    const c = (s, z, h) => P(s * (h ? xb : xa), h ? y1 : y0, z), own = two ? 0 : 1, wall = (A, B, C, D, panes) => { q(A, B, C, D, top); mark(own); const n = [0, 1, 2].map(i => (B[(i + 1) % 3] - A[(i + 1) % 3]) * (D[(i + 2) % 3] - A[(i + 2) % 3]) - (B[(i + 2) % 3] - A[(i + 2) % 3]) * (D[(i + 1) % 3] - A[(i + 1) % 3])), l = Math.hypot(...n), at = (u, v) => [0, 1, 2].map(i => (A[i] * (1 - u) + B[i] * u) * (1 - v) + (D[i] * (1 - u) + C[i] * u) * v + n[i] / l * .015); for (const [u0, u1] of panes) q(at(u0, .12), at(u1, .12), at(u1, .90), at(u0, .90), gl); mark(.5); };
    const side = [[[.05, .47], [.52, .95]], [[.04, .33], [.36, .62], [.65, .95]], [[.04, .30], [.34, .62], [.66, .95]]][k], back = side.map(([a, b]) => [1 - b, 1 - a]);
    wall(c(-1, a1, 0), c(1, a1, 0), c(1, b1, 1), c(-1, b1, 1), [[.05, .95]]); wall(c(1, a0, 0), c(-1, a0, 0), c(-1, b0, 1), c(1, b0, 1), [[.08, .92]]); wall(c(1, a1, 0), c(1, a0, 0), c(1, b0, 1), c(1, b1, 1), side); wall(c(-1, a0, 0), c(-1, a1, 0), c(-1, b1, 1), c(-1, b0, 1), back); q(c(-1, b1, 1), c(1, b1, 1), c(1, b0, 1), c(-1, b0, 1), top); mark(own);
    for (const s of [1, -1]) { bx(L, o, s * x * .8 - .10, s * x * .8 + .10, .62, .76, z0 - .02, z0 + .05, [.30, .012, .010]); bx(L, o, s * x * .74 - .10, s * x * .74 + .10, .58, .69, z1 - .05, z1 + .02, [.5, .5, .5]); } if (two) bx(L, o, -.27, .27, y1 + .06, y1 + .12, -1.70, 1.15, [.50, .42, .27]); mark(0); });
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', L.p, 3], ['normal', L.n, 3], ['color', L.c, 3], ['who', who, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(L.i); return g;
}
let plain = null;
/** the stand-in with its material: the kind of a car rides along as the attribute `kind` */
export function carPlain() {
  if (plain) return plain; const m = new THREE.MeshStandardNodeMaterial({roughness: .35, metalness: .1}), who = attribute('who', 'float'), part = varying(fract(who)), own = step(.4, part), pane = step(.15, part).mul(own.oneMinus()), V = normalize(cameraPosition.sub(positionWorld)), R = reflect(V.negate(), normalWorld), F = pow(float(1).sub(abs(dot(normalWorld, V))).clamp(0, 1), 5).mul(.94).add(.06); m.colorNode = varying(attribute('color', 'vec3')).mul(mix(vec3(1), varying(attribute('paintColor', 'vec3')), own)); m.emissiveNode = around(R, varying(attribute('ahead', 'vec2')), float(.10)).mul(F).mul(pane.mul(.75).add(.25));   // the panes mirror what the near ones mirror
   m.positionNode = select(abs(floor(who).sub(attribute('kind', 'float'))).lessThan(.5), positionLocal, vec3(0, -9000, 0)); return plain = {geometry: standIn(), material: m};
}
/** the light version draws the stand-ins with the same program as the real cars: their corners carry the same numbers. One shape for each kind */
let blocks = null; const plainKinds = () => blocks ??= [0, 1, 2].map(k => { const g = standIn(), {position: P, normal: N, color: C, who: H} = g.attributes, o = []; for (let i = 0; i < P.count; i++) { const w = H.getX(i), f = w - Math.floor(w); if (Math.floor(w) !== k) continue; o.push(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), C.getX(i), C.getY(i), C.getZ(i), f > .4 ? TAG.paint + .49 : TAG.plain, f > .4 ? .34 : f > .1 ? .14 : .7, .04, 0, .5, 1000.5 / SHEET.wide, 790.5 / SHEET.high, 0, 0); } return solidOf(new Float32Array(o)); });
/** the dark patch below a car, drawn by the glass */
const patch = () => { const o = [], x = 1.14, z = 2.60; for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) o.push(a * x, .012, b * z, 0, 1, 0, 0, 0, 0, TAG.shade, 1, 0, 0, .5, 1000.5 / SHEET.wide, 790.5 / SHEET.high, (a + 1) / 2, (b + 1) / 2); return solidOf(new Float32Array(o)); };

/* ---------- the one car that gives way under a landing: its place and its axes go to the chip once, the three movements (down, lean, nod) only while it rocks. The wheels stay on the road ---------- */
const clampTo = v => v < 0 ? 0 : v > 1 ? 1 : v;
const vec = (x = 0, y = 0, z = 0) => uniform(new THREE.Vector3(x, y, z)), hit = {at: vec(0, -9e3, 0), X: vec(1), Y: vec(0, 1), Z: vec(0, 0, 1), move: vec()};
const rocked = P => { const r = P.sub(hit.at), x = dot(r, hit.X), y = dot(r, hit.Y), z = dot(r, hit.Z), body = step(attribute('surf', 'vec4').w, .99).mul(step(attribute('tone', 'vec4').w, TAG.shade - .5).add(step(TAG.shade + .5, attribute('tone', 'vec4').w))), mine = step(abs(x), 1.2).mul(step(abs(z), 2.6)).mul(step(abs(y), 2.4)).mul(body), h = y.sub(.35), m = hit.move; return P.add(hit.Y.mul(m.x.add(x.mul(m.y)).add(z.mul(m.z))).sub(hit.X.mul(h.mul(m.y))).sub(hit.Z.mul(h.mul(m.z))).mul(mine)); };
/** the springs: three swinging numbers, each with its speed. m: the places of all cars, of: which row of course.things each one is */
function springs(crowd, m, of) {
  const v = new THREE.Vector3(), x = hit.move.value, SPRING = 118, DAMP = 6.6; let on = false, t = 0, edge = 0;   // 1.7 swings a second, still after one
  crowd.low = 0; crowd.touch = (o, hard = 3, q = 0, u = 0) => {
    const i = of.get(o); if (i === undefined) return false; const e = i * 16, new1 = Math.abs(hit.at.value.x - m[e + 12]) + Math.abs(hit.at.value.z - m[e + 14]) > .5; if (new1) { hit.X.value.fromArray(m, e); hit.Y.value.fromArray(m, e + 4); hit.Z.value.fromArray(m, e + 8); hit.at.value.fromArray(m, e + 12); x.set(0, 0, 0); v.set(0, 0, 0); }
    const side = o.kind === 'double' && q > 0 ? -1 : 1, k = Math.min(7, Math.max(.5, hard)); edge = side * CAR_LINE[o.body ?? 0].w; v.x -= .16 * k; v.y -= .15 * k * side; v.z -= .035 * k * Math.max(-1.5, Math.min(1.5, u)); on = true; return true; };   // the side of the road is the left side of every parked car
  return now => { const dt = Math.min(.05, Math.max(0, now - t)); t = now; if (!on) return; for (let n = Math.ceil(dt / .008), h = dt / (n || 1); n > 0; n--) { v.addScaledVector(x, -SPRING * h).multiplyScalar(1 - DAMP * h); x.addScaledVector(v, h); } if (x.lengthSq() < 1e-7 && v.lengthSq() < 1e-5) { x.set(0, 0, 0); v.set(0, 0, 0); on = false; } crowd.low = Math.min(0, x.x + x.y * edge); };
}

/** many standing cars. m: 16 numbers each, family: which kind, paint: 3 numbers each. lights: how bright the head lamps burn. shadow: do they throw one */
export function carCrowd({name, m, family, paint, lights = float(0), shadow = true, far = LIGHT ? 300 : 520, back = 12, gives = false}) {
  const n = m.length / 16, ahead = new Float32Array(n * 2), kind = Float32Array.from(family); for (let i = 0; i < n; i++) { const l = (Math.hypot(m[i * 16 + 8], m[i * 16 + 10]) || 1) / (1 + (i * 13 + 5) % 32 * .0004); ahead[i * 2] = m[i * 16 + 8] / l; ahead[i * 2 + 1] = m[i * 16 + 10] / l; }   // a hair longer than 1: how much says which license plate it wears, so that no two cars in a row have the same (a list of its own would be one too many for the chip)
  const {solid, glass} = carLook({head: lights, plate: length(attribute('ahead', 'vec2')).sub(1).div(.0004).add(.5).div(32)}), P = carParts(), low = LIGHT ? null : carPlain(), extra = {paintColor: [paint, 3], ahead: [ahead, 2]}; if (gives) { solid.positionNode = rocked(positionLocal); glass.positionNode = glass.userData.lay(rocked(positionLocal)); }
  const near = new Crowd({name, m, family, extra, r: 3, back: 1, levels: [...(LIGHT ? [] : [{to: 24, kinds: P.map(q => [{geometry: q.near, material: solid, ao: true}, {geometry: q.glass, material: glass}])}]), {from: LIGHT ? 0 : 24, to: FULL, kinds: P.map(q => ({geometry: q.middle, material: solid}))}, ...(LIGHT ? [{from: FULL, to: far, kinds: plainKinds().map(geometry => ({geometry, material: solid}))}] : [])]});
  if (LIGHT) { const rest = new Crowd({name: name + ' far', m, extra, r: 3, back, levels: [{to: 80, kinds: [{geometry: patch(), material: glass}]}, ...(shadow ? [{to: 70, kinds: [{geometry: plainKinds()[1], material: solid, shadow: true}]}] : [])]}); rest.lists[0].meshes[0].renderOrder = -1; if (shadow) for (const M of rest.lists[1].meshes) M.layers.set(2); return {near, rest, update(c, cam) { near.update(c, cam); rest.update(c, cam); }, again() { near.again(); rest.again(); }}; }
  const rest = new Crowd({name: name + ' far', m, extra: {...extra, kind: [kind, 1]}, r: 3, back, levels: [{from: FULL, to: far, kinds: [low]}, {to: 80, kinds: [{geometry: patch(), material: glass}]}, ...(shadow ? [{to: 135, kinds: [{...low, shadow: true}]}] : [])]});
  rest.lists[1].meshes[0].renderOrder = -1; if (shadow) for (const M of rest.lists[2].meshes) M.layers.set(2);   // the shadow throwers are seen by the sun's lamp alone
  return {near, rest, update(c, cam) { near.update(c, cam); rest.update(c, cam); }, again() { near.again(); rest.again(); }};
}

/* ---------- the parked ones ---------- */
export function parkedCars(land, course, from = -1e9) {   // from: none east of here (the light version's beach and park see only the last block)
  const m = [], paint = [], family = [], tone = [], cells = new Map(), of = new Map(), pt = {}, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), col = new THREE.Color();
  // which body and which color: mostly wagons and hatchbacks, a van now and then (`vans` of all; where a rider may land on a roof the rules have chosen the body). Never the color of a neighbor
  const near = (x, z) => { const L = [], a = Math.floor(x / 9), b = Math.floor(z / 9); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const k of cells.get((a + i) * 9973 + b + j) ?? []) if (Math.hypot(m[k * 16 + 12] - x, m[k * 16 + 14] - z) < 9) L.push(k); return L; };
  const choose = (x, z, seed, vans, body) => { const L = near(x, z), r = rnd(seed * 3 + 1); let k = body ?? (r < vans ? 2 : r < vans + (1 - vans) / 2 ? 0 : 1); if (body === undefined) { if (k < 2 && L.length > 1 && L.every(i => family[i] === k)) k = 1 - k; if (k === 2 && L.some(i => family[i] === 2)) k = seed & 1; } let c = 0; for (let t = 0; t < 14; t++) { const q = rnd(seed + t * 7.31); c = k === 2 ? VANS[q * VANS.length | 0] : q * PAINT.length | 0; if (!L.some(i => ALIKE[tone[i]] === ALIKE[c])) break; } const at = Math.floor(x / 9) * 9973 + Math.floor(z / 9); if (!cells.has(at)) cells.set(at, []); cells.get(at).push(family.length); family.push(k); tone.push(c); return c; };
  const put = (x, z, fx, fz, h, seed, vans = .11, body, leans = false) => { const e = 1.4, y0 = h(x - fx * e, z - fz * e), y1 = h(x + fx * e, z + fz * e), w = .75, l = leans ? h(x + fz * w, z - fx * w) : 0, r = leans ? h(x - fz * w, z + fx * w) : 0; col.set(PAINT[choose(x, z, seed, vans, body)]); paint.push(col.r, col.g, col.b); Z.set(fx * 2 * e, y1 - y0, fz * 2 * e).normalize(); if (leans) { X.set(fz * 2 * w, l - r, -fx * 2 * w).normalize(); Y.crossVectors(Z, X).normalize(); } else Y.set(0, 1, 0); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z).setPosition(x, leans ? (y0 + y1 + l + r) / 4 : (y0 + y1) / 2, z); m.push(...M.elements); };   // leans: the road tips sideways, too
  for (const o of course.things) { if (o.kind !== 'car' && o.kind !== 'double') continue; course.way.point(o.s, o.side, pt); const w = o.side > 0 ? 1 : -1; of.set(o, family.length); put(pt.x, pt.z, Math.sin(pt.th) * w, -Math.cos(pt.th) * w, (x, z) => course.base(x, z, o.s), o.seed * 7 + 3, 0, o.body); }
  // around the corners, on the avenues
  for (const v of land.aves) for (const [c, from, to] of [[0, -62, 62], [JUDAH, 19, 62], [JUDAH, -62, -19]]) { if (v < -1700 || v > 1470 || Math.abs(v - NINETEENTH) < 2 || (c && v < A43 - 10) || (Math.abs(v - A43) < 2 && from < 62 && (c ? to < 0 : false))) continue;
    for (const s of [1, -1]) for (let d = from; d < to; d += 6.1) { if (v < -1600 && c + d < 0) continue; const sd = Math.round(v * 3 + (c + d) * 11) + s; if (Math.abs(d) < 19 || rnd(sd) < .5 || (Math.abs(v - A43) < 2 && c + d > 0 && c + d < JUDAH)) continue; const [x, , z] = W(v + s * (RA - 1.05), c + d, 0); put(x, z, N3[0] * s, N3[1] * s, (x, z) => { const a = x * D3[0] + z * D3[1], q = x * N3[0] + z * N3[1] - (a < 0 ? -a * .00056 : 0); return land.base(a, q); }, sd * 5, v < -1150 ? .22 : .11); } }
  // and at the seawall beside the park, their noses to the sea
  if (land.shore) for (const [a, d, nose, sd] of stalls(land.shore)) { const [x, , z] = W(a, d, 0), t = (rnd(sd * 13) - .5) * .06; put(x, z, D3[0] * nose + N3[0] * t, D3[1] * nose + N3[1] * t, (x, z) => { const p = x * D3[0] + z * D3[1], q = x * N3[0] + z * N3[1]; return land.shore.at(p, q); }, sd * 5 + 2, .30); }
  // and on the parking lot at 46th and Judah, before the three low shops
  for (const [k, [a, nose]] of [[1181.9, 1], [1187.6, 1], [1190.3, -1], [1198.8, 1], [1204.5, 1], [1210.0, -1]].entries()) { const [x, , z] = W(a, JUDAH + 22.4, 0); put(x, z, N3[0] * nose, N3[1] * nose, (x, z) => { const p = x * D3[0] + z * D3[1], q = x * N3[0] + z * N3[1]; return land.ground(p, q); }, k * 31 + 9, .2); }
  // at the charging posts on the open corner of 19th Avenue
  for (const [k, [a, nose]] of [[-1358.85, -1], [-1351.85, -1], [-1348.35, 1]].entries()) { const [x, , z] = W(a, -18.0, 0); put(x, z, N3[0] * nose, N3[1] * nose, (x, z) => land.ground(x * D3[0] + z * D3[1], x * N3[0] + z * N3[1]), k * 37 + 21, .01); }
  // and along the side streets of the upper city. Where one comes near the ridden road, it lies on that road's ground, which may lean, and only further off at its own height: exactly as it is drawn (src/world/hill.js: sideStreets), or a car hangs in the air
  const H = course.hill, lies = (y, px, pz) => { if (!H) return y; const q = H.near(px, pz), s = q[0], e = Math.abs(q[1]) - Math.max(H.half(Math.max(0, s - 5)), H.half(s), H.half(s + 5)); if (e > 17) return y; const g = H.ground(px, pz), u = clampTo((e - 4) / 13); return g + (y - g) * u * u * (3 - 2 * u); };
  (course.upper?.roads ?? []).forEach((r, id) => { for (const w of [1, -1]) for (let i = 1; i < r.n - 2; i += 2) { const sd = id * 977 + i * 2 + (w > 0 ? 1 : 0); if (r.d[i] < 15 || rnd(sd) < .52) continue; const dx = r.x[i + 1] - r.x[i], dz = r.z[i + 1] - r.z[i], l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, k = w * (r.half - 1.05), sl = (r.y[i + 1] - r.y[i]) / l, x = r.x[i] - fz * k, z = r.z[i] + fx * k; put(x, z, fx * w, fz * w, (px, pz) => lies(r.y[i] + sl * ((px - r.x[i]) * fx + (pz - r.z[i]) * fz), px, pz) - .06, sd * 5, .11, undefined, true); } });
  if (from > -1e8) for (let i = family.length - 1; i >= 0; i--) if (m[i * 16 + 12] * D3[0] + m[i * 16 + 14] * D3[1] < from) { m.splice(i * 16, 16); paint.splice(i * 3, 3); family.splice(i, 1); of.clear(); }
  const all = Float32Array.from(m), crowd = carCrowd({name: 'parked cars', m: all, family: Uint8Array.from(family), paint: Float32Array.from(paint), gives: true}), swing = springs(crowd, all, of); course.touch = crowd.touch; picture.before.push((c, cam, t) => { crowd.update(c, cam); swing(t); }); return crowd;
}
