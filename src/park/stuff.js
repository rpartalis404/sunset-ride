// WHAT THE PARK'S THINGS ARE MADE OF: one material for stone, marble, wood, shingles, cloth and lamps (geometry from craft.js), and the trick that lays their mirror image on still water.
// It knows the light under trees (shared/canopy.js), which the city's paintM does not: a bridge under cypresses gets the same pools of sun as the ground beside it.
import * as THREE from 'three/webgpu';
import {Fn, If, Discard, vec2, vec3, vec4, float, attribute, varying, uniform, abs, max, min, step, mix, dot, length, normalize, pow, exp, sin, floor, fract, fwidth, clamp, select, smoothstep, positionWorld, positionGeometry, normalWorldGeometry, faceDirection, modelScale, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, modelViewProjection} from 'three/tsl';
import {noi} from '../shared/noise.js';
import {tU} from '../shared/base.js';
import {scene, sunU, sunC, dayC, nightU, toView, dist} from '../shared/sky.js';
import {mapAt, sunAtPoint} from '../shared/canopy.js';
import {pastRider, underRider} from '../shared/picture.js';
import {kitMesh} from '../shared/paint.js';
import {LIGHT} from '../shared/device.js';

/* ---- still water, as every mirror needs it ---- */
export const bodyC = dayC.mul(vec3(.030, .040, .026));   // what one sees looking down into it
export const glance = down => float(.045).add(pow(float(1).sub(clamp(down, 0, 1)), 4.2).mul(.94));   // how much it mirrors: down = 1 looking straight down
/* ---- a thing mirrored in a lake is drawn a second time: every corner goes to the spot on the water where its reflection is seen. userData.flip = height of the water, 0 = the thing itself ---- */
export const flipU = uniform(0).onObjectUpdate(({object}) => object.userData.flip ?? 0);
export const isFlip = step(.001, flipU);
/** p = the real place in the world → where on the water its mirror image is seen from here */
const spotOn = p => { const M = vec3(p.x, min(flipU.mul(2).sub(p.y), flipU.sub(.002)), p.z), E = M.sub(cameraPosition), t = max(cameraPosition.y.sub(flipU), .03).div(max(cameraPosition.y.sub(M.y), .032)); return {M, E, S: cameraPosition.add(E.mul(t))}; };
/** clip space for a corner p of a thing that may be mirrored. plain = where it lies when it is not */
export const flipped = (p, plain) => { const {M, E, S} = spotOn(p), deep = flipU.sub(M.y), side = normalize(vec2(E.z, E.x.negate())), sway = sin(deep.mul(4.3).add(tU.mul(1.25)).add(p.x.mul(.6))).add(sin(deep.mul(1.7).sub(tU.mul(.7)).add(p.z.mul(.5)))).mul(.0068).mul(min(deep, 5)); return select(flipU.greaterThan(0), cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(S.x.add(side.x.mul(sway)), flipU.add(.006).add(float(.05).mul(exp(length(E).mul(-.02)))), S.z.add(side.y.mul(sway)), 1)), plain); };
/** in the fragment: throw away streaks where a ripple shows the sky instead, and say how strong the image is (1 for the thing itself) */
export const flipLook = p => { const {M, E, S} = spotOn(p), k = glance(normalize(E).y.negate()), n = noi(S.xz.mul(.115).add(vec2(tU.mul(.006), tU.mul(.009)))).g, m = noi(S.xz.mul(.021).add(vec2(tU.mul(.003), 0))).r; return {gap: isFlip.mul(step(float(.735).sub(m.sub(.5).mul(.35)).sub(min(flipU.sub(M.y), 6).mul(.012)), n)).greaterThan(.5), k: mix(float(1), k.mul(.92), isFlip)}; };

