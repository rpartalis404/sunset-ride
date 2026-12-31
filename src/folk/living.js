// EVERYTHING THAT LIVES OR IS CARRIED, drawn with one material: people, dogs, a cat, birds, bikes, boards, cups. Three draws for all of them, however many there are.
// The corners of all shapes lie in one picture (two pixels each, see body.js), the joints of whoever is near in a second one that is written anew before every picture. The vertex shader looks both up.
//   const life = new Living(shapes, rows)      shapes: a filled Shapes, rows: how many can be alive at the same time
//   life.joints                                Float32Array, COLS * 4 numbers per row: 31 joints with three lines of four numbers, then [blink, gaze to the side, smile, hair color], then the lantern beside him [x, y, z, how bright]
//   life.begin(); life.near.add(row, first corner); life.far.add(...); life.things.add(...); life.end()
//   For a crowd (guests.js): plain = so many more in the plainest body, dark = one plain body for everybody that only throws the shadow (the others then throw none); base = another Living whose picture of shapes is used too, it grows by what was added since
import * as THREE from 'three/webgpu';
import {attribute, varying, vertexIndex, textureLoad, ivec2, int, uint, float, vec2, vec3, vec4, mix, select, clamp, smoothstep, max, abs, dot, length, normalize, sin, fract, floor, step, positionView, positionViewDirection, positionWorld, normalView, frontFacing} from 'three/tsl';
import {scene, sunU, sunC, dayC, nightU, toView, fogMix} from '../shared/sky.js';
import {noi} from '../shared/noise.js';
import {CORNERS, JN, triangles} from './body.js';
import {lit, listed, send} from './lights.js';
import {LIGHT} from '../shared/device.js';
import {once} from '../shared/lean.js';
export const COLS = JN * 3 + 2, QUADS = 96;   // QUADS: the things are cut into helpings of 96 four-cornered pieces
const WIDE = 1024;   // corners in one line of the picture of shapes

