// ONE MATERIAL FOR EVERYTHING BUILT (houses, posts, cars, train, shops, huts), switched by the material number in each corner, and the things that go with a kit: halos, lamp glows, lettered cards, wires.
import * as THREE from 'three/webgpu';
import {Fn, If, uniform, vec2, vec3, float, attribute, varying, uv, abs, max, step, fract, floor, sin, mix, dot, length, normalize, pow, exp, select, reflect, clamp, smoothstep, positionLocal, positionWorld, normalWorld, normalWorldGeometry, cameraPosition} from 'three/tsl';
import {noi} from './noise.js';
import {pxU} from './base.js';
import {KEY, scene, skyNow, nightU, fogU, fogMix, sunU, sunC, clearTo, depthN, blaze, caught} from './sky.js';
import {picture} from './picture.js';
import {LIGHT, TOUCH} from './device.js';
import {letGo, once} from './lean.js';
import {lite} from './kit.js';
lite.once = LIGHT;   // in the light version a kit is packed once and then keeps nothing
const keyU=uniform(KEY);   // toward the lamp
function paintMaterial(moving){const col=attribute('color','vec4'),mId=varying(col.a.mul(255/28)),vCol=varying(col.rgb.mul(col.rgb).mul(2)),isM=k=>step(abs(mId.sub(k)),float(.4)),p=moving?varying(positionLocal):positionWorld,when=mId.sub(4).mul(3.8),on=isM(4).mul(smoothstep(when,when.add(.08),nightU)),off=isM(4).sub(on);
 const hm=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide}),flat=p.xz.mul(mix(.35,.42,isM(5))),
  // the coordinates are picked by material before sampling, so two reads do the work of six
  wallN=moving?varying(attribute('normal','vec3')):normalWorldGeometry,along=vec2(p.x.mul(wallN.z).sub(p.z.mul(wallN.x)),p.y).mul(.62),fine=noi(mix(mix(along,flat,max(isM(5),smoothstep(.6,.7,abs(wallN.y)))),p.xz.mul(.55).add(p.y.mul(.43)),isM(7))).g.sub(.5),broad=noi(mix(vec2(p.x.add(p.z).mul(.021),p.y.mul(.03)),p.xz.mul(.045),max(isM(5),isM(7)))).r.sub(.5);
 let c=vCol.mul(float(1).add(fine.mul(.10).add(broad.mul(.10)).mul(isM(0))));
 c=c.mul(mix(vec3(1),vec3(.80,.97,1.24).mul(float(1).add(fine.mul(.45)).add(broad.mul(.32))),isM(5)));   // gravel is laid slightly blue, or a five degree sun turns it to terracotta
 c=c.mul(mix(float(1),fine.mul(1.9).add(.98),isM(7))).mul(mix(float(1),float(.62),isM(6)));c=mix(c,vec3(.05,.045,.045),off);
 c=mix(c,max(mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.22),0).mul(.94),fogU.mul(isM(0).add(isM(2)).add(isM(3))));hm.colorNode=c;
 // a wall that the low sun only grazes would show the steps of the shadow picture as upright stripes: there the shadow is asked for a hand's breadth in front of the wall
 hm.receivedShadowPositionNode=positionWorld.add(normalWorldGeometry.mul(smoothstep(.34,.06,abs(dot(normalWorldGeometry,keyU))).mul(.13)));hm.roughnessNode=float(.93).sub(isM(1).add(off).mul(.86)).sub(isM(2).mul(.45)).sub(isM(3).mul(.2)).sub(isM(6).mul(.5));
 // glass mirrors the real sky color, more so at a glancing angle. The dulled reflection dome alone would make it dead black
 const V=normalize(positionWorld.sub(cameraPosition)),fr=pow(float(1).sub(abs(dot(normalWorld,V))),4),glassy=isM(1).add(isM(6).mul(.45)).add(off.mul(.8)),mirror=select(glassy.greaterThan(.1),skyNow(reflect(V,normalWorld)).mul(vec3(.72,.95,1.15)).mul(fr.mul(.55).add(.055)).mul(glassy),vec3(0)),back=pow(max(dot(V,sunU),0),2).mul(pow(float(1).sub(abs(dot(normalWorld,V))),2));
 const own=fract(sin(dot(floor(positionWorld.mul(.42)),vec3(12.99,78.23,37.72))).mul(4375.85)),fire=select(blaze.greaterThan(0).and(isM(1).greaterThan(.5)),vec3(1,.43,.09).mul(caught(positionWorld.y,own)).mul(clamp(normalWorldGeometry.x.abs().sub(.45).mul(3),0,1)).mul(step(.22,own)).mul(own.mul(6).add(5)),vec3(0));   // before the fourth wave every west window catches the sun
 hm.emissiveNode=fire.add(vCol.mul(on).mul(nightU.mul(.55).add(.62)).add(mirror).add(vec3(.75,.40,.09).mul(sunC.r).mul(back).mul(isM(7)).mul(smoothstep(.98,.7,normalWorld.y)).mul(.8)));
 return hm}