/* ---- the one material ---- */
const plainCraft = () => {   // the light version: every thing keeps its color and gets its grain from one look at the noise; rows for shingles and tiles, moss, torn paint, lamps that glow, sails that let the light through
  const m = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide, roughness: .86}), P4 = attribute('position', 'vec4'), N4 = attribute('normal', 'vec4'), C4 = attribute('color', 'vec4'), al = varying(P4.w.mul(64)), ac = varying(N4.w.mul(4)), col = varying(C4.rgb.mul(C4.rgb).mul(2)), id = varying(C4.a.mul(255 / 28)), k = floor(id.add(.03)), part = max(id.sub(k), 0), isK = n => step(abs(k.sub(n)), .4);
  const p = positionWorld, q = varying(positionGeometry.xyz.mul(modelScale)), N0 = normalWorldGeometry.mul(faceDirection), cloth = isK(7), paint = isK(5), lamp = isK(9), A = noi(mix(vec2(q.x.add(q.z.mul(.71)), q.y.mul(1.07).add(q.x.mul(.23))).mul(.41), vec2(al.mul(.085), ac.mul(1.35).add(al.mul(.011))), max(isK(4), cloth))), M = mapAt(p.xz), tall = smoothstep(15, 22, p.y).mul(step(p.x, -1440)), lit = sunAtPoint(p, M.r, tall);
  const rib = abs(fract(al.div(.27)).sub(.5)).mul(2), grain = mix(A.r.mul(.60).add(A.g.sub(.5).mul(.40)).add(.70), A.g.sub(.5).mul(.14).add(1), max(max(isK(1), paint), max(cloth, lamp))).mul(mix(float(1), smoothstep(1.02, .80, fract(p.y.div(.215))).mul(.45).add(.55), isK(3).mul(smoothstep(.75, .22, fwidth(p.y).div(.215))))).mul(mix(float(1), rib.mul(rib).mul(.75).add(.42), isK(6).mul(smoothstep(.5, .15, fwidth(al.div(.27))))));
  const when = part.mul(3.8), on = lamp.mul(max(step(part, .02), smoothstep(when, when.add(.08), nightU))), c = mix(mix(col.mul(grain), vec3(.060, .085, .024), isK(0).mul(smoothstep(.05, .3, part)).mul(smoothstep(.62, .45, part)).mul(smoothstep(.40, .60, A.g))), vec3(.05), on);
  m.colorNode = Fn(() => { If(paint.mul(step(.4, part)).mul(step(A.g, .405)).greaterThan(.5), () => { Discard(); }); return c; })(); m.aoNode = mix(float(1), float(.62), M.r.mul(tall.oneMinus())); m.receivedShadowNode = Fn(([s]) => s.mul(lit));
  m.emissiveNode = vec3(1, .64, .30).mul(c).mul(sunC.r).mul(max(dot(N0.negate(), sunU), 0)).mul(cloth).mul(.62).mul(lit).add(col.mul(on).mul(nightU.mul(.55).add(.62))); return m; };
