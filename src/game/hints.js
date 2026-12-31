// TIPS: one short line at the bottom of the picture, at the moment it helps. It names the key under your own fingers (glyphs.js), the key goes down with yours, a check mark when it was done, and it never comes back.
//   const hints = new Hints(memory.learned, remember)     each frame: hints.update(dt, now, key, news) -> {id, say, down, fill, done} or null; always the same object
//   hints.learn(id): somebody did it by themself     hints.again(): all of them once more     hints.on: the switch in the settings     hints.tap: press instead of hold     hints.fog: there is fog now
// say: {sink} stands for a key cap. Never two at once, never one right after the other, and whoever just wants to roll is asked twice at most.
import {loaded} from '../rules/feel.js';
import {hand} from './glyphs.js';
const PAUSE = 3.6, LONG = 9, AGAIN = 40, thumbs = () => hand.now === 'touch';
const soon = (h, r, a, b) => { const d = r.L ? (r.L.at - r.s) / Math.max(r.v, 3) : 99; return d > a && d < b; };
const rail = (h, r, c) => { for (const w of c.walls ?? c.lines ?? []) { if (w.reach || w.kind === 'car') continue; const t = (w.from - r.s) / Math.max(r.v, 4); if (t > 1.1 && t < 2.6) { h.wall = w; return true; } if (t > 3) break; } return false; };
const NAMED = {curb: 'curb', wall: 'wall', rail: 'rail', planter: 'planter', bench: 'bench', log: 'log', pole: 'rail'}, roofs = (r, c) => { let n = 0; for (const o of r.near ?? []) if (o.kind === 'car' && o.side > 0 && o.at > .9 * r.v && o.at < 3 * r.v) n++; return n > 1 && r.v > 7; };   // a few parked cars on the right
const steps = (r, c) => { const v = Math.max(r.v, 6); for (const q of c.steps ?? []) if (q && q.from - r.s < 2.4 * v && q.to - r.s > 2.2 * v) return true; return false; };   // the long stairs are just ahead, or under the wheels
const sink = k => k.sink, more = k => k.more, less = k => k.less, lean = k => k.lean !== 0, trick = k => k.trick >= 0;
const PICTURE = {id: 'picture', say: '{picture} Take a picture'}, FOG = {id: 'fog', say: h => h.fog ? '{fog} Clear the fog' : '{fog} Let the fog in'}, VIEW = {id: 'view', say: '{look} Look around', done: h => h.viewed > 260, long: 8}, LIST = {id: 'list', say: '{tricks} See every trick', when: h => h.presses > 6};
const pulled = r => r.mode === 'tow';   // behind the bike its rider sets the pace: what is held there changes nothing.  not: there a tip makes no sense, it waits or goes away
const GO = {id: 'go', say: h => h.bike ? '{more} Pedal on' : '{more} Push off', down: more};
const LAND = [
  {id: 'around', say: '{left right} Steer around cars and people', when: h => h.fell > 0 && h.fell < 5, down: lean, done: h => h.leanT > .3},
  {id: 'lean', say: '{left right} Steer', when: h => h.t > 6, down: lean, done: h => h.leanT > .35},
  {id: 'more', say: '{more} Hold to go faster', not: pulled, when: h => h.t > 12, down: more, done: h => h.moreT > .9},
  {id: 'tricks', say: '{trick0 trick1 trick2 trick3} Tricks while you fly', when: (h, r) => h.jumps > 1 && (r.air || soon(h, r, .4, 2.4)), down: trick, done: h => h.presses > 0},
  {id: 'towed', say: '{sink} Jump and do tricks behind the bike', when: (h, r) => h.jumps > 0 && r.mode === 'tow' && !r.air, down: sink, done: h => h.towed > 0, long: 7},
  {id: 'stairs', say: '{sink} Jump and do tricks down the stairs', when: (h, r, c) => !r.air && steps(r, c), down: sink, done: h => h.stepped > 0, long: 7},
  {id: 'handrail', say: '{left} + {sink} Jump onto the handrail and slide', when: (h, r, c) => h.stepped > 0 && !r.air && steps(r, c), down: k => k.sink || k.lean < 0, done: h => h.railed > 0, long: 6},
  {id: 'rail', say: h => `{sink} Jump beside the ${NAMED[h.wall?.kind] ?? 'curb'} to slide on it`, when: (h, r, c) => h.jumps > 1 && !r.air && rail(h, r, c), down: sink, done: h => h.slides > 0, long: 5},
  {id: 'higher', say: '{sink} Hold longer to jump higher', when: (h, r) => h.jumps > 2 && !r.air && soon(h, r, 1.4, 3.4), down: sink, fill: true, done: h => h.longest > .95},
  {id: 'pair', say: '{trick0} {trick1} One after the other: two tricks in one high jump', when: (h, r) => h.presses > 4 && h.longest > .7 && !r.air && r.mode === 'roll' && soon(h, r, 1.4, 3.4), down: trick, done: h => h.pairs > 0, long: 7},
  {id: 'roof', say: '{right} + {sink} Hold longer, steer at a parked car: over its roof', when: (h, r, c) => h.slides > 0 && h.longest > .7 && !r.air && r.mode === 'roll' && c.kind === 'board' && roofs(r, c), down: k => k.sink, fill: true, done: h => h.roofs > 0, long: 7},
  {id: 'mixed', say: '{left}{trick0} Together: another trick', when: h => h.presses > 3, down: k => k.trick >= 0 && k.lean !== 0, done: h => thumbs() ? h.big > 0 : h.mixed > 0},
  {id: 'combo', say: '{trick0 trick1 trick2 trick3} A trick off the edge: the points multiply', when: (h, r) => h.slides > 1 && r.mode === 'slide', down: trick, done: h => h.linked > 0, long: 4},
  {...PICTURE, when: h => h.t > 48}, {...VIEW, when: h => h.t > 66 && (!h.touch || thumbs())}, LIST, {...FOG, when: h => h.t > 100},
  {id: 'stop', say: '{less} Hold to stop and sit', not: pulled, when: h => h.t > 165, down: less, done: h => h.lessT > 1.2}];
