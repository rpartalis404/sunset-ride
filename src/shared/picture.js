// THE PICTURE: one renderer, one camera, one pipeline for the whole game. From reference/street.html section 13 and ride.html section R9.
// Every frame:  picture.draw(seconds)  with picture.camera already placed.
// A place (street, woods, sea) hands over its settings with picture.usePlace({...}); nothing here is swapped or rebuilt at run time.
import * as THREE from 'three/webgpu';
import {pass, mrt, vec2, vec3, vec4, float, uniform, normalView, packNormalToRGB, unpackRGBToNormal, sample, screenUV, builtinAOContext, smoothstep, length, min, max, fract, sin, dot, texture, positionWorld, Fn, If, select} from 'three/tsl';
import {ssao} from 'three/addons/tsl/display/SSAONode.js';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {Q, R, lerp, clamp01, ss, tU, pxU, eyeU} from './base.js';
import {ease} from './ease.js';
import {breathe, unseen} from './breath.js';
import {LIGHT, GL} from './device.js';
const SHADE = LIGHT ? 1024 : 2048;   // how fine the sun's shadows are
import {scene, sun, KEY, sunAt, setEvening, placeFog, neutralSky, fogNow, fogU, fogMix, fogDepth, clearU, airU, setFogHeights, sunThru, skyDome, sunTurn, sunU, table} from './sky.js';
import {easyLight} from './easylight.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ---------- the rider's own light: a sharp little shadow map that follows, and a soft spot of shade that shows height ---------- */
const SPAN = 1.7;
const lampAt = uniform(V()), lampX = uniform(V(1)), lampY = uniform(V(0, 1)), lampZ = uniform(V(0, 0, 1));
const small = new THREE.RenderTarget(SHADE / 2, SHADE / 2, {type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter});
const lampCam = new THREE.OrthographicCamera(-SPAN, SPAN, SPAN, -SPAN, 1, 60), shapes = new THREE.Scene();
export const spot = {at: uniform(new THREE.Vector2()), dir: uniform(new THREE.Vector2(1, 0)), h: uniform(0), on: uniform(0), size: uniform(new THREE.Vector2(.13, .40))};
// how much of the sun reaches this point past the rider: 1 all of it. The city's shadow map has 6 cm per texel, this one 3 mm
export const pastRider = Fn(([p]) => {
  const q = p.sub(lampAt), r = dot(q, lampZ), u = vec2(dot(q, lampX), dot(q, lampY)).div(SPAN), out = float(1).toVar();
  If(u.x.abs().max(u.y.abs()).lessThan(1).and(r.greaterThan(-34)), () => {
    const blur = max(r.negate(), 0).mul(.006).add(.003).div(SPAN * 2), n = LIGHT ? 6 : 12, sum = float(0).toVar();   // softer the further it falls
    for (let i = 0; i < n; i++) { const k = Math.sqrt((i + .5) / n), t = i * 2.39996, h = texture(small.texture, vec2(u.x.mul(.5).add(.5), u.y.mul(-.5).add(.5)).add(vec2(Math.cos(t) * k, Math.sin(t) * k).mul(blur))).level(0).r; sum.addAssign(select(h.greaterThan(.05).and(h.sub(2.6).greaterThan(r.add(.014))), 1, 0)); }
    out.assign(sum.div(n).oneMinus());
  });
  return out;
});
// the shade right under board or wheels: multiply the ground's color with it
export const underRider = p => {
  const q = p.xz.sub(spot.at), h = spot.h, z = dot(q, spot.dir), x = q.x.mul(spot.dir.y).sub(q.y.mul(spot.dir.x)), g = v => v.mul(v);
  const deck = g(x.div(h.mul(.35).add(spot.size.x))).add(g(z.div(h.mul(.25).add(spot.size.y)))).negate().exp().mul(float(.66).div(h.mul(1.5).add(1)));
  const whole = dot(q, q).div(g(h.mul(.22).add(.46))).negate().exp().mul(float(.28).add(h.mul(.55).min(.36)).div(h.mul(.25).add(1)));   // the higher, the wider and at first the darker: it must be found at a glance
  return deck.mul(spot.on).oneMinus().mul(whole.mul(spot.on).oneMinus());
};
const shapeMat = new THREE.MeshBasicNodeMaterial({fog: false, side: THREE.DoubleSide}); shapeMat.colorNode = vec3(dot(positionWorld.sub(lampAt), lampZ).add(2.6)); shapes.matrixWorldAutoUpdate = false;
// a mesh of the rider also stands in a scene of its own that only the little lamp sees
export const castSmall = mesh => { const s = new THREE.Mesh(mesh.geometry, shapeMat); s.frustumCulled = false; s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false; s.userData.of = mesh; shapes.add(s); return s; };