export const craftM = LIGHT ? plainCraft() : (() => {
  const m = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide}), P4 = attribute('position', 'vec4'), N4 = attribute('normal', 'vec4'), C4 = attribute('color', 'vec4');
  const al = varying(P4.w.mul(64)), ac = varying(N4.w.mul(4)), col = varying(C4.rgb.mul(C4.rgb).mul(2)), id = varying(C4.a.mul(255 / 28)), k = floor(id.add(.03)), part = max(id.sub(k), 0), isK = n => step(abs(k.sub(n)), .4);
  const p = positionWorld, q = varying(positionGeometry.xyz.mul(modelScale)), N0 = normalWorldGeometry.mul(faceDirection).mul(isFlip.mul(-2).add(1)), stone = isK(0), marble = isK(1), concrete = isK(2), shingle = isK(3), wood = isK(4), paint = isK(5), tile = isK(6), cloth = isK(7), metal = isK(8), lamp = isK(9), long = max(wood, cloth);
  // three looks at the noise; where they look depends on what the thing is made of
  const A = noi(mix(vec2(q.x.add(q.z.mul(.71)), q.y.mul(1.07).add(q.x.mul(.23))).mul(.41), vec2(al.mul(.085), ac.mul(1.35).add(al.mul(.011))), long)), B = noi(mix(vec2(q.x.mul(.9).sub(q.z.mul(.5)), q.y.add(q.z.mul(.3))).mul(.083).add(.31), vec2(q.x.mul(.35).add(q.y.mul(.8)), q.z.mul(.6).sub(q.y.mul(.25)).add(q.x.mul(.2))).mul(.23), marble)), G = noi(mix(vec2(q.x.add(q.z).mul(.55), q.y.mul(.05)), vec2(al.mul(.9), ac.mul(.8)), wood));
  const up = smoothstep(.15, .85, N0.y), M = mapAt(p.xz), tall = smoothstep(15, 22, p.y).mul(step(p.x, -1440)), cov = M.r.mul(tall.oneMinus()), lit = mix(sunAtPoint(p, M.r, tall), float(1), isFlip.mul(.35)).toVar();
  // stone: clouds of tone, lichen on its shoulders, moss where it is told to grow
  const moss = smoothstep(.05, .3, part).mul(smoothstep(.62, .45, part)), damp = smoothstep(.5, .6, part), lichen = smoothstep(.56, .66, B.g.mul(.45).add(A.r.mul(.55))).mul(up.mul(.6).add(.4));
  let c0 = col.mul(A.r.mul(.62).add(A.g.sub(.5).mul(.42)).add(.70)); c0 = mix(c0, vec3(.30, .305, .235), lichen.mul(.42).mul(damp.oneMinus())); c0 = mix(c0, mix(vec3(.030, .048, .014), vec3(.095, .125, .035), A.g), moss.mul(smoothstep(.42, .60, B.r.add(up.mul(.22)).add(A.r.sub(.5).mul(.3))))); c0 = c0.mul(damp.mul(-.52).add(1));
  // marble: thin gray veins, rain streaks, a warm bloom
  const vein = smoothstep(.040, 0, abs(B.r.sub(.5))).mul(smoothstep(.35, .65, A.r)), rain = smoothstep(.50, .78, G.g).mul(up.oneMinus()), c1 = col.mul(vein.mul(-.30).add(1)).mul(A.g.sub(.5).mul(.10).add(1)).mul(mix(vec3(1), vec3(.80, .77, .70), rain.mul(.55))).mul(mix(vec3(1), vec3(.83, .80, .72), smoothstep(.5, .7, B.g.mul(.4).add(A.r.mul(.6))).mul(.5)));
  const board = smoothstep(.465, .5, abs(fract(q.y.div(.24)).sub(.5))), c2 = col.mul(A.r.mul(.34).add(A.g.sub(.5).mul(.20)).add(.83)).mul(float(1).sub(board.mul(.16))).mul(float(1).sub(smoothstep(.48, .80, G.g).mul(up.oneMinus()).mul(.34)));
  // shingles: rows of cedar, each its own tone, the shade of the row above on its head
  const row = p.y.div(.215), r0 = floor(row), fy = fract(row), su = al.div(.19).add(r0.mul(.37)), s0 = floor(su), h1 = fract(sin(s0.mul(12.9898).add(r0.mul(78.233))).mul(437.585)), clear = smoothstep(.75, .22, max(fwidth(row), fwidth(al).div(.19).mul(.7))), slit = smoothstep(.07, .02, abs(fract(su).sub(.5)).sub(.5).abs()), c3 = col.mul(mix(float(.86), h1.mul(.62).add(.62).mul(smoothstep(1.02, .80, fy).mul(.52).add(.48)).mul(slit.mul(-.5).add(1)), clear)).mul(A.r.mul(.5).add(.75));
  const grain = A.g.mul(.62).add(G.g.mul(.38)), c4 = mix(col.mul(grain.mul(1.15).add(.44)), vec3(dot(col, vec3(.35, .5, .15))).mul(vec3(1.10, 1.03, .95)).mul(grain.add(.62)), up.mul(.38).add(.10)).mul(float(1).sub(smoothstep(.34, .22, A.g).mul(.42)));
  const c5 = col.mul(A.g.sub(.5).mul(.10).add(B.r.sub(.5).mul(.22)).add(1)).mul(float(1).sub(smoothstep(.55, .85, G.g).mul(up.oneMinus()).mul(.12)));
  const rib = abs(fract(al.div(.27)).sub(.5)).mul(2), course = smoothstep(.10, 0, abs(fract(ac.div(.36)).sub(.5)).sub(.5).abs()), near6 = smoothstep(.5, .15, fwidth(al.div(.27))), c6 = col.mul(mix(float(.80), rib.mul(rib).mul(.75).add(.42).mul(course.mul(-.35).add(1)), near6)).mul(A.r.mul(.5).add(.75));
  const c7 = col.mul(A.g.sub(.5).mul(.16).add(A.r.sub(.5).mul(.16)).add(1)), c8 = col.mul(A.r.mul(.8).add(.6)), when = part.mul(3.8), on = lamp.mul(max(step(part, .02), smoothstep(when, when.add(.08), nightU))), c9 = mix(col.mul(.45), vec3(.05), on);
  const {gap, k: image} = flipLook(p), c = c0.mul(stone).add(c1.mul(marble)).add(c2.mul(concrete)).add(c3.mul(shingle)).add(c4.mul(wood)).add(c5.mul(paint)).add(c6.mul(tile)).add(c7.mul(cloth)).add(c8.mul(metal)).add(c9.mul(lamp));
  m.colorNode = Fn(() => { If(gap.or(paint.mul(step(.4, part)).mul(step(A.g.mul(.62).add(B.g.mul(.38)), .405)).greaterThan(.5)), () => { Discard(); }); return c.mul(image).mul(mix(float(1), underRider(p), paint)); })();
  m.roughnessNode = float(.94).sub(marble.mul(.34)).sub(paint.mul(.38)).sub(tile.mul(.52)).sub(metal.mul(.52)).sub(damp.mul(stone).mul(.66)); m.metalnessNode = metal.mul(.25);
  const nearF = smoothstep(26, 5, dist), rough = stone.mul(.42).add(concrete.mul(.16)).add(wood.mul(.26)).add(marble.mul(.05)); const N = normalize(N0.add(vec3(A.g, B.g, G.g).sub(.5).mul(rough).mul(nearF).mul(1.1))); m.normalNode = toView(N);
  m.aoNode = mix(float(1), float(.62), cov); m.receivedShadowNode = Fn(([s]) => mix(s.mul(pastRider(p)), float(1), isFlip).mul(lit));
  // light that creeps round an edge against the sun, sails and lanterns that let it through, marble that holds it for a moment
  const V = normalize(p.sub(cameraPosition)), toSun = pow(max(dot(V, sunU), 0), 3), rim = pow(float(1).sub(abs(dot(N0, V))), 3), through = max(dot(N0.negate(), sunU), 0).mul(toSun.mul(.7).add(.3));
  const e = vec3(1, .64, .30).mul(c).mul(sunC.r).mul(rim.mul(toSun).mul(paint.max(concrete).mul(up).oneMinus()).mul(lit.mul(.8).add(.2)).mul(cloth.add(lamp).oneMinus()).mul(marble.mul(1.4).add(2.2)).add(through.mul(cloth).mul(1.15).mul(lit))).add(col.mul(on).mul(nightU.mul(.55).add(.62)));
  m.emissiveNode = e.mul(image).add(bodyC.mul(float(1).sub(image)));
  m.vertexNode = flipped(positionWorld, modelViewProjection);
  return m; })();
