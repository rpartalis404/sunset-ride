// WHAT THE WATER SHOWS OF THE SURFER who sits or lies in it: board, thighs and shins below the surface, bent where the light bends and lost in the green a little deeper; and the mirror image that breaks up in the ripples.
//   const soak = makeSoak(body)      soak.update(dt, ride, body, shown)   after the body has been posed
// The same nets as the surfer's own are drawn twice more. Every corner is put where one sees it ON the surface (Snell's law, or the law of the mirror), a hand's breadth nearer to the eye than the water: so the sheet of water never hides it, and whatever stands in front still does. Creates nothing while it runs.
import * as THREE from 'three/webgpu';
import {Fn, If, Discard, attribute, vec2, vec3, vec4, float, uniform, varyingProperty, positionLocal, normalLocal, modelWorldMatrix, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, mix, select, smoothstep, exp, floor, max, min, sqrt, uniformArray, dot, normalize, length} from 'three/tsl';
import {scene, sunU, fogU, fogSee} from '../shared/sky.js';
import {WET, ripple, rippleAt, ring, columns, FLAT} from './water.js';
import {LIGHT} from '../shared/device.js';
import {toWave, wave, X3, S3, SEA} from './shape.js';
const O = uniform(new THREE.Vector3()), N = uniform(new THREE.Vector3(0, 1, 0)), on = uniform(0), sq = x => x.mul(x);
/* how high the DRAWN water lies around the surfer: 7 x 7 heights, STEP meters apart, across and along the crests. (The sheet of the wave has a corner only every ten meters out here, so it is not quite the sea of the rules) */
const STEP = 1.1, SIDE = 7, HALF = 3, heights = uniformArray(new Array(SIDE * SIDE).fill(0), 'float');
const level = Fn(([p]) => { const a = p.x.sub(O.x), b = p.z.sub(O.z), i = a.mul(X3[0]).add(b.mul(X3[1])).div(STEP).add(HALF).clamp(0, SIDE - 1.001).toVar(), j = a.mul(S3[0]).add(b.mul(S3[1])).div(STEP).add(HALF).clamp(0, SIDE - 1.001).toVar(), I = floor(i).toVar(), J = floor(j).toVar(), k = J.mul(SIDE).add(I).toInt().toVar(), f = i.sub(I); return mix(mix(heights.element(k), heights.element(k.add(1)), f), mix(heights.element(k.add(SIDE)), heights.element(k.add(SIDE + 1)), f), j.sub(J)); }, {p: 'vec3', return: 'float'});
const X = new Float64Array(4), Y = new Float64Array(4), AT = [0, 0], one = new Float64Array(SIDE), two = new Float64Array(SIDE);
/** one column of the net, s along the crest: its height at SIDE places across, straight from corner to corner */
function column(out, x, s, from, k, n) { for (let r = 0; r < 4; r++) { const b = wave(s, from + (k + r) / n); X[r] = b[0]; Y[r] = b[1]; } const up = X[3] > X[0]; for (let i = 0; i < SIDE; i++) { const at = x + (i - HALF) * STEP; let r = 0; while (r < 2 && (up ? at > X[r + 1] : at < X[r + 1])) r++; out[i] = Y[r] + (Y[r + 1] - Y[r]) * (at - X[r]) / ((X[r + 1] - X[r]) || 1); } }
/** the heights of the sheet beside the place (x, s) of the wave's frame, u: where on the profile it lies */
function drawn(x, s, u) {
  const from = u < 0 ? -1 : 1, n = FLAT[u < 0 ? 0 : 1], k = Math.max(0, Math.min(n - 3, Math.floor((u - from) * n) - 1)), H = heights.array; let a = NaN, b = NaN;
  for (let j = 0; j < SIDE; j++) { const at = s + (j - HALF) * STEP; columns(at, AT); if (AT[0] !== a) column(one, x, a = AT[0], from, k, n); if (AT[1] !== b) column(two, x, b = AT[1], from, k, n); const w = (at - a) / ((b - a) || 1); for (let i = 0; i < SIDE; i++) H[j * SIDE + i] = SEA + one[i] + (two[i] - one[i]) * w; }
}
/** mirrored: the image in the mirror, else what lies under the surface. Two small programs instead of one large one, and each draws only the side of the skin that one sees (in a mirror the corners run the other way round) */
function material(mirrored) {
  const m = new THREE.MeshBasicNodeMaterial({transparent: true, side: mirrored ? THREE.BackSide : THREE.FrontSide, fog: false}); m.lights = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
  const id = mirrored ? 'M' : 'U', vP = varyingProperty('vec4', 'vSoakP' + id), vN = varyingProperty('vec4', 'vSoakN' + id);   // where on the surface, how deep or high | normal, meters of water the light comes through
  m.vertexNode = Fn(() => {
    const w = modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz.toVar(), h = level(w).toVar(), E = cameraPosition, H = E.y.sub(h).max(.25).toVar(), q = (mirrored ? w.y.sub(h) : h.sub(w.y)).toVar(), to = E.xz.sub(w.xz).toVar(), D = length(to).max(.1).toVar(), dir = to.div(D).toVar(), across = vec2(dir.y.negate(), dir.x), wet = q.max(0).toVar();
    const sinT = D.div(sqrt(sq(D).add(sq(H)))).div(1.34), cosT = sqrt(sq(sinT).oneMinus()).toVar();
    // first where a smooth surface would show it, then what the small waves make of it: under water things only waver, in the mirror they are drawn out and break
    const x = (mirrored ? D.mul(wet).div(H.add(wet)) : min(wet.mul(sinT).div(cosT), D.mul(.8))).toVar(), at = w.xz.add(dir.mul(x)).toVar(), g = rippleAt(at).add(ring(at).mul(.6)).toVar(), along = dot(g, dir).toVar(), side = dot(g, across).toVar();
    x.assign(mirrored ? x.mul(along.mul(4.2).add(1).clamp(.5, 1.7)) : x.add(along.mul(wet).mul(.55))); at.assign(w.xz.add(dir.mul(x)).add(across.mul(side).mul(mirrored ? wet.mul(1.8).add(.08) : wet.mul(.5))));
    const P = select(q.greaterThan(0), vec3(at.x, level(vec3(at.x, 0, at.y)), at.y), w).toVar(); vP.assign(vec4(P, q)); vN.assign(vec4(modelWorldMatrix.mul(vec4(normalLocal, 0)).xyz, wet.div(cosT)));
    return cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(mix(P, E, float(.055).sub(q.div(1.6).clamp(0, 1).mul(.03)).div(H.max(.5)).min(.09)), 1));   // nearer to the eye, as if it lay five centimeters higher: what is less deep lies on top
  })();
  const look = Fn(() => {
    const q = vP.w, W = vP.xyz; Discard(q.lessThan(0)); const to = cameraPosition.sub(W), dist = length(to).toVar(), V = to.div(dist).toVar(), g = ripple(W.xz).add(ring(W.xz)).toVar(), F = sq(sq(dot(normalize(N.sub(vec3(g.x, 0, g.y))), V).clamp(.03, 1).oneMinus())).mul(dot(N, V).clamp(.03, 1).oneMinus()).mul(.92).add(.02).toVar();   // F: share of the light that is mirrored
    const n = normalize(vN.xyz).toVar(), cloth = mix(attribute('color', 'vec3'), attribute('color2', 'vec3'), smoothstep(-.002, .002, attribute('aux', 'vec3').z)).toVar(), skin = smoothstep(0, .025, q).mul(on).toVar(), waver = dot(g, V.xz).toVar(), c = vec3(0).toVar(), a = float(0).toVar();
    if (mirrored) {   // the side that looks down, and with it the sky's shine is gone. whole: a small wave that leans over shows the sky in the middle of the body
      const edge = dot(n, vec3(V.x, V.y.negate(), V.z)).abs(), whole = smoothstep(.17, .05, waver.abs().add(q.mul(.035))).mul(smoothstep(.03, .50, edge.add(waver.mul(1.4)))).mul(exp(q.mul(-1.35))).mul(skin).toVar();   /* edge: where the body turns away from the eye the image frays, or it stood there like a cut-out */ c.assign(cloth.mul(WET.SHADE.mul(n.y.negate().mul(.3).add(.75)).add(WET.SUNLIGHT.mul(dot(n, sunU).max(0)).mul(.55))).mul(F).mul(whole)); a.assign(F.div(F.add(.035)).mul(.90).mul(whole));
    } else {   // light that went down through the green and came back up. The dark suit takes light away, the pale board gives some
      const thick = vN.w, down = exp(vec3(2.6, 1.40, 1.95).mul(q.mul(1.1).add(thick)).negate()); c.assign(cloth.mul(WET.SKY.mul(n.y.mul(.20).add(.36)).add(WET.GLOW.mul(.15))).mul(down).mul(F.oneMinus()).mul(waver.mul(2.6).add(.9).clamp(.35, 1.5)).mul(.86).mul(skin)); a.assign(F.oneMinus().mul(exp(thick.mul(-1.5))).mul(.34).mul(skin)); }
    If(fogU.greaterThan(0), () => { const f = fogSee(V.negate(), dist).toVar(); c.assign(mix(c, f.rgb.mul(a), f.a)); }); return vec4(c, a);
  })();
  m.colorNode = look.rgb; m.opacityNode = look.a; return m;
}
export function makeSoak(body) {
  if (LIGHT) return {meshes: [], heights: heights.array, on: 0, update() {}};   // the light version leaves the mirror image and the legs under water out: they are the whole surfer drawn twice more
  const mats = [material(false), material(true)], meshes = [], nets = [body.people.guy.mesh, body.people.girl.mesh, body.board.mesh]; let k = 0;
  for (const mirrored of [1, 0]) for (const of of nets) { const m = new THREE.Mesh(of.geometry, mats[mirrored]); m.name = mirrored ? 'surfer in the mirror' : 'surfer under water'; m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.renderOrder = mirrored ? -5 : -4; m.userData = {always: true, noAO: true, of}; m.visible = false; scene.add(m); meshes.push(m); }
  return {meshes, heights: heights.array, get on() { return k; },
    /** shown: is the sea there at all. Outside, waiting or paddling, and on the way out; on the wave itself the water is too steep for a mirror */
    update(dt, ride, body, shown) {
      const calm = shown ? Math.max(0, Math.min(1, (body.N.y - .972) / .02)) * (ride.mode === 'over' ? 0 : 1) : 0;   // a wave that lifts the surfer is no mirror: on its slope the image hung down like a pillar
      const want = shown && calm > .3 && !ride.fell && (ride.part === 'quiet' || ride.part === 'out' && ride.pt > .6 || ride.part === 'wave' && ride.mode === 'paddle' && ride.S.u < -.03) ? 1 : 0; k = want > k ? Math.min(1, k + dt / .5) : Math.max(0, k - dt / .22); if (!shown) k = 0; on.value = k * k * (3 - 2 * k) * calm; const o = body.o, n = body.N, live = k > .004;
      const [x, s] = toWave(o.x, o.z), p = body.place; if (live) { O.value.copy(o); N.value.copy(n); if (N.value.y < .3) N.value.set(0, 1, 0); const u = ride.S?.u ?? ride.u; if (ride.part !== 'out' && (u < 0 || u > 1)) drawn(x, s, u); else for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const a = (i - HALF) * STEP, b = (j - HALF) * STEP; heights.array[j * SIDE + i] = ride.level(o.x + X3[0] * a + S3[0] * b, o.z + X3[1] * a + S3[1] * b); } }
      const [x1, s1] = toWave(o.x + p.fx * .8, o.z + p.fz * .8); ring.at.value.set(x, s, x1 - x, s1 - s); ring.world.value.set(o.x, o.z, p.fx * .8, p.fz * .8); ring.k.value = on.value * (.75 + .25 * Math.sin(body.t * .9));
      for (const m of meshes) { const of = m.userData.of; m.visible = live && of.visible && of.parent !== null; if (m.visible) { m.matrix.copy(of.matrixWorld); m.matrixWorld.copy(of.matrixWorld); } }
    }};
}