/* ---------- the pipeline ---------- */
export const picture = {
  sun, scene, camera: null, renderer: null, stats: {triangles: 0, draws: 0}, solids: [], hour: 6, place: null,
  usePlace(p, soft = false) { Object.assign(this, {place: {...STREET, ...p}}); const c = sun.shadow.camera, b = this.place.box; Object.assign(c, {left: -b.side, right: b.side, top: b.up, bottom: -b.down, near: 5, far: b.far}); c.updateProjectionMatrix(); if (soft) return; setFogHeights(this.place.fogBase, this.place.fogTop); airU.value = this.place.air; bakedAt = 99; this.evening(this.hour); },
  /** on the way from one place to another (the title's flights): u from 0 to 1 */
  blend(a, b, u) { const p = this.place, A = {...STREET, ...a}, B = {...STREET, ...b}; for (const k of ['fogBase', 'fogTop']) p[k] = A[k].map((v, i) => lerp(v, B[k][i], u)); for (const k of ['lampMin', 'shadeTo', 'air']) p[k] = lerp(A[k], B[k], u); setFogHeights(p.fogBase, p.fogTop); airU.value = p.air; this.evening(this.hour); },
};
export const STREET = {name: 'street', fogBase: [34, 60], fogTop: [168, 206], air: 0, lampMin: 0, box: {side: 62, up: 26, down: 20, ahead: 56, back: 260, far: 420}, shadeTo: 110};

let rp, pre, ao, bl, pmrem, dome, env = null, bakedAt = 99, turnBaked = 0, parked = false;
const near1 = new THREE.Layers(); near1.set(1);

