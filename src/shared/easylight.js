// THE LIGHT VERSION'S LIGHT. The full version lights every surface the way films do. That is long: an iPhone needs about a second to translate one such program, and there are dozens in a single view.
// This one keeps what one sees on this evening: the warm lamp with its shadow, the soft light of the whole sky from six sides (airtable.js), a shine toward the sun, and the sky in what is smooth (windows, cars, wet sand). It leaves out light that bounces inside a surface, and the many blurred copies of the sky.
//   easyLight(table)   once, before the first material is translated: from then on every standard material uses it
import * as THREE from 'three/webgpu';
import {vec3, dot, max, mix, normalize, smoothstep, exp2, reflect, positionViewDirection, normalView, normalWorld, positionWorld, cameraPosition, diffuseContribution, specularColorBlended, roughness} from 'three/tsl';
const OVER_PI = 1 / Math.PI;
export function easyLight(table) {
  class EasyLight extends THREE.LightingModel {
    constructor(rough) { super(); this.rough = rough; }
    direct({lightDirection, lightColor, reflectedLight}) {
      const nl = dot(normalView, lightDirection).clamp().toVar(), E = nl.mul(lightColor).toVar(); reflectedLight.directDiffuse.addAssign(E.mul(diffuseContribution).mul(OVER_PI));
      // the shine: sharp for smooth things, wide for rough ones, and golden on the road where the low sun grazes it
      const H = normalize(lightDirection.add(positionViewDirection)), a = max(roughness.mul(roughness), .003).toVar(), n = dot(normalView, H).clamp(), q = n.mul(n).mul(a.mul(a).sub(1)).add(1), l = dot(lightDirection, H).clamp();
      const nv = dot(normalView, positionViewDirection).clamp(), F = mix(specularColorBlended, vec3(1), exp2(l.mul(-5.55473).sub(6.98316).mul(l)));
      reflectedLight.directSpecular.addAssign(E.mul(F).mul(a.mul(a).mul(OVER_PI / 2).div(q.mul(q).mul(mix(nl.mul(nv).mul(2), nl.add(nv), a).max(.02)))));
    }
    indirect(builder) {
      const {reflectedLight, ambientOcclusion} = builder.context, N = normalWorld.toVar(), around = table.soft(N).mul(ambientOcclusion).toVar(); reflectedLight.indirectDiffuse.addAssign(around.mul(diffuseContribution));
      // what the sky throws back. How much: a short curve through the exact values
      const V = normalize(cameraPosition.sub(positionWorld)).toVar(), nv = dot(N, V).clamp(), r = roughness, x = r.oneMinus(), k = max(x.mul(x), exp2(nv.mul(-9.28)).min(x.mul(x))).mul(x).add(r.mul(-.0275).add(.0425)), A = k.mul(-1.04).add(r.mul(-.572).add(1.04)), B = k.mul(1.04).add(r.mul(.022).sub(.04)), R = reflect(V.negate(), N).toVar();
      let sky = around; if (this.rough < .72) { sky = table.soft(R).mul(ambientOcclusion); const c = table.sky(R).toVar(), seen = mix(c, vec3(1, .93, .86).mul(dot(c, vec3(.32, .5, .18))), .68); sky = mix(sky, seen.mul(table.strong), smoothstep(.70, .22, r).mul(smoothstep(-.10, .02, R.y))); }
      reflectedLight.indirectSpecular.addAssign(sky.mul(specularColorBlended.mul(A).add(B)));
    }
  }
  const rough = m => m.roughnessNode ? 0 : m.roughness ?? 1; for (const M of [THREE.MeshStandardNodeMaterial, THREE.MeshPhysicalNodeMaterial]) { M.prototype.setupLightingModel = function () { return new EasyLight(rough(this)); }; M.prototype.setupEnvironment = () => null; }
}