/** the light version's: one short program for all of it, houses, shops, trains and tables. The grain lies only on stucco, gravel and leaves, so nothing slides over a train that drives past. The mirror in the windows is that of every smooth thing (easylight.js) */
function shortPaint() { const col = attribute('color', 'vec4'), id = varying(col.a.mul(255 / 28)), v = varying(col.rgb.mul(col.rgb).mul(2)), between = (a, b) => step(a, id).mul(step(id, b)), p = positionWorld, leaf = step(6.5, id).toVar(), lamp = between(3.6, 4.5), when = id.sub(4).mul(3.8), on = lamp.mul(smoothstep(when, when.add(.08), nightU)).toVar(), dull = step(id, .5).add(between(4.6, 5.5)).add(leaf), grain = noi(vec2(p.x.add(p.z), p.y.add(p.z.mul(.6))).mul(.55)).g.sub(.5).mul(dull).mul(leaf.mul(1.3).add(.16));
  const m = new THREE.MeshStandardNodeMaterial({side: THREE.DoubleSide}); m.colorNode = v.mul(grain.add(1)).mul(lamp.mul(on.oneMinus()).mul(-.9).add(1)); m.roughnessNode = float(.93).sub(between(.5, 1.5).mul(.70)).sub(between(1.5, 2.5).mul(.40)); m.receivedShadowPositionNode = p.add(normalWorldGeometry.mul(.07));
  m.emissiveNode = v.mul(on).mul(nightU.mul(.55).add(.62)).add(vec3(.20, .125, .03).mul(sunC.r).mul(pow(max(dot(normalize(p.sub(cameraPosition)), sunU), 0), 3)).mul(leaf).mul(v.g.mul(3).min(1)).mul(smoothstep(.98, .7, abs(normalWorldGeometry.y)))); return m; }
export const paintM = LIGHT ? shortPaint() : paintMaterial(false), movingM = LIGHT ? paintM : paintMaterial(true);   // movingM: the same for things that drive or are drawn many times (its noise sticks to the thing, not to the world)
/** the light version keeps nothing twice (lean.js) */
export const slim = m => { if (LIGHT) m.onAfterRender = letGo; return m; };
/** a mesh from kit.pack(). o: {name, max, min, noAO, shadow, mat} */
export function kitMesh(k, {name = 'built', max = 0, min = 0, noAO = false, shadow = true, mat = paintM, into = scene} = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(k.p, 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(k.n, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(k.c, 4, true)); g.setIndex(new THREE.BufferAttribute(k.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), k.r ? k.r / k.s : 1.733);
  const m = new THREE.Mesh(g, mat); m.name = name; m.position.fromArray(k.mid); m.scale.setScalar(k.s); m.castShadow = shadow; m.receiveShadow = true; m.userData = {max, min, noAO}; m.matrixAutoUpdate = false; m.updateMatrix(); into?.add(m); return slim(m);
}
const lists = (...L) => { const o = {}; for (const V of L) for (const k in V) { const base = o.p ? o.p.length / 3 : 0; if (k === 'i') continue; (o[k] ??= []); for (const x of V[k]) o[k].push(x); if (k === 'p') { o.i ??= []; for (const x of V.i) o.i.push(x + base); } } return o; }, F32 = (a, n) => new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n), geo = (V, sizes) => { const g = new THREE.BufferGeometry(); for (const [k, [name, n]] of Object.entries(sizes)) g.setAttribute(name, F32(V[k], n)); g.setIndex(new THREE.BufferAttribute(V.i instanceof Uint32Array ? V.i : new Uint32Array(V.i), 1)); return g; };
export const joinLists = lists;
/** small bright pools around lanterns on the walls */
const glowM = (() => { const gm=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide,forceSinglePass:true}),f=max(float(1).sub(length(uv())),0);gm.colorNode=vec3(1,.46,.13).mul(f.mul(f)).mul(nightU.mul(.5).add(.14)).mul(clearTo(.7)); return gm; })();
export const glowMesh = V => { const m = new THREE.Mesh(geo(V, {p: ['position', 3], u: ['uv', 2]}), glowM); m.name = 'lantern glow'; m.userData = {noAO: true, max: LIGHT ? 160 : 260}; scene.add(m); return slim(m); };
/** light that hangs in the fog in front of lit windows. picture.js shows halos only in fog, so they are free on a clear evening */
const faint=(o,far)=>{const e=o.sub(cameraPosition),l=length(e);return exp(depthN(e.div(l),l).mul(-far))};
const haloM = (() => { const m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide,forceSinglePass:true}),mid=attribute('mid','vec3'),when=attribute('on','float').mul(3.8),bright=faint(mid,.75).mul(smoothstep(when,when.add(.08),nightU)).mul(fogMix).mul(smoothstep(4,45,length(mid.sub(cameraPosition))).mul(.7).add(.3)).toVar(),b=varying(bright),t=varying(uv()),f=max(float(1).sub(length(t)),0);
  m.positionNode=mix(mid,positionLocal,step(.03,bright));m.colorNode=vec3(1,.55,.20).mul(f.mul(f).mul(.42)).mul(b); return m; })();
