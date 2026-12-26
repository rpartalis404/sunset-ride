// UNDER WATER: two veils before the eye. One stands behind the rider and is the green water with its light from above; a thin one stands right before the lens and tints everything in between.
// A wavy waterline climbs the picture as the camera goes under, and runs down again as it comes up.
//   const veil = makeVeil(noise, WET)      veil.update(camera, height of the water at the camera, distance to the rider, white 0..1) -> true while the camera is wholly under water
import * as THREE from 'three/webgpu';
import {Fn, If, vec2, vec3, vec4, float, uniform, positionGeometry, varying, cameraProjectionMatrix, texture, mix, smoothstep, max, min, dot, normalize, pow, abs, sin, cos, atan, exp, length} from 'three/tsl';
import {scene, SUN} from '../shared/sky.js';
import {tU, ss, lerp} from '../shared/base.js';
import {noi} from '../shared/noise.js';
import {LIGHT} from '../shared/device.js';
const {tan, asin, min: lo, max: hi, sqrt, PI} = Math;
export function makeVeil(WET) {
  const line = uniform(-9), white = uniform(0), depth = uniform(0), X = uniform(new THREE.Vector3(1, 0, 0)), Y = uniform(new THREE.Vector3(0, 1, 0)), Z = uniform(new THREE.Vector3(0, 0, -1)), half = uniform(new THREE.Vector2(1, .6)), far = uniform(4), ray = uniform(new THREE.Vector3(0, 1, 0)), rx = uniform(new THREE.Vector3(1, 0, 0)), rz = uniform(new THREE.Vector3(0, 0, 1)), wholly = uniform(0), front = uniform(20), high = uniform(1), sea = uniform(new THREE.Vector2(-1, 0));   // front: meters from the eye to the edge of the white wave, out to sea
  const {SUNLIGHT, SKYLIGHT, GLOW} = WET, hex = h => vec3(...new THREE.Color(h).toArray()), at = varying(positionGeometry.xy, 'vVeil');
  // the lens edge: where water and air meet on the glass
  const edge = Fn(() => line.add(noi(vec2(at.x.mul(.16).add(tU.mul(.21)), tU.mul(.13))).r.sub(.5).mul(.34)).add(sin(at.x.mul(3.1).add(tU.mul(4.3))).mul(.018)).sub(at.y))();
  const water = clouds => Fn(() => {
    const V = normalize(X.mul(at.x.mul(half.x)).add(Y.mul(at.y.mul(half.y))).add(Z)).toVar(), up = V.y.toVar();
    const c = mix(mix(hex(0x06302f), hex(0x0f5a50), smoothstep(-.75, .05, up)), hex(0x3fae93), smoothstep(-.05, .85, up)).mul(SKYLIGHT).mul(mix(1.05, .62, depth)).toVar();
    // the sun stands steeper under water, and its light comes down in shafts that turn slowly
    const m = max(dot(V, ray), 0).toVar(), a = atan(dot(V, rx), dot(V, rz)).toVar(), /* (level 0: where the angle jumps from one end to the other, a smaller copy would draw a dashed line) */ shaft = noi(vec2(a.mul(.62), tU.mul(.021))).level(0).r.mul(1.5).sub(.35).mul(noi(vec2(a.mul(1.9), tU.mul(-.034).add(.4))).level(0).r.add(.45)).clamp(0, 1).toVar();
    c.addAssign(GLOW.mul(m.mul(m).mul(m).mul(.10).add(pow(m, 14).mul(.34)).add(shaft.mul(m).mul(m).mul(.36))));
    // overhead the bright, trembling skin of the water
    const s = V.xz.div(max(up, .12)).toVar(), n = noi(s.mul(.33).add(vec2(tU.mul(.05), tU.mul(-.04)))).r.sub(.5).mul(2.2).add(noi(s.mul(.9).sub(tU.mul(.09))).r.sub(.5).mul(1.2)).toVar(), web = float(1).sub(abs(n)).max(0).pow(9).toVar();
    c.addAssign(SUNLIGHT.mul(.5).add(SKYLIGHT.mul(.35)).mul(smoothstep(.18, .8, up)).mul(web.mul(.8).add(.10)).mul(mix(1, .5, depth)));
    // the white wave rolls over: a ceiling of bubbles that comes from the sea and passes toward the beach. Thin edges let the light through, thick heaps are shade
    if (LIGHT) { if (clouds) { const b = noi(vec2(atan(V.x, V.z).mul(.55), up.mul(.9).add(tU.mul(.11)))).level(0).r.mul(.7).add(noi(V.xz.div(max(up.add(.2), .1)).mul(.42).add(tU.mul(.13))).r.mul(.5)); c.assign(mix(c, SKYLIGHT.mul(vec3(.46, .72, .68)).add(SUNLIGHT.mul(m.mul(m).mul(.3))), smoothstep(.38, .78, b).mul(smoothstep(-.12, .12, up)).mul(white).mul(.85))); } }   // the light version: one layer of clouds of foam overhead
    else if (clouds) If(white.greaterThan(.002), () => {
      const hang = noi(vec2(atan(V.x, V.z).mul(.55), tU.mul(.11))).r.mul(.55).add(.62), way = min(hang.mul(high).div(max(up.add(.10), .012)), 60).toVar(), flat = V.xz.div(length(V.xz).max(.02)).mul(way).toVar(), al = dot(flat, sea.xy).toVar(), si = dot(flat, vec2(sea.y.negate(), sea.x)).toVar();
      const q = vec2(si, al.sub(front.mul(1.25))).mul(.105).toVar(), e = .035, fluff = p => noi(p).r.mul(1.0).add(noi(p.mul(2.3).add(.31)).r.mul(.62)).add(noi(p.mul(5.1).add(.17)).r.mul(.34)).add(noi(p.mul(3.7)).g.mul(.10)), b = fluff(q).toVar(), lift = b.sub(fluff(q.add(ray.xz.mul(e)))).mul(3.2).toVar();
      const band = smoothstep(front.sub(2.2), front.add(1.6), al.add(b.sub(1).mul(5))).mul(float(1).sub(smoothstep(front.add(5), front.add(17), al.add(b.sub(1).mul(-9))))).toVar(), k = band.mul(smoothstep(.52, .94, b.add(band.mul(.46)))).mul(smoothstep(-.10, .06, up)).mul(white.mul(3).min(1)).toVar(), thick = smoothstep(.8, 1.5, b.add(band.mul(.3))).toVar();
      const foam = SKYLIGHT.mul(mix(vec3(.60, .92, .84), vec3(.26, .42, .43), thick)).add(SUNLIGHT.mul(m.mul(m).mul(.42).add(.10)).mul(thick.oneMinus().mul(.8).add(.2))).mul(lift.add(1).clamp(.45, 1.7));
      c.assign(mix(c, foam, k.mul(.94)));
      c.assign(mix(c, SKYLIGHT.mul(vec3(.30, .52, .48)), smoothstep(.25, -.35, up).mul(white).mul(noi(at.mul(half).mul(.35).add(vec2(tU.mul(.2), tU.mul(.5)))).r.mul(1.2).sub(.25).clamp(0, 1)).mul(.42)));   // and what it pushes down with it
    });
    return c;
  })();
  // bubbles close to the lens
  const beads = Fn(() => { const p = at.mul(half).mul(vec2(5.5)).add(vec2(sin(tU.mul(1.7)).mul(.1), tU.mul(-1.15))).toVar(), i = p.floor().toVar(), r = noi(i.mul(vec2(.0713, .137)).add(.017)).toVar(), f = p.fract().sub(vec2(r.r, r.b).mul(.6).add(.2)).toVar(), d = length(f).div(r.g.mul(.055).add(.012)).toVar(); return smoothstep(1.05, .8, d).mul(smoothstep(.2, .95, d).mul(.75).add(.25)).mul(smoothstep(.50, .62, r.b.add(white.mul(.25)))); });
  const quad = new THREE.PlaneGeometry(2, 2), mesh = (name, order, make) => { const m = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, fog: false}); make(m); const o = new THREE.Mesh(quad, m); o.name = name; o.frustumCulled = false; o.renderOrder = order; o.userData = {always: true, noAO: true}; o.visible = false; scene.add(o); return o; };
  const put = z => cameraProjectionMatrix.mul(vec4(positionGeometry.x.mul(half.x).mul(z), positionGeometry.y.mul(half.y).mul(z), z.negate(), 1));
  let back, glass; if (LIGHT) {   // both panes with one program: the one behind the rider is marked by z = 1
    const one = new THREE.MeshBasicNodeMaterial({transparent: true, depthWrite: false, fog: false}), rear = positionGeometry.z; one.vertexNode = put(mix(float(.2), far, rear)); one.outputNode = Fn(() => {
      const deep = varying(rear, 'vRear'), w = smoothstep(-.012, .012, edge).toVar(), c = water(true).toVar(), b = beads().mul(deep.oneMinus()).toVar(), rim = smoothstep(.05, 0, abs(edge)).mul(wholly.oneMinus()).mul(deep.oneMinus()).toVar();
      c.addAssign(SKYLIGHT.mul(b).mul(.55)); c.assign(mix(c, SKYLIGHT.mul(1.05).add(SUNLIGHT.mul(.3)), rim.mul(.75))); return vec4(c, max(max(w.mul(mix(mix(1, .40, wholly), 1, deep)), b.mul(.8).mul(w)), rim.mul(.9))); })();
    const pane = (name, order, z) => { const g = quad.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, z); const o = mesh(name, order, () => {}); o.geometry = g; o.material = one; return o; }; back = pane('deep water', 60, 1); glass = pane('water on the lens', 62, 0);
  } else {
  back = mesh('deep water', 60, m => { m.vertexNode = put(far); m.colorNode = water(true); m.opacityNode = smoothstep(-.012, .012, edge); });
  glass = mesh('water on the lens', 62, m => { m.depthTest = false; m.vertexNode = put(float(.2)); m.outputNode = Fn(() => {
    const w = smoothstep(-.012, .012, edge).toVar(), c = water(false).toVar(), b = beads().toVar(), rim = smoothstep(.05, 0, abs(edge)).mul(wholly.oneMinus()).toVar();   // the bright rim where the water bends the light
    const k = w.mul(mix(1, .40, wholly)).toVar(); c.addAssign(SKYLIGHT.mul(b).mul(.55)); c.assign(mix(c, SKYLIGHT.mul(1.05).add(SUNLIGHT.mul(.3)), rim.mul(.75))); return vec4(c, max(max(k, b.mul(.8).mul(w)), rim.mul(.9))); })(); });
  }
  const e = new THREE.Vector3(), f = new THREE.Vector3(); let amount = 0, early = LIGHT ? 4 : 0;   // early: in the first pictures of the light version, behind the opening, both panes are drawn although nothing of them shows: so their program is there before the first dive
  return {back, front: glass, get line() { return line.value; },
    /** foam 0..1, roll: seconds since the white wave came up (it passes at 7.5 m a second), seaward: which way it comes from */
    update(cam, level, reach, foam, roll = 1, seaward = -PI / 2) {
      const h = cam.position.y - level, th = tan(cam.fov * PI / 360); cam.getWorldDirection(f); const v = (-h / .30 - tan(asin(f.y))) / th; line.value = hi(-9, lo(9, v)); const show = v > -1.4; back.visible = glass.visible = show || early-- > 0; amount = lerp(amount, ss(1.1, 1.6, v), 1); wholly.value = amount;
      if (!show) return false; cam.matrixWorld.extractBasis(X.value, Y.value, e); Z.value.copy(f); half.value.set(th * cam.aspect, th); far.value = reach; white.value = foam; depth.value = ss(0, 3, -h); high.value = hi(.4, -h); front.value = 9 - 7.5 * roll; sea.value.set(Math.sin(seaward), -Math.cos(seaward));
      const k = .75, y = sqrt(1 - k * k * (1 - SUN.y * SUN.y)); ray.value.set(SUN.x * k, y, SUN.z * k).normalize(); rx.value.crossVectors(ray.value, e.set(0, 1, 0)).normalize(); rz.value.crossVectors(rx.value, ray.value).normalize();   // the seam of the angle lies on the far side, below the sun
      return v > 1.45;
    }};
}
