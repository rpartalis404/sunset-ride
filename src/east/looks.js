// WHO COMES TO A FREE CONCERT in the park, and what they wear: a line for each, in the words of folk/places.js: sex | top | legs | feet | hat | hair | more. band: a band around the head, crown: flowers in the hair, skirt: a long one, so many meters, tie 1: dyed at home.
import {dress} from '../folk/places.js';
import {rnd} from '../shared/frame.js';
const {hypot, floor, min} = Math;
const LOVE = `m|tunic cream|flare denim|bare|-|long brown|beard .9|band band rust
f|dress mustard|bare|bare|-|long fair|skirt .80|band crown forest
m|poncho rust|flare denim|boots brown|floppy brown|long dark|beard .6
f|poncho mustard|flare pale|boots camel|-|long black|band band teal
m|suede brown cream|flare denim|boots brown|-|afro black
f|suede camel rose|flare wine|boots brown|floppy camel|long red
m|tee sky|flare denim|bare|-|long fair|beard .5|tie 1|band band mustard
f|tunic teal|flare cream|bare|-|long dark|tie 1
m|tee brick|flare olive|sneakers cream|-|curly dark|beard .8|tie 1
f|tee rose|flare denim|bare|-|curly red|tie 1|band crown olive
m|sweater rust|flare denim|sneakers cream|top black|long gray|beard .9
f|sweater cream|flare brown|boots brown|-|afro dark|band band orange
m|shirt plum|flare denim|boots black|-|shaggy brown|beard .6|band band wine
f|dress teal|bare|bare|sun sand|long chestnut|skirt .72
f|dress cream|bare|bare|-|long black|skirt .84|band crown sage
m|coat sage|flare denim|boots brown|floppy olive|long brown|beard .8
f|hoodie sand|flare denim|sneakers cream|-|bob fair|band band plum
m|hoodie olive|work khaki|sneakers brown|beanie rust|long dark|beard .7
m|suede orange cream|flare denim|sneakers white|-|long fair|beard .4
f|tunic mustard|leggings brown|boots camel|-|long dark|band band teal
m|tunic white|flare navy|bare|-|bald gray|beard 1
f|shell plum|flare denim|boots brown|floppy wine|long gray
m|tee mustard|flare pale|bare|-|afro brown|beard .5|band band blue
f|tee white|wide rust|bare|-|long fair|band crown forest
m|poncho olive|flare denim|boots brown|-|long gray|beard 1|band band brick
f|poncho teal|wide cream|bare|-|long chestnut
m|suede rust sky|flare denim|boots brown|floppy black|curly black|beard .9
f|dress wine|bare|boots brown|-|curly dark|skirt .60|band band mustard
m|sweater teal|flare denim|sneakers cream|-|long brown|beard .7
f|tunic rose|flare pale|bare|-|bun chestnut|tie 1
m|tee olive|flare brown|bare|sun sand|long gray|beard .9
f|suede wine cream|flare navy|boots black|-|bob gray|band band rust`.split('\n');
export const LOVERS = LOVE.map((t, k) => dress(t, 700 + k));
/** small ones for a pair of shoulders */
export const TINY = ['f|sweater mustard|leggings teal|sneakers white|-|curly brown', 'm|hoodie teal|straight denim|sneakers rust|-|shaggy fair', 'f|tee sky|slim denim|sneakers cream|-|tail dark|band crown olive', 'm|sweater brick|work olive|sneakers cream|beanie mustard|short black'].map((t, k) => dress(t, 760 + k, {child: 1, tall: .80 + .06 * rnd(k * 9 + 2)}));
/** the four on the stage */
export const PLAYERS = {
  drummer: {seed: 71, tall: 1.0, wide: .96, top: ['tee', 'brick'], tie: 1, legs: ['flare', 'denim'], feet: ['bare'], hair: ['long', 'brown'], band: ['band', 'mustard'], beard: .8, skin: 1, face: 4, grip: [1, 1]},
  bass: {seed: 72, tall: 1.0, wide: .86, bust: .5, hips: .5, top: ['suede', 'camel', 'plum'], legs: ['flare', 'wine'], feet: ['boots', 'brown'], hat: ['floppy', 'brown'], hair: ['long', 'black'], skin: 3, face: 2, grip: [.6, .6]},
  lead: {seed: 73, tall: 1.05, wide: .94, top: ['tunic', 'teal'], tie: 1, legs: ['flare', 'cream'], feet: ['boots', 'camel'], hair: ['afro', 'black'], beard: .5, skin: 5, face: 3, grip: [.6, .6]},
  second: {seed: 74, tall: .97, wide: .88, bust: .6, hips: .7, top: ['dress', 'plum'], legs: ['bare'], feet: ['bare'], hair: ['long', 'red'], skirt: .78, band: ['crown', 'forest'], skin: 0, face: 6, grip: [.6, .6]},
};
/** who wears what where: the same thing is never seen twice close together */
export class Cast {
  constructor() { this.worn = []; this.used = new Map(); }
  /** one of the pool for the place (x, z). not(spec): who cannot do what is done there */
  pick(pool, x, z, seed, not = null) {
    let best = null, most = -1e9; for (let k = 0; k < 18; k++) { const q = pool[floor(rnd(seed * 31 + k * 7.3 + 1) * pool.length) % pool.length]; if (not?.(q)) continue; let d = 60; for (const w of this.worn) { const same = w.q === q, like = w.q.top[1] === q.top[1] && (w.q.top[0] === q.top[0] || !!w.q.tie && !!q.tie); if (same || like) d = min(d, hypot(w.x - x, w.z - z) * (same ? 1 : 3)); } d -= 5 * (this.used.get(q) ?? 0); if (d > most) { most = d; best = q; } }
    best ??= pool[0]; this.worn.push({q: best, x, z}); this.used.set(best, (this.used.get(best) ?? 0) + 1); return best;
  }
}