export async function openPicture({parent = document.body, ratio = 1.5} = {}) {
  // WebGL 2: three.js does not say that it wants the stronger one of two graphics chips, so the canvas is opened here
  let own = {}; if (GL) { const canvas = document.createElement('canvas'), context = canvas.getContext('webgl2', {antialias: false, alpha: true, depth: true, stencil: false, powerPreference: 'high-performance'}); if (context) own = {canvas, context}; }
  const renderer = new THREE.WebGPURenderer({antialias: false, powerPreference: 'high-performance', reversedDepthBuffer: true, forceWebGL: GL, ...own});   // near things stay sharp and the coast 45 km away does not flicker
  ratio = ease.open(r => { picture.ratio = Math.min(devicePixelRatio, r); renderer.setPixelRatio(picture.ratio); }, ratio); picture.ratio = Math.min(devicePixelRatio, +(Q.get('dpr') || ratio)); renderer.setPixelRatio(picture.ratio); renderer.setSize(innerWidth, innerHeight); parent.prepend(renderer.domElement);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; await renderer.init(); renderer.info.autoReset = false;
  // every shader program that is built from here on is counted. After the title is alive this number may not rise
  const device = renderer.backend.device; globalThis.__built = 0; device?.addEventListener?.('uncapturederror', e => globalThis.__trace?.('drawing', e.error?.message)); device?.lost?.then(i => { if (i.reason !== 'destroyed') globalThis.__lost?.(i.message); }); renderer.domElement.addEventListener('webglcontextlost', () => globalThis.__lost?.('WebGL'));
  // Safari's engine (every browser on an iPhone has it) loses the graphics chip at the first picture when a buffer with four samples lives only inside the chip ("transient attachment", which three.js uses where it finds it). So there it is an ordinary one
  if (device && navigator.vendor === 'Apple Computer, Inc.') { const make = device.createTexture.bind(device); device.createTexture = d => { if (d.usage & 32) d.usage &= ~32; return make(d); }; }
  if (device) for (const k of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createComputePipelineAsync', 'createShaderModule']) { const make = device[k].bind(device); device[k] = d => { globalThis.__built++; (globalThis.__builtNames ??= []).push(k + ' ' + (d.label ?? '')); return make(d); }; }
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .12, 90000); camera.layers.enable(1);
  // is the graphics chip done with everything it was given? WebGPU says so itself, WebGL is asked again and again
  const gl = renderer.backend.gl, asked = () => new Promise(r => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const look = () => { if (gl.isContextLost() || gl.clientWaitSync(s, 0, 0) !== gl.TIMEOUT_EXPIRED) { gl.deleteSync(s); r(); } else setTimeout(look, 1); }; setTimeout(look); });
  Object.assign(picture, {renderer, camera, gl: !device, queue: device?.queue ?? {onSubmittedWorkDone: asked}});
  unseen.turn = async () => { await picture.queue.onSubmittedWorkDone(); renderer.updateFrame(); };   // three.js begins a new picture only when the screen does. In a hidden tab the opening would draw everything into one and the same picture, and most programs would never be built
  if (LIGHT) easyLight(table); else { pmrem = new THREE.PMREMGenerator(renderer); dome = neutralSky(); }
  // contact shade first: a cheap normal pass of nearby solids feeds half-resolution SSAO, which then darkens only the ambient light
  // the light version does without: no soft contact shade, no glow around bright things. That is a third of the work, and what is left still looks like the same evening
  rp = new THREE.RenderPipeline(renderer); if (!LIGHT) { pre = pass(scene, camera, {type: THREE.UnsignedByteType}); pre.transparent = false; pre.setLayers(near1); pre.setMRT(mrt({output: packNormalToRGB(normalView)}));
  const nrm = sample(u => unpackRGBToNormal(pre.getTextureNode().sample(u))); ao = ssao(pre.getTextureNode('depth'), nrm, camera); ao.resolutionScale = .5; ao.radius.value = .9; ao.samples.value = 10; }
  const sp = pass(scene, camera, {samples: +(Q.get('ms') || 4)}); if (!Q.has('keep')) sp.renderTarget.storeMultisampledColorBuffer = sp.renderTarget.storeMultisampledDepthBuffer = false;   // four samples a pixel stay inside the graphics chip: only the finished picture is written to memory
  if (ao && !Q.has('noao')) sp.contextNode = builtinAOContext(ao.getTextureNode().sample(screenUV).r);
  const lit = vec4(min(sp.rgb, vec3(7)), 1); if (!LIGHT) { bl = bloom(lit, .28, .65, 1.0); bl.setResolutionScale(.25); }
  const vig = float(1).sub(smoothstep(.45, 1.05, length(screenUV.sub(.5).mul(vec2(1.15, 1)))).mul(.14));
  // half a step of grain, in fog only, hides the steps of 8 bits. fadeU dips the whole picture into the evening's color for a cut
  const grain = fract(sin(dot(screenUV, vec2(1271.7, 3113.1))).mul(43758.5)).sub(.5).mul(.006).mul(fogU);
  rp.outputNode = vec4((!bl || Q.has('nobloom') ? lit : lit.add(bl)).rgb.mul(picture.eye).mul(vig).add(grain).mul(picture.fade.oneMinus()).add(picture.fadeColor.mul(picture.fade)), 1);
  // the engine's filter turns five samples by a per-pixel noise, which shows as a fine screen of dots along every long shadow on a bright road. Four fixed samples, weighted to a tent of 3 by 3 texels, do not
  sun.shadow.filterNode = Fn(({depthTexture, shadowCoord}) => {
    const size = vec2(SHADE), at = shadowCoord.xy.mul(size).add(.5), f = at.fract(), from = at.floor().sub(.5), w = [f.mul(-2).add(3), f.mul(2).add(1)], o = [f.negate().add(2).div(w[0]).sub(1), f.div(w[1]).add(1)];
    const one = (x, y) => texture(depthTexture, from.add(vec2(o[x].x, o[y].y)).div(size)).compare(shadowCoord.z).mul(w[x].x).mul(w[y].y);
    return select(shadowCoord.z.lessThan(0).or(shadowCoord.z.greaterThan(1)), 1, one(0, 0).add(one(1, 0)).add(one(0, 1)).add(one(1, 1)).div(16));   // beyond the far end of the box there is no shadow (depth runs backwards here)
  });
  picture.usePlace({}); sun.shadow.camera.layers.mask = 5;
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; renderer.setSize(innerWidth, innerHeight); camera.updateProjectionMatrix(); });
  return picture;
}
/* the eye opens a little when it looks away from the sun, as every eye does: the woods and the hill on the bike's way up, the look back at the tower. In fog there is nothing to turn away from */
picture.eye = uniform(1); const eyeWas = V(); let eyeT = 0;
const openEye = (c, t) => { const h = Math.hypot(ahead.x, ahead.z) * Math.hypot(sunU.value.x, sunU.value.z), away = h > 1e-4 ? -(ahead.x * sunU.value.x + ahead.z * sunU.value.z) / h : 0, want = 1 + .30 * ss(-.05, .85, away) * (1 - fogNow.f), jump = eyeWas.distanceToSquared(c) > 600, dt = Math.max(0, Math.min(.1, t - eyeT)); eyeT = t; eyeWas.copy(c); picture.eye.value += (want - picture.eye.value) * (jump ? 1 : 1 - Math.exp(-dt / .55)); };
picture.fade = uniform(0); picture.fadeColor = uniform(new THREE.Color(0xe9a06a));