export const haloMesh = V => { const m = new THREE.Mesh(geo(V, {p: ['position', 3], u: ['uv', 2], m: ['mid', 3], on: ['on', 1]}), haloM); m.name = 'window halos'; m.visible = false; m.userData = {noAO: true, max: 320}; picture.halos.push(m); scene.add(m); return slim(m); };
/** street lamps in the fog: o = lamp heads as [x, y, z, ...]. A soft ball of light with a cone below it, always turned to the camera */
const lampM = (() => { const m=new THREE.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide,forceSinglePass:LIGHT}),to=positionLocal.xz.sub(cameraPosition.xz),l=length(to).toVar(),bright=faint(positionLocal,.75).mul(smoothstep(.55,1.05,nightU)).mul(fogMix).mul(smoothstep(2,9,l)).toVar();
  const size=clamp(l.div(34),.42,1).mul(3.8).mul(step(.012,bright)),q=attribute('q','vec2').mul(size),p=varying(q),b=varying(bright);
  m.positionNode=positionLocal.add(vec3(to.y.negate().div(l),0,to.x.div(l)).mul(q.x)).add(vec3(0,q.y,0));   // an upright card that turns to the camera
  const s=varying(size),r=length(p),rim=smoothstep(s,s.mul(.25),r),down=max(p.y.negate(),0),cone=exp(p.x.div(down.mul(.42).add(.22)).pow2().negate()).mul(exp(down.mul(-.32))).mul(smoothstep(0,.5,down)).mul(smoothstep(s.mul(1.85),s.mul(.25),down)).mul(smoothstep(s,s.mul(.5),abs(p.x)));
  m.colorNode=vec3(1,.60,.27).mul(b).mul(float(.014).div(r.mul(r).add(.02)).add(exp(r.mul(-1.6)).mul(.40)).add(exp(r.mul(-.6)).mul(.17)).mul(rim).add(cone.mul(.26))); return m; })();
export const lampHalos = list => { const V = {o: [], q: [], i: []}; for (const o of list) { const k = V.o.length / 3; for (const [x, y] of [[-1, -1.9], [1, -1.9], [1, 1], [-1, 1]]) { V.o.push(...o); V.q.push(x, y); } V.i.push(k, k + 1, k + 2, k, k + 2, k + 3); } const m = new THREE.Mesh(geo(V, {o: ['position', 3], q: ['q', 2]}), lampM); m.name = 'lamp halos'; m.frustumCulled = false; m.visible = false; m.userData.noAO = true; picture.halos.push(m); scene.add(m); return m; };
/** hanging wires, each a list of points: a 2 to 3 cm wire is thinner than a pixel beyond about 20 m and breaks into dashes, so it is widened to one pixel and faded by the same ratio */
const wireM = (() => { const m = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: LIGHT, fog: !LIGHT}), raw = attribute('position', 'vec3'), w = max(length(raw.sub(cameraPosition)).mul(pxU).mul(.62), .013); m.positionNode = raw.add(attribute('side', 'vec3').mul(w)); m.colorNode = vec3(.035, .030, .034); m.opacityNode = varying(clamp(float(.013).div(w).mul(1.5), .16, 1).mul(LIGHT ? exp(length(raw.sub(cameraPosition)).mul(fogU).mul(-.018)) : 1)); return m; })();   // (the light version's wires fade in the fog instead of taking its color)
export function wireMesh(lines, max = 0) {
  const V = {p: [], o: [], i: []}; for (const l of lines) for (let q = 1; q < l.length; q++) { const a = l[q - 1], b = l[q], dx = b[0] - a[0], dz = b[2] - a[2], n = Math.hypot(dx, dz) || 1; for (const o of LIGHT ? [[0, 1, 0]] : [[-dz / n, 0, dx / n], [0, 1, 0]]) { const k = V.p.length / 3; V.p.push(...a, ...b, ...b, ...a); V.o.push(-o[0], -o[1], -o[2], -o[0], -o[1], -o[2], ...o, ...o); V.i.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
  const m = new THREE.Mesh(geo(V, {p: ['position', 3], o: ['side', 3]}), wireM); m.name = 'wires'; m.userData = {noAO: true, max}; m.renderOrder = 3; scene.add(m); return slim(m);
}
/** a canvas w x h to paint on (cv.g). In the light version it has half as many points each way, and the painter does not notice */
export const canvas = (w, h) => { const cv = document.createElement('canvas'), k = TOUCH ? .38 : LIGHT ? .5 : 1; cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.g = cv.getContext('2d'); if (k < 1) cv.g.scale(cv.width / w, cv.height / h); return cv; };
/** a picture made of letters. draw(g, w, h) paints on a canvas; the result is a material for kit.card lists */
export function letters(w, h, draw) { const cv = canvas(w, h); draw(cv.g, w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LIGHT ? 4 : 8; once(t); return new THREE.MeshStandardNodeMaterial({map: t, roughness: .5, alphaTest: .5}); }
export const cardMesh = (V, mat, max = 0) => { const m = new THREE.Mesh(geo(V, {p: ['position', 3], n: ['normal', 3], u: ['uv', 2]}), mat); m.name = 'signs'; m.castShadow = !LIGHT; m.userData = {max}; scene.add(m); return slim(m); };
