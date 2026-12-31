// THE SEA RIDE'S SEA: worker, wave, light, camera and the hand-over to the near sea at the beach.
//   const job = orderSea()  early, while the rest loads      const sea = await makeSea(world, job)      sea.on(true)      sea.update(dt, ride)  before every picture
import * as THREE from 'three/webgpu';
import {picture} from '../shared/picture.js';
import {makeWater, waterLight, leaveTrack, noTrack, outWorld, ripple} from './water.js';
import {cutOut} from '../shore/surf.js';
import {Light} from './light.js';
import * as shape from './shape.js';
import {makeVeil} from './under.js';
import {ss} from '../shared/frame.js';
import {WET} from './water.js';
import {makeJets} from './jets.js';
import {LIGHT} from '../shared/device.js';
import {again, tell, stop} from '../shared/again.js';
export function orderSea() { tell(1); return again(() => new Promise((ok, no) => { const w = new Worker(new URL('./worker.js', import.meta.url), {type: 'module'}); w.onmessage = e => { ok(e.data); w.terminate(); }; w.onerror = e => { w.terminate(); const why = new Error('sea worker: ' + (e.message ?? 'its file did not come')); no(e.message ? stop(why) : why); }; })).finally(() => tell(-1)); }
export async function makeSea(world, job) {
  const {pictures, light} = await job, water = makeWater(new Light(light, THREE.DataUtils.toHalfFloat), pictures, picture), surf = world.beach?.surf, veil = makeVeil(WET), jets = makeJets(water); let on = false, first = true, was = false; cutOut.at = outWorld; cutOut.far = (x, z) => { const [k, s] = shape.toWave(x, z); return shape.out(k, s); }; cutOut.ripple = ripple;
  picture.before.push((c, cam) => { if (!on) return; waterLight(picture.hour); jets.upload(); const had = water.light.ready; water.update(picture.renderer, cam, !first ? undefined : LIGHT && had ? 4 : Infinity); first = LIGHT && had > 0 && first && water.light.ready === had; });   // the table of light for a new hour: at once. In the light version, where that would stop the picture for a tenth of a second, over some twenty pictures
  /** after the camera has been placed: is it in the water? Then the sea seen from below is taken away and the veil stands in its place */
  const under = (cam, ride, S, news = []) => { jets.follow(ride, S, news); water.power.value = ride.part === 'quiet' && ride.rode && !ride.swapped ? 1 - ss(.6, 2.6, ride.pt) : 1;   // a wave you have left behind runs out quietly
    const c = cam.position, deep = veil.update(cam, ride.level(c.x, c.z), Math.hypot(S.x - c.x, S.y + .5 - c.y, S.z - c.z) + 1.1, ride.white ?? 0, ride.pt - (ride.fell ? 0 : .30), ride.seaward); water.show(on && !deep); if (surf) surf.sunk = deep; if (deep !== was) { was = deep; world.far.land.visible = !deep; for (const m of world.beach?.meshes ?? []) m.userData.off = deep; } };
  return {water, shape, veil, jets, under, leaveTrack, noTrack, get on() { return on; }, show(yes) { on = yes; first = true; jets.clear(); water.show(yes); if (!yes) { veil.back.visible = veil.front.visible = false; if (surf) surf.sunk = false; world.far.land.visible = true; for (const m of world.beach?.meshes ?? []) m.userData.off = false; was = false; } if (surf) surf.cut.value = yes ? 1 : 0; },
    /** the title comes down to the beach: until the eye is at the water's edge the sea is the one you see from the dune, then this one takes over within a second */
    wake(k) { const yes = k > .5; if (yes !== on) this.show(yes); if (surf) surf.cut.value = k; }};
}