/* ---------- evening and fog: the light that everything shares. Baked soft light is baked again after half a degree ---------- */
const sideAxis = V(), upAxis = V();
picture.evening = at => {
  picture.hour = at; setEvening(at);
  const low = picture.place?.lampMin ?? 0; if (low) { const az = Math.atan2(KEY.x, -KEY.z) / R, el = Math.asin(KEY.y) / R; sunAt(az, Math.max(el + 2 * Math.min(1, low), low), KEY); }
  if (Math.abs(at - bakedAt) > .5 || Math.abs(sunTurn.deg - turnBaked) > 6 || Math.abs(fogNow.f - fogNow.baked) > .04 || (fogNow.f !== fogNow.baked && fogNow.f % 1 === 0)) { fogU.value = fogNow.f; fogNow.baked = fogNow.f; if (table) table.all(); else { env = pmrem.fromScene(dome, 0, .1, 200, {renderTarget: env}); scene.environment = env.texture; } bakedAt = at; turnBaked = sunTurn.deg; picture.onBake?.(); }
  // the lamp's own axes, for shadows that move in whole texels and for the rider's small lamp
  lampZ.value.copy(KEY); sideAxis.set(0, 1, 0).cross(KEY).normalize(); upAxis.crossVectors(KEY, sideAxis); lampX.value.copy(sideAxis); lampY.value.copy(upAxis);
};
picture.setFog = f => {
  fogNow.f = clamp01(f); picture.evening(picture.hour); const g = fogNow.g; fogU.value = fogNow.f; fogMix.value = g;
  if (bl) { bl.strength.value = lerp(.28, .42, g); bl.radius.value = lerp(.65, .9, g); bl.threshold.value = lerp(1, .86, g); ao.radius.value = lerp(.9, 1.5, g); ao.intensity.value = lerp(1, 1.35, g); }
  for (const o of picture.halos) o.visible = fogNow.f > 0;
};
picture.halos = [];
picture.before = [];   // whoever moves with the camera (trees, undergrowth, far crowds) is asked here before every picture