/** a mesh from a Craft. o: {name, max, min, noAO, shadow}. both(K, o) also makes the one with the small parts K.d */
export const put = (K, o = {}) => K.empty ? null : kitMesh(K.pack(), {mat: craftM, name: 'park', ...o});
export const both = (K, o = {}) => [put(K, o), put(K.d, {...o, name: (o.name ?? 'park') + ' small', noAO: true, shadow: false, max: o.fine ?? 90})];
/** the mirror image of a mesh in water that stands at height y */
export const mirror = (M, y, max = 170) => { if (!M) return null; const m = M.isInstancedMesh ? null : new THREE.Mesh(M.geometry, M.material); m.name = M.name + ' mirrored'; m.position.copy(M.position); m.quaternion.copy(M.quaternion); m.scale.copy(M.scale); m.matrixAutoUpdate = M.matrixAutoUpdate; m.updateMatrix(); m.castShadow = false; m.receiveShadow = true; m.userData = {flip: y, noAO: true, max}; if (!LIGHT) scene.add(m); return m; };   // the light version draws nothing twice
/** throws a mesh's shadow for another that has finer parts: only the lamp sees it (layer 2, see shared/picture.js). Whoever asks for one switches its .visible */
export const caster = M => { const m = new THREE.Mesh(M.geometry, M.material); m.name = M.name + ', its shadow'; m.position.copy(M.position); m.quaternion.copy(M.quaternion); m.scale.copy(M.scale); m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = true; m.receiveShadow = false; m.layers.set(2); m.userData = {always: true, noAO: true}; scene.add(m); return m; };
/** plain numbers for things that are drawn many times (shared/crowd.js): the places are real meters */
export const geoOf = K => { const P = K.p, A = K.al, n = P.length / 3, p = new Float32Array(n * 4), N = new Int8Array(n * 4), c = new Uint8Array(n * 4), k = K.pack(); for (let i = 0; i < n; i++) { p.set([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], (A[i] ?? 0) / 64], i * 4); } N.set(k.n); c.set(k.c); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 4)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setIndex(new THREE.BufferAttribute(k.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...k.mid), k.s * 1.74); return g; };