const wave = (r, n, t) => r.part === 'wave' && r.mode !== 'under' && r.n >= n && r.pt > t, quiet = (r, n) => r.part === 'quiet' && r.n >= n && r.pt > 3;
const SEA = [
  {id: 'out', say: '{more} Hold to paddle faster', not: r => r.part !== 'out', when: (h, r) => !h.k.paddle && r.pt > .7, down: more, done: h => h.moreT > .9},
  {...VIEW, when: (h, r) => quiet(r, 0) && (!h.touch || thumbs())},
  {id: 'face', say: '{left right} Down the wave, up the wave', when: (h, r) => wave(r, 0, 9), down: lean, done: h => h.leanT > .5},
  {id: 'ontricks', say: '{trick0 trick1 trick2} Tricks on the wave', when: (h, r) => wave(r, 1, 5), down: trick, done: h => h.presses > 0},
  {id: 'fly', say: '{sink} Hold longer to fly higher', when: (h, r) => wave(r, 1, 14), down: sink, fill: true, done: h => h.longest > .95},
  {id: 'above', say: '{trick0 trick1 trick2 trick3} Tricks above the wave', when: (h, r) => h.jumps > 1 && wave(r, 1, 3) && !r.air, down: trick, done: h => h.flown > 0},
  {id: 'race', say: '{more} Race ahead of the wave', when: (h, r) => wave(r, 2, 5), down: more, done: h => h.moreT > .9},
  {id: 'hollow', say: '{less} Slow down: the wave closes over you', when: (h, r) => wave(r, 2, 14), down: less, done: h => h.lessT > .7},
  {id: 'paddle', say: '{more} Paddle on to the next wave', when: (h, r) => !h.k.out && quiet(r, 1), down: more, done: h => h.moreT > .4},
  {...PICTURE, when: (h, r) => quiet(r, 2)}, {...FOG, when: (h, r) => quiet(r, 3)}];