/* ---------- what is drawn: every mesh may say from how far (.min) to how far (.max) it is worth drawing ---------- */
picture.gather = () => { picture.solids.length = 0; scene.traverse(o => { if (!o.isMesh || o.userData.always) return; if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); } else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.updateWorldMatrix(true, false); o.userData.ball = (o.boundingSphere || o.geometry.boundingSphere).clone(); if (!o.isInstancedMesh) o.userData.ball.applyMatrix4(o.matrixWorld); picture.solids.push(o); }); };
picture.mask = null;   // one entry for every solid: 0 where it cannot be seen from here (src/world/seen.js). It may still throw a shadow into the picture: then only the lamp sees it, on layer 2
const cull = p => {
  const near = lerp(.7, 1, clearU.value), shadeTo = lerp(picture.place.shadeTo * .64, picture.place.shadeTo, clearU.value), mask = picture.mask, b = picture.place.box, lit = sun.shadow.autoUpdate, mx = p.x + ahead.x * b.ahead, my = p.y + ahead.y * b.ahead, mz = p.z + ahead.z * b.ahead;
  for (let i = 0; i < picture.solids.length; i++) {
    const o = picture.solids[i], u = o.userData; if (u.proxy) { u.seen = !mask || !!mask[i]; o.visible = false; continue; } if (u.off) { o.visible = false; continue; }
    if (mask && !mask[i]) {
      if (!lit || !o.castShadow) { o.visible = false; continue; } const s = u.ball, dx = s.center.x - mx, dy = s.center.y - my, dz = s.center.z - mz, r = s.radius + 5, a = dx * sideAxis.x + dy * sideAxis.y + dz * sideAxis.z, h = dx * upAxis.x + dy * upAxis.y + dz * upAxis.z, l = dx * KEY.x + dy * KEY.y + dz * KEY.z;
      o.visible = Math.abs(a) < b.side + r && h < b.up + r && h > -b.down - r && l < b.back + r && l > b.back - b.far - r; o.layers.mask = 4; continue;
    }
    if (o.layers.mask & 4) o.layers.mask = 1;
    const s = u.ball; if (u.moves) tmp.setFromMatrixPosition(o.matrixWorld); else tmp.copy(s.center);   // the ball lies in the world. What moves counts from its own zero point
    const q = Math.max(0, tmp.distanceTo(p) - s.radius), k = u.noAO ? u.max <= 240 ? near * ease.small : near : 1;
    o.visible = (!u.max || q < u.max * k) && (!u.min || q >= u.min * k) && (!fogNow.f || fogDepth(p, tmp, q) < 6.5);
    if (q < shadeTo && !u.noAO) o.layers.enable(1); else o.layers.disable(1);
  }
};
const tmp = V(), ahead = V(), mid = V(), shadeAt = V(0, -9e9, 0); let odd = 0;
picture.rider = null;   // {center: Vector3} while somebody rides
picture.draw = t => {
  const {camera, renderer, place} = picture, c = camera.position; camera.updateMatrixWorld(); tU.value = t; eyeU.value.copy(c); skyDome.position.copy(c); placeFog(c, t); const lit = sun.shadow.autoUpdate; if (lit) { if (ease.shade > 1 && ++odd % ease.shade && c.distanceToSquared(shadeAt) < 36) sun.shadow.autoUpdate = false; else shadeAt.copy(c); }   /* on a slower computer the sun's shadows are drawn for every second picture (ease.js) */
  table?.step(); for (const f of picture.before) f(c, camera, t); camera.getWorldDirection(ahead); openEye(c, t); cull(c); picture.forced?.();
  pxU.value = 2 * Math.tan(camera.fov * R / 2) / renderer.domElement.height;
  // the shadow map moves with the camera in whole texels, or every edge on the road would crawl
  const b = place.box; mid.copy(c).addScaledVector(ahead, b.ahead);
  const s1 = 2 * b.side / SHADE, s2 = (b.up + b.down) / SHADE, x1 = mid.dot(sideAxis); mid.addScaledVector(sideAxis, Math.round(x1 / s1) * s1 - x1); const x2 = mid.dot(upAxis); mid.addScaledVector(upAxis, Math.round(x2 / s2) * s2 - x2);
  sun.target.position.copy(mid); sun.position.copy(mid).addScaledVector(KEY, b.back);
  if (lit) parked = false; else { mid.y -= 9000; sun.target.position.y -= 9000; sun.position.y -= 9000; if (!parked) sun.shadow.needsUpdate = parked = true; }   // no sun: the shadow box waits 9 km underground, where every lookup is skipped
  if (picture.rider) {
    const g = picture.rider.center; lampAt.value.copy(g); lampCam.position.copy(g).addScaledVector(KEY, 20); lampCam.up.set(0, 1, 0); lampCam.lookAt(g);
    for (const s of shapes.children) { s.matrixWorld.copy(s.userData.of.matrixWorld); s.visible = s.userData.of.visible; }
    renderer.setRenderTarget(small); renderer.render(shapes, lampCam); renderer.setRenderTarget(null);
  } else lampAt.value.set(0, -9000, 0);
  renderer.info.reset(); rp.render(); const r = renderer.info.render; if (r.drawCalls > 2) { picture.stats.triangles = r.triangles; picture.stats.draws = r.drawCalls; }   // (two pictures within one tick of the browser: the second only shows the first again)
    // autoReset is off: one frame has several passes and all of them count
};