const picture = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
class Pool {
  constructor(name, index, corners, cap, material, far) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int8Array(corners * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(corners < 65536 ? Uint16Array.from(index) : Uint32Array.from(index), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.who = listed(g, 'who', cap, 2); g.instanceCount = 1; this.cap = cap; this.n = 0;
    const m = this.mesh = new THREE.Mesh(g, material); m.name = name; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData = {always: true, noAO: !!far}; if (!far) m.layers.enable(1); scene.add(m);
  }
  add(row, first) { if (this.n >= this.cap) return; const k = this.n++ * 2, a = this.who.array; a[k] = row; a[k + 1] = first; }
  end(warm) { const {mesh, who, n} = this; if (!n && warm) this.add(0, 0); mesh.visible = this.n > 0; mesh.geometry.instanceCount = this.n; if (this.n) send(who, this.n); }
}
export class Living {
  constructor(shapes, rows, {near = 40, far = 60, things = 160, plain = 0, dark = 0} = {}, base = null) {
    const high = Math.ceil(shapes.n / WIDE), data = shapes.a.length === WIDE * 2 * high * 4 ? shapes.a : new Float32Array(WIDE * 2 * high * 4); if (data !== shapes.a) data.set(shapes.a.subarray(0, Math.min(shapes.n * 8, data.length)));
    this.rows = rows; this.joints = new Float32Array(COLS * rows * 4); this.jointT = picture(this.joints, COLS, rows); if (base) { this.shapeT = base.shapeT; Object.assign(this.shapeT.image, {data, width: WIDE * 2, height: high}); this.shapeT.needsUpdate = true; } else this.shapeT = picture(data, WIDE * 2, high); if (LIGHT) { once(this.shapeT); const f = this.shapeT.onUpdate; this.shapeT.onUpdate = () => { f(); shapes.a = new Float32Array(0); }; } this.warm = 90;   // the first pictures always draw one of each, so that every program is built before the ride
    const mat = this.material = (LIGHT ? simple : cloth)(this.shapeT, this.jointT), quads = []; for (let i = 0; i < QUADS; i++) quads.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    this.near = new Pool('people', triangles(false), CORNERS, near, mat); this.far = new Pool('people far', triangles(true), CORNERS, far, mat, true); this.things = new Pool('dogs, birds and things', quads, QUADS * 4, things, mat); this.pools = [this.near, this.far, this.things];
    if (plain) { this.plain = new Pool('people afar', triangles(2), CORNERS, plain, mat, true); this.dark = new Pool('people, only their shadows', triangles(2), CORNERS, dark, mat, true); for (const p of [this.near, this.far, this.plain]) p.mesh.castShadow = false; this.dark.mesh.layers.set(2); this.pools.push(this.plain, this.dark); }   // layer 2: only the sun sees it (shared/picture.js)
  }
  begin() { for (const p of this.pools) p.n = 0; }
  end(moved = true) { const w = this.warm > 0; if (w) this.warm--; for (const p of this.pools) p.end(w); if (moved || w) this.jointT.needsUpdate = true; }
}

/* ---- the material ---- */
const edge = d => clamp(d.div(d.fwidth().max(1e-5)).add(.5), 0, 1), spot = (a, b) => a.mul(a).add(b.mul(b)).negate().exp();
/** push the normal by a height in meters */
const bumped = (h, n) => { const px = positionView.dFdx(), py = positionView.dFdy(), a = py.cross(n), b = n.cross(px), d = px.dot(a); return d.abs().mul(n).sub(d.sign().mul(h.dFdx().mul(a).add(h.dFdy().mul(b)))).normalize(); };
/** the light version: the same bodies and joints, but a short program, because a phone translates every one of them when it comes for the first time. Colors as they are, a face with eyes and a mouth, a pale sole, a little light at the edges; no patterns, no folds, no lanterns */
function simple(shapeT, jointT) {
  const m = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide}), who = attribute('who', 'vec2'), id = int(vertexIndex).add(int(who.y)).toVar(), row = int(who.x), at = ivec2(id.mod(int(WIDE)).mul(2), id.div(int(WIDE))).toVar();
  const A = textureLoad(shapeT, at).toVar(), B = textureLoad(shapeT, at.add(ivec2(1, 0))).toVar(), bits = uint(B.x).toVar(), cut = (x, from, mask) => float(x.shiftRight(uint(from)).bitAnd(uint(mask))), j0 = int(bits.bitAnd(uint(63))).mul(3).toVar(), j1 = int(bits.shiftRight(uint(6)).bitAnd(uint(63))).mul(3).toVar(), share = cut(bits, 12, 255).div(255).toVar(), J = k => mix(textureLoad(jointT, ivec2(j0.add(k), row)), textureLoad(jointT, ivec2(j1.add(k), row)), share).toVar(), r0 = J(0), r1 = J(1), r2 = J(2), p = vec4(A.xyz, 1).toVar();
  const o = uint(A.w).toVar(), ox = cut(o, 0, 4095).div(2047.5).sub(1).toVar(), oy = cut(o, 12, 4095).div(2047.5).sub(1).toVar(), oz = float(1).sub(abs(ox)).sub(abs(oy)).toVar(), ot = max(oz.negate(), 0).toVar(), n = vec3(ox.sub(select(ox.greaterThanEqual(0), ot, ot.negate())), oy.sub(select(oy.greaterThanEqual(0), ot, ot.negate())), oz).toVar();
  m.positionNode = vec3(dot(r0, p), dot(r1, p), dot(r2, p));
  const cb = uint(B.y).toVar(), mb = uint(B.z).toVar(), ub = uint(B.w).toVar(), flat = x => varying(x).setInterpolation(THREE.InterpolationSamplingType.FLAT, THREE.InterpolationSamplingMode.FIRST), root = vec3(cut(cb, 0, 255), cut(cb, 8, 255), cut(cb, 16, 255)).div(255), tint = root.mul(root).mul(cut(mb, 18, 63).div(63).mul(.72).oneMinus());
  const N = varying(vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n))), c0 = varying(tint), uv = varying(vec2(cut(ub, 0, 4095), cut(ub, 12, 4095)).div(1000).sub(2.047)), how = varying(vec2(cut(mb, 6, 63), cut(mb, 12, 63)).div(63)), look = flat(cut(bits, 20, 15)), own = flat(textureLoad(jointT, ivec2(int(JN * 3), row)));
  const n0 = toView(N).mul(select(frontFacing, 1, -1)).normalize().toVar(), u = uv.x, v = uv.y, x = abs(u), X = x.sub(.0365), face = step(abs(look.sub(7)), .4), soft = d => smoothstep(-.0006, .0006, d);
  // the face, painted in head space as in the long program: white, iris, lid, brow, mouth
  const eye = float(1).sub(vec2(X.div(.0155), v.sub(.003).div(own.x.oneMinus().mul(.0087).max(.0006))).length()).mul(.011), iris = float(.0092).sub(vec2(u.sub(u.sign().mul(.0355)).sub(own.y.mul(.0055)), v.sub(.004)).length()), hb = uint(own.w), hair = vec3(cut(hb, 0, 255), cut(hb, 8, 255), cut(hb, 16, 255)).div(255);
  let c = mix(c0, vec3(.50, .46, .42), soft(eye).mul(face)); c = mix(c, vec3(.05, .024, .014), soft(iris.min(eye)).mul(face)); c = mix(c, hair.mul(hair).mul(.55), soft(float(.0036).sub(abs(v.sub(.0345).add(X.mul(X).mul(15)))).min(float(.0205).sub(abs(X)))).mul(face)); c = mix(c, vec3(.27, .075, .06), soft(float(.0018).sub(abs(v.add(.057).sub(u.mul(u).mul(own.z.mul(16).add(6))))).min(float(.0195).sub(x))).mul(face));
  c = mix(c, vec3(.60, .54, .45), step(abs(look.sub(9)), .4).mul(step(v, .027)));
  m.colorNode = c; m.roughnessNode = how.x.clamp(.3, 1); m.normalNode = n0; const edge2 = n0.dot(positionViewDirection).abs().oneMinus(); m.emissiveNode = c.mul(dayC).mul(edge2.mul(edge2).mul(how.y).mul(.45).add(.10)); return m;
}
function cloth(shapeT, jointT) {
  const m = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide});
  /* where: the corner, its two joints, the share of each */
  const who = attribute('who', 'vec2'), id = int(vertexIndex).add(int(who.y)).toVar(), row = int(who.x), at = ivec2(id.mod(int(WIDE)).mul(2), id.div(int(WIDE))).toVar();
  const A = textureLoad(shapeT, at).toVar(), B = textureLoad(shapeT, at.add(ivec2(1, 0))).toVar(), bits = uint(B.x).toVar(), cut = (x, from, mask) => float(x.shiftRight(uint(from)).bitAnd(uint(mask)));
  const j0 = int(bits.bitAnd(uint(63))).mul(3).toVar(), j1 = int(bits.shiftRight(uint(6)).bitAnd(uint(63))).mul(3).toVar(), share = cut(bits, 12, 255).div(255).toVar(), J = (j, k) => textureLoad(jointT, ivec2(j.add(k), row)).toVar();
  const a0 = J(j0, 0), a1 = J(j0, 1), a2 = J(j0, 2), b0 = J(j1, 0), b1 = J(j1, 1), b2 = J(j1, 2), p = vec4(A.xyz, 1).toVar();
  const o = uint(A.w).toVar(), ox = cut(o, 0, 4095).div(2047.5).sub(1).toVar(), oy = cut(o, 12, 4095).div(2047.5).sub(1).toVar(), oz = float(1).sub(abs(ox)).sub(abs(oy)).toVar(), ot = max(oz.negate(), 0).toVar(), n = vec3(ox.sub(select(ox.greaterThanEqual(0), ot, ot.negate())), oy.sub(select(oy.greaterThanEqual(0), ot, ot.negate())), oz).toVar();
  const by = (r0, r1, r2, v) => vec3(dot(r0, v), dot(r1, v), dot(r2, v)), flat = x => varying(x).setInterpolation(THREE.InterpolationSamplingType.FLAT, THREE.InterpolationSamplingMode.FIRST);
  m.positionNode = mix(by(a0, a1, a2, p), by(b0, b1, b2, p), share);
  /* what: color, surface, place on the cloth in meters */
  const cb = uint(B.y).toVar(), mb = uint(B.z).toVar(), ub = uint(B.w).toVar();
  const N = varying(mix(by(a0.xyz, a1.xyz, a2.xyz, n), by(b0.xyz, b1.xyz, b2.xyz, n), share)), root = varying(vec3(cut(cb, 0, 255), cut(cb, 8, 255), cut(cb, 16, 255)).div(255)), how = varying(vec4(cut(mb, 0, 63), cut(mb, 6, 63), cut(mb, 12, 63), cut(mb, 18, 63)).div(63)), uv = varying(vec2(cut(ub, 0, 4095), cut(ub, 12, 4095)).div(1000).sub(2.047)), look = flat(cut(bits, 20, 15)), own = flat(textureLoad(jointT, ivec2(int(JN * 3), row))), lamp = flat(textureLoad(jointT, ivec2(int(JN * 3 + 1), row)));
  const is = k => step(abs(look.sub(k)), .4), u = uv.x, v = uv.y, base = root.mul(root).toVar(), n0 = toView(N).mul(select(frontFacing, 1, -1)).toVar();

  /* cloth falls in a few broad soft folds: long valleys at a slant between wide rolls, that fade in and out on their way, and short level ones where it gathers (elbow, knee, hem: how.x near 1). Sines, not the noise picture: this close to the eye its 256 steps would stand there as small blocks */
  const mine = fract(own.w.mul(.01371)).mul(6.283), bent = sin(v.mul(5.1).add(u.mul(2.3)).add(mine)).add(sin(v.mul(9.7).sub(u.mul(5.9)).add(mine.mul(1.7))).mul(.45)).toVar(), dip = (x, soft) => { const s = sin(x); return float(soft).div(s.mul(s).add(soft)).sub(soft / (1 + soft)); };
  const long = dip(u.mul(14.5).add(v.mul(8.5)).add(bent.mul(1.15)).add(mine.mul(.6)), .24).mul(sin(u.mul(3.7).sub(v.mul(6.3)).add(mine.mul(2.3))).mul(.42).add(.58)).mul(how.x).toVar(), level = dip(v.mul(20).sub(u.mul(6)).add(bent.mul(1.4)), .30).mul(smoothstep(.5, .95, how.x)).toVar(), fold = long.mul(-.015).add(level.mul(-.008)).mul(is(7).oneMinus());
  // a quilted jacket: rolls ten centimeters high with a stitched line between them, puckered along the stitches
  const quilt = is(1), seam = abs(fract(v.mul(10)).sub(.5)).mul(-2).add(1), puff = seam.max(0).pow(.45), stitch = smoothstep(.16, 0, seam), pucker = sin(u.mul(88).add(sin(v.mul(31)).mul(1.3))).mul(sin(u.mul(37).add(v.mul(9)))).mul(.25).mul(smoothstep(.55, .05, seam));
  const ribs = sin(u.mul(6.283 * 90)), ribFade = smoothstep(1.6, .5, u.mul(6.283 * 90).fwidth()), rib = is(2), grain = noi(vec2(u.mul(13), v.mul(13))).g.sub(.5), near = smoothstep(.010, .0025, length(positionView).mul(.0011));
  const strand = mix(noi(vec2(u.mul(17), v.mul(1.6))).g, noi(vec2(u.mul(5.5), v.mul(1.9))).r, is(13).mul(.75)).sub(.5), hair = is(8).add(is(13)).add(is(7).mul(how.x));
  const high = fold.mul(quilt.mul(.6).oneMinus()).add(puff.mul(.016).add(pucker.mul(.012)).mul(quilt)).add(ribs.mul(.0010).mul(ribFade).mul(rib)).add(strand.mul(mix(float(.006), .0035, is(13))).mul(hair));

  let c = base.mul(grain.mul(.16).mul(near).add(1)).mul(noi(vec2(u, v).mul(1.1)).r.sub(.5).mul(.14).add(1));
  c = c.mul(long.mul(-.30).add(level.mul(-.20)).mul(quilt.oneMinus()).mul(hair.oneMinus()).add(1.02));   // the valleys lie in their own shade
  c = c.mul(stitch.mul(quilt).mul(.42).oneMinus()).mul(ribs.mul(.10).mul(ribFade).mul(rib).add(1)).mul(strand.mul(hair).mul(mix(float(1.1), .62, is(13))).add(1));
  // checks: two sets of soft bands and a thin pale line. Stripes: a pale one every 6 cm
  const band = x => smoothstep(.20, .27, abs(fract(x).sub(.5))), check = band(u.mul(11)).mul(.45).add(band(v.mul(11)).mul(.45)), thin = edge(float(.03).sub(abs(fract(u.mul(11).add(.5)).sub(.5)))).max(edge(float(.03).sub(abs(fract(v.mul(11).add(.5)).sub(.5))))).mul(.35);
  c = mix(c, mix(base.mul(1.35), base.mul(.32), check).add(thin.mul(.35)), is(3)); c = mix(c, mix(c, vec3(.72, .68, .60), .8), is(4).mul(edge(abs(fract(v.mul(15)).sub(.5)).sub(.27).mul(.06))));
  // denim is paler on the thigh and knee; flowers are scattered dots; a shoe has a pale sole
  c = mix(c, c.mul(mix(.92, 1.30, smoothstep(.25, .6, noi(vec2(u.mul(2.1), v.mul(.9))).r).mul(smoothstep(-.62, -.2, v)))).add(vec3(.012, .012, .010)), is(5));
  const cell = vec2(u, v).mul(22), who2 = fract(sin(dot(floor(cell), vec2(12.99, 78.23))).mul(43758.5)), dotAt = fract(cell).sub(vec2(.5).add(vec2(who2.sub(.5), fract(who2.mul(7.3)).sub(.5)).mul(.5))); c = mix(c, mix(vec3(.75, .66, .52), vec3(.62, .22, .16), step(.62, who2)), is(12).mul(edge(float(.21).sub(length(dotAt)).mul(.045))).mul(step(.25, who2)));
  // a print that is quite dull is tie-dyed: rings of three colors around the middle of the chest, frayed along the folds
  const tied = is(12).mul(step(.98, how.y)), spoke = vec2(u.sub(.25), v.sub(.34)), ring = length(spoke).add(sin(spoke.x.mul(31).add(spoke.y.mul(17))).mul(.010)).add(sin(spoke.y.mul(43).sub(spoke.x.mul(23))).mul(.007)).mul(8.5), wave = x => abs(fract(x).sub(.5)).mul(2); c = mix(c, mix(mix(base.mul(1.15), base.zxy.mul(1.05).add(.03), smoothstep(.25, .75, wave(ring))), vec3(.70, .62, .46), smoothstep(.62, .95, wave(ring.mul(.5).add(.2)))), tied);
  const sole = is(9).mul(edge(float(.027).sub(v))); c = mix(c, c.mul(.45), is(9).mul(edge(float(.0035).sub(abs(v.sub(.029)))))); c = mix(c, vec3(.60, .54, .45), sole);

  /* the face is painted in head space: x to the side, y up, eyes at 3 mm. own = blink, gaze, smile, hair color */
  const f = is(7), bearded = f.mul(how.x), x = abs(u), X = x.sub(.0365), draw = (c, rgb, d, k = 1) => mix(c, rgb, edge(d).mul(f).mul(k)), hb = uint(own.w), hairC = vec3(cut(hb, 0, 255), cut(hb, 8, 255), cut(hb, 16, 255)).div(255).toVar(), lid = own.x.oneMinus().max(0).mul(.80).toVar();
  const eye = float(1).sub(vec2(X.div(.0155), v.sub(.003).div(lid.mul(.0108).max(.0006))).length()).mul(.011).sub(smoothstep(.7, 1, own.x).mul(.012)), gx = u.sub(u.sign().mul(.0355)).sub(own.y.mul(.0055)), iris = vec2(gx, v.sub(.0040)).length(), arc = (y0, bow, half, wide) => float(half).sub(abs(X)).min(float(wide).sub(abs(v.sub(y0).add(X.mul(X).mul(bow)))));
  c = c.mul(mix(vec3(1), vec3(1.22, .76, .68), spot(x.sub(.052).div(.026), v.add(.03).div(.022)).mul(.55).mul(f))).mul(mix(1, .80, spot(X.div(.024), v.sub(.012).div(.012)).mul(f)));
  c = draw(c, vec3(.60, .55, .50).mul(smoothstep(.0125, .0015, v).mul(.62).add(.38)), eye);   /* never pure white, and in the shade of the lid: white eyes stare, and in the shade of a house they glow from far off */
  c = draw(c, vec3(.10, .045, .022), float(.0098).sub(iris).min(eye)); c = draw(c, vec3(.010, .008, .008), float(.0056).sub(iris).min(eye)); c = draw(c, vec3(1), float(.0022).sub(vec2(gx.sub(.003), v.sub(.0078)).length()).min(eye));
  c = draw(c, vec3(.045, .025, .02), arc(mix(float(.0124), float(.0005), own.x), mix(float(36), float(-4), own.x), .0180, .0026)); c = c.mul(mix(1, .74, edge(arc(float(.0205), 30, .0170, .0009)).mul(f))); c = draw(c, hairC.mul(hairC).mul(.55), arc(.0345, 15, .0205, .0040), .92);
  // the mouth: an upper lip with a small dip in its middle, a fuller lower one, the line between them that bends up at its ends, and the shade under the nose
  const my = v.add(.057).sub(u.mul(u).mul(own.z.mul(16).add(6))).toVar(), m1 = float(1).sub(x.div(.0195).mul(x.div(.0195))).max(0).toVar(), lips = m1.mul(.0036).sub(spot(x.div(.0045), float(0)).mul(.0012)).sub(my).min(my.add(m1.pow(.8).mul(.0054)));
  c = c.mul(mix(vec3(1), vec3(.80, .50, .47), edge(lips).mul(step(1e-4, m1)).mul(f).mul(.75))).mul(mix(1, .70, spot(x.div(.013), v.add(.0325).div(.0042)).mul(f)));
  c = draw(c, vec3(.27, .075, .06), float(.0014).mul(m1.mul(.5).add(.5)).sub(abs(my)).min(float(.0195).sub(x)), .85); c = mix(c, c.mul(vec3(1.10, .74, .70)), spot(x.div(.017), v.add(.0595).div(.0062)).mul(.6).mul(f));
  c = c.mul(how.w.mul(.72).oneMinus());
  // dark cloth is never black: in the shade of a house it keeps its color
  const lum = vec3(.30, .55, .15), dark = smoothstep(.20, .02, dot(base, lum)), worn = is(8).add(is(13)).add(is(14)).add(is(15)).min(1).oneMinus(); c = c.add(base.mul(.55).add(.016).mul(dark).mul(mix(float(.30), 1, worn)));
  // the open side: people stand along streets and trails, so the light of the sky comes from the middle of the way, where the eye is, and from above. It models whoever stands in the shade; the side of the house lies deeper
  const aside = positionView.x.div(length(positionView).max(.1)), open = dot(n0, normalize(vec3(aside.mul(-1.7).clamp(-.85, .85), .60, .34))).mul(.5).add(.5).toVar(), veil = mix(c, vec3(dot(c, lum)), .30);
  m.aoNode = mix(float(.66), 1, smoothstep(.12, .80, open));

  m.colorNode = c; const shine = quilt.mul(.05);
  m.roughnessNode = mix(how.y, .5, sole).sub(shine).clamp(.12, 1); m.normalNode = bumped(high, n0);
  /* the soft bloom of fibers at the edges: it is what separates a person from a dark wall. Its light is the evening's own */
  // a paper lantern close by: its light comes from one side, soft because the paper is large
  const from = lamp.xyz.sub(positionWorld), far2 = dot(from, from), near2 = dot(N.mul(select(frontFacing, 1, -1)).normalize(), from.div(far2.max(1e-4).sqrt())).mul(.72).add(.28).max(0).div(far2.mul(6).add(.30)).mul(lamp.w).mul(lit).mul(1.15);
  const V = positionViewDirection, toSun = dot(V.negate(), sunU).max(0).pow(3), rim = sunC.mul(toSun.mul(1.35)).add(dayC.mul(mix(float(.40), .24, fogMix)));
  m.emissiveNode = mix(c, vec3(.62, .50, .42), how.z.mul(.30)).mul(rim).mul(normalView.dot(V).abs().oneMinus().pow(2.6)).mul(how.z).mul(1.15).add(base.mul(is(14)).mul(smoothstep(.16, 1, nightU).mul(3.6).add(.42))).add(c.mul(vec3(1.05, .56, .20)).mul(near2).mul(is(14).oneMinus())).add(veil.mul(dayC).mul(open.mul(open)).mul(mix(float(.42), .16, fogMix)));
  return m;
}