// the same tips for somebody with two thumbs (touch.js). null: makes no sense there, stays away
const THUMBS = {
  around: '{left right} Slide your left thumb around cars and people', lean: '{left right} Slide your left thumb to lean', more: '{more} Slide it up to go faster', tricks: '{trick0 trick1 trick2 trick3} Swipe with your right thumb: a trick', towed: '{trick0 trick1 trick2 trick3} Jump and swipe behind the bike', stairs: '{trick0 trick1 trick2 trick3} Swipe on the stairs: jump and trick',
  handrail: '{left}{sink} Lean left and let go: onto the handrail', rail: h => h.wall?.kind && h.wall.kind !== 'curb' ? `{sink} Hold. The ring lights up: let go, onto the ${NAMED[h.wall.kind]}` : '{sink} Jump beside the curb to slide on it', higher: '{sink} Hold longer to jump higher', pair: '{trick0} {trick1} Let go, then swipe twice: two tricks in one jump', roof: '{right}{sink} Hold longer, lean at a parked car: over its roof', mixed: '{sink}{trick0} Hold longer before you swipe: a bigger trick', combo: '{trick0 trick1 trick2 trick3} Swipe off the edge: the points multiply', above: '{sink}{trick0} Hold, then swipe: a trick above the wave',
  picture: '{picture} Take a picture', view: '{look} Drag in the sky to look around', list: '{pause} Every trick is listed on the pause page', fog: h => h.fog ? '{pause} Clear the fog on the pause page' : '{pause} Let the fog in on the pause page', stop: '{less} Slide down and hold to stop and sit', go: h => h.bike ? '{more} Slide up to pedal on' : '{more} Slide up to push off', out: '{more} Slide up to paddle faster',
  face: '{left right} Left thumb: down and up the wave', ontricks: '{trick0 trick1 trick2 trick3} Swipe: tricks on the wave', fly: '{sink} Hold longer to fly higher', race: '{more} Slide up to race ahead of the wave', hollow: '{less} Slide down: the wave closes over you', paddle: '{more} Slide up to paddle to the next wave'};