/* ---------- behind the opening picture: every program the game will ever need is built once ----------
   A program belongs to a material, the set of data its mesh brings along, and the passes it appears in. For each such kind the smallest mesh is shown, wherever it stands, and what is hidden is shown for that one moment. */
const kindOf = o => { const g = o.geometry, a = g.attributes; return [o.material.uuid ?? o.material.map(m => m.uuid).join(), o.isInstancedMesh ? 'i' + (o.instanceColor ? 'c' : '') : '', o.castShadow ? 's' : '', o.receiveShadow ? 'r' : '', o.userData.noAO ? '' : 'a', o.matrixWorld.determinant() < 0 ? 'm' : '', g.index ? 'x' : '', Object.keys(a).sort().map(k => k + a[k].itemSize + (a[k].array ?? a[k].data?.array)?.constructor.name + (a[k].normalized ? 'n' : '') + (a[k].isInstancedBufferAttribute || a[k].data?.isInstancedInterleavedBuffer ? 'i' : '')).join()].join('|'); };
picture.forced = null;
/** Behind the opening nobody looks yet. There the programs are ordered all at once and built side by side on every core of the computer, and what has none yet is left out of the picture. On a first visit that is the longest part of the wait.
 *  picture.rush(true) before the first picture; await picture.built(say) when all are ordered; picture.rush(false): from then on a picture waits for its program again */
picture.rush = on => {
  const B = picture.renderer.backend; if (!on) { if (picture.jobs) { delete B.createRenderPipeline; delete B.draw; delete B.destroyPipeline; picture.jobs = null; } return; }
  const jobs = picture.jobs = {n: 0, done: 0}, make = B.createRenderPipeline, draw = B.draw, kill = B.destroyPipeline, young = new Map();   // young: still being built. WebGL must not throw one of them away before it is done, or three.js asks for it forever
  B.createRenderPipeline = function (o, p) { if (p) return make.call(B, o, p); const own = []; make.call(B, o, own); for (const q of own) { jobs.n++; young.set(o.pipeline, q); const over = () => { jobs.done++; young.delete(o.pipeline); }; q.then(over, over); } };
  B.destroyPipeline = function (p) { const q = young.get(p); if (q) q.then(() => kill.call(B, p)); else kill.call(B, p); };
  B.draw = function (o, info) { const d = B.get(o.pipeline); if (d.pipeline || d.error) draw.call(B, o, info); };
};
picture.built = async (say = () => {}, longest = 1e9) => { const j = picture.jobs, t0 = performance.now(); while (j && j.done < j.n && performance.now() - t0 < longest) { say(j.done, j.n); await new Promise(r => setTimeout(r, 70)); } };
picture.kinds = () => { const M = new Map(); scene.updateMatrixWorld();   /* (a mirrored thing turns its triangles around: a program of its own) */ scene.traverse(o => { if (!o.isMesh || !o.material) return; if (LIGHT && o.material.transparent && o.material.side === THREE.DoubleSide) o.material.forceSinglePass = true;   /* backs and fronts in one go: one program instead of two */ const k = kindOf(o), n = (o.geometry.index ?? o.geometry.attributes.position).count * (o.isInstancedMesh ? .001 * Math.max(1, o.count) : 1), was = M.get(k); if (!was || n < was.n) M.set(k, {o, n}); }); picture.kindsNow = M; return [...M.values()].map(v => v.o); };
picture.warm = async (frame, say = () => {}, budget = 12) => {
  const all = picture.kinds(), next = breathe; let k = 0;
  while (k < all.length) {
    const t0 = performance.now(), some = []; do { some.push(all[k++]); } while (k < all.length && some.length < 6 && performance.now() - t0 < budget);
    const was = some.map(o => { const up = []; for (let q = o; q; q = q.parent) up.push([q, q.visible]); return {o, up, cut: o.frustumCulled, n: o.count, g: o.geometry.instanceCount, layers: o.layers.mask}; });
    picture.forced = () => { for (const {o, up} of was) { for (const [q] of up) q.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && o.count < 1) o.count = 1; if (o.geometry.isInstancedBufferGeometry && !(o.geometry.instanceCount > 0)) o.geometry.instanceCount = 1; if (!o.userData.noAO) o.layers.enable(1); } };
    frame(); picture.forced = null; for (const w of was) { for (const [q, v] of w.up) q.visible = v; w.o.frustumCulled = w.cut; if (w.o.isInstancedMesh) w.o.count = w.n; if (w.o.geometry.isInstancedBufferGeometry) w.o.geometry.instanceCount = w.g; w.o.layers.mask = w.layers; }
    say(k, all.length); await next();
  }
  return all.length;
};
/** The light version: every program of this one ride before the ride begins, and as early as possible: what stands there already is ordered while the rest is still being built. Each kind of thing is shown alone, to a camera that sees nothing else.
 *  one: Safari translates one program after the other and holds the page while it is at it. Ordered all together they would freeze the menu for many seconds; so there the next one follows when the last one is done */