const FIRST = {verb: ['{sink} Hold with your right thumb', '{sink} Let go to jump', '{sink} Tap with your right thumb', '{sink} Tap again to jump'], drop: ['{sink} Hold with your right thumb', '{sink} Let go to fly off the top', '{sink} Tap to drop down the wave', '{sink} Tap again to fly off the top']};
const OWN = new Set(['verb', 'drop', 'go', ...LAND.map(o => o.id), ...SEA.map(o => o.id)]);
export class Hints {
  constructor(learned, save) { this.k = learned; this.save = save; this.on = true; this.tap = false; /* touch: no mouse here. viewed: how far the view was turned, in pixels */ this.touch = false; this.shown = {}; this.out = {id: '', say: '', down: false, fill: 0, done: false}; this.reset(); }
  reset() { Object.assign(this, {t: 0, gap: 0, tip: null, tipT: 0, doneT: 0, held: 0, longest: 0, leanT: 0, moreT: 0, lessT: 0, jumps: 0, slides: 0, roofs: 0, towed: 0, stepped: 0, railed: 0, presses: 0, mixed: 0, big: 0, linked: 0, pairs: 0, flown: 0, off: false, viewed: 0, fell: 0, was: -1, look: 0, step: 0, stepT: 0, wall: null, stood: 0, bike: false}); }
  learn(id) { if (!OWN.has(id) || this.k[id]) return; this.k[id] = 1; this.save(); if (this.tip?.id === id) this.doneT = 1e-3; }
  again() { for (const id in this.k) delete this.k[id]; this.shown = {}; this.reset(); this.save(); }
  /** seconds until the road falls away: the next good place to let go */
  edge(r) { const L = r.L; if (!L) return 99; const d = L.at - r.s; return d < -3 ? 99 : d / Math.max(r.v, 3); }
  put(tip, say, down, fill) { const o = this.out; o.id = tip.id; o.say = say; o.down = down; o.fill = fill; o.done = this.doneT > 0; return o; }
  end() { this.tip = null; this.tipT = this.doneT = this.gap = 0; return null; }
  update(dt, now, key, news) {
    const r = now.ride, sea = now.name === 'sea', early = sea && r.part !== 'wave'; if (r.still && !sea && !r.ended && this.on) return this.stands(dt, r, key); if (this.stood) { this.stood = 0; if (news.some(n => n.what === 'go')) { if (this.tip === GO) this.doneT = 1e-3; if (!this.k.go) { this.k.go = 1; this.save(); } } else if (this.tip === GO) this.tip = null; }
    if (r.still || r.ended || !this.on || !sea && now.course.end - r.s < 90) { this.tip = null; return null; }   /* the last meters to the log are quiet */
    this.t += dt; this.gap += dt; if (this.fell > 0) this.fell += dt; const L = !sea;
    const on = L && now.course.stairs?.[Math.floor(r.s)]; for (const n of news) { if (n.what === 'rise') { if (r.mode === 'tow') this.towed++; else if (on) this.stepped++; } else if (n.what === 'slide' && on) this.railed++; if (n.what === 'did' && n.n > 1) this.pairs++; if (n.what === 'slide off') this.off = true; else if (n.what === 'land') this.off = false; else if (n.what === 'style' && !n.slide && !n.lip) { if (n.size > 0) this.big++; if (this.off && r.air) this.linked++; if (sea && r.air) this.flown++; }
      if (n.what === 'rise' || n.what === 'style' && n.lip) this.jumps++; else if (n.what === 'slide') { this.slides++; if (n.kind === 'car') this.roofs++; } else if (n.what === 'stumble') { this.fell = dt; this.leanT = 0; } }
    if (key.sink) this.held += dt; else { if (this.held > 0) this.longest = Math.max(this.longest, this.held); this.held = 0; } if (key.lean) this.leanT += dt; if (!pulled(r)) { if (key.more) this.moreT += dt; if (key.less) this.lessT += dt; }
    if (key.trick >= 0 && key.trick !== this.was) { this.presses++; if (key.lean) this.mixed++; } this.was = key.trick;
    if (this.tip?.not?.(r) && !this.doneT) this.end();
    // the first one of all, in two steps: hold, let go. On the wave it is another one: down, up. On the way out to it there is only one thing to say
    const verb = sea ? 'drop' : 'verb'; if (this.tip !== GO && (this.tip?.id === verb || !this.k[verb] && !early)) return this.first(dt, verb, r, key, sea);
    if (this.tip) {
      const o = this.tip; this.tipT += dt; if (this.doneT > 0) { this.doneT += dt; if (this.doneT > 1.15) return this.end(); }
      else if (o.done?.(this)) { this.k[o.id] = 1; this.save(); this.doneT = 1e-3; }
      else if (this.tipT > (o.long ?? LONG)) { this.shown[o.id] = {n: (this.shown[o.id]?.n ?? 0) + 1, at: this.t}; if (this.shown[o.id].n > 1) this.learn(o.id); return this.end(); }
      return this.put(o, this.say, !!o.down?.(key), o.fill ? loaded(this.held) : 0);
    }
    if (this.gap < PAUSE || (this.look -= dt) > 0) return null; this.look = .2;   // five times a second is enough
    for (const o of sea ? SEA : LAND) {
      if (this.k[o.id] || o.not?.(r) || early && !this.k.drop && o.id !== 'out' || thumbs() && THUMBS[o.id] === null) continue; if (o.done?.(this)) { this.k[o.id] = 1; this.save(); continue; } const s = this.shown[o.id]; if (s && this.t - s.at < AGAIN) continue;
      if (o.when(this, r, now.course)) { this.tip = o; this.tipT = this.doneT = 0; const say = thumbs() && THUMBS[o.id] || o.say; this.say = typeof say === 'function' ? say(this) : say; return this.put(o, this.say, false, 0); }
    }
    return null;
  }
  /** braked to a stop. After two seconds one line says how to go on, as long as he sits there. Whoever has gone on once knows it */
  stands(dt, r, key) { this.stood += dt; if (this.k.go || this.stood < 2) { this.tip = null; return null; } if (this.tip !== GO) { this.tip = GO; this.doneT = 0; } this.bike = r.kind === 'bike'; this.say = (thumbs() ? THUMBS.go : GO.say)(this); return this.put(GO, this.say, GO.down(key), 0); }
  first(dt, id, r, key, sea) {
    const riding = sea ? r.part === 'wave' && r.mode !== 'under' : r.mode !== 'stumble', T = this.tap; this.tip ??= {id}; const show = (say, fill) => this.put(this.tip, say, key.sink, fill);
    if (this.doneT > 0) { this.doneT += dt; if (this.doneT > 1.15) return this.end(); return show(this.say, 1); } if (!riding) return null;
    this.stepT += dt; if (this.step === 0) {   // waits up to 14 seconds, then keeps quiet for as long
      if (this.held > .28) { this.step = 1; this.stepT = 0; } else if (this.t < .9 || this.stepT % 28 > 14) return null; this.say = thumbs() ? FIRST[id][T ? 2 : 0] : T ? sea ? '{sink} Tap to drop down the wave' : '{sink} Tap to crouch' : sea ? '{sink} Hold to drop down the wave' : '{sink} Hold to crouch'; return show(this.say, loaded(this.held)); }
    if (!key.sink) { if (r.air || sea || this.jumps > 0) { this.k[id] = 1; this.save(); this.doneT = 1e-3; return show(this.say, 1); } if (this.stepT > .2) { this.step = 0; this.stepT = 0; } return show(this.say, 0); }
    if (sea ? r.h < .35 : this.edge(r) < .75 || this.stepT > 2.4) this.say = thumbs() ? FIRST[id][T ? 3 : 1] : T ? sea ? '{sink} Tap again to fly off the top' : '{sink} Tap again to jump' : sea ? '{sink} Let go to fly off the top' : '{sink} Let go to jump'; return show(this.say, loaded(this.held));
  }
}