const known = new Set();
picture.each = async (frame, say = () => {}, one = false) => {
  picture.kinds(); const all = [...picture.kindsNow].filter(([k]) => !known.has(k)), {camera, renderer} = picture, lamp = sun.shadow.camera, ALONE = 1 << 5, j = picture.jobs, nap = ms => new Promise(r => setTimeout(r, ms)); scene.traverse(o => { if (o.isLight) o.layers.mask |= ALONE; });   // the lamps belong to every program: a thing seen without them would be translated once more later
  for (let i = 0; i < all.length;) {
    const some = all.slice(i, i += one ? 1 : 5).map(([k, {o}]) => { known.add(k); const up = []; for (let q = o; q; q = q.parent) up.push([q, q.visible]); return {o, up, cut: o.frustumCulled, n: o.count, g: o.geometry.instanceCount, layers: o.layers.mask}; }), eye = camera.layers.mask, low = lamp.layers.mask;
    picture.forced = () => { for (const {o, up} of some) { for (const [q] of up) q.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && o.count < 1) o.count = 1; if (o.geometry.isInstancedBufferGeometry && !(o.geometry.instanceCount > 0)) o.geometry.instanceCount = 1; o.layers.mask |= ALONE; } camera.layers.mask = lamp.layers.mask = ALONE; };
    renderer.updateFrame(); frame(); picture.forced = null; camera.layers.mask = eye; lamp.layers.mask = low; for (const {o, up, cut, n, g, layers} of some) { for (const [q, v] of up) q.visible = v; o.frustumCulled = cut; if (o.isInstancedMesh) o.count = n; if (o.geometry.isInstancedBufferGeometry) o.geometry.instanceCount = g; o.layers.mask = layers; }
    say(Math.min(i, all.length), all.length); await nap(0); if (one) for (const t = performance.now(); j && j.done < j.n && performance.now() - t < 9000;) await nap(8);
  }
  return all.length;
};
// GPU time of n frames, for measuring
picture.gpu = async (frame, n = 40) => {
  const g = new THREE.GPUTimer(picture.renderer), o = []; for (let k = 0; k < n; k++) { g.begin(); frame(k); const r = await g.end(); if (r && k > 8) o.push(r.delta); await new Promise(r => requestAnimationFrame(r)); }
  o.sort((a, b) => a - b); return {median: +o[o.length >> 1]?.toFixed(2), p90: +o[o.length * .9 | 0]?.toFixed(2), size: picture.renderer.domElement.width + 'x' + picture.renderer.domElement.height, ...picture.stats};
};
picture.debug = () => ({ao, bl, rp, pre, small, sunThru});
