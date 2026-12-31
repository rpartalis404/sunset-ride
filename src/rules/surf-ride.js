// THE SURF RIDE: five waves from the Dutch Windmill to Judah and the quiet between them, moved 1/120 s at a time. No drawing here. The wave under the board is waveStep in feel.js.
//   const ride = new SurfRide(course); ride.start(0); ride.step({lean, sink, more, less, trick}); ride.drawn(k) -> the state between the last two steps, in the world
// Tricks (tricks.js, `wave` on the face and `air` above the lip): ride.trick, ride.styleName, ride.style 0..1. While there is none, styleName is the move at the lip: 'air' or 'snap', and lipU says how far it is
// The parts, one after the other (ride.part):
//   sand  beside the board, watching the water            wade   into it            out   a few strokes toward the breaking wave        dive   under it, and up again behind the bars
//   quiet the old wave rolls in, the next swell comes      wave   the ride           under  only after a fall                            in     the last wave takes you to the beach
//   walk  up the sand to the log                           sky    out of the air, from the old door on the dune: instead of sand and wade
import {STEP, TUNING, clamp, near, flowStart, flowStep, waveStart, waveStep, hollowAt, ease, flourish, flourishStep, styleStep} from './feel.js';
import {OUT, LAST, LENGTH, FIRST, START, HOME, TURN} from './sea.js';
import {TRICKS, pick, pickThumb, trickState, button, ask, takeOff, finish, touchDown, nextTrick, whirls} from './tricks.js';
import * as sea from '../sea/shape.js';
import {W, lerp, ss, D3, N3} from '../shared/frame.js';
const {now, PERIOD, LINES, X3, S3, uAt, wave, level, behind, breakAt, squeeze, tubeFor, SEA} = sea, C3 = LINES / PERIOD, AFTER = 2.7, IN = 34, {sin, cos, min, max, abs, hypot, atan2} = Math;
export const TIMES = {watch: 3.5, rise: 1.3, wade: 1.8, stroke: 2.3, dive: 2.6, paddle: 2.0, stand: .6, over: 1.6, fall: 4.0, look: 10, off: 1.4, walk: 1.5};
/** the break is drawn closer behind you than the rules count: meters ahead of the curl -> meters ahead of the drawn one. Whoever simply rides sits in the pocket, right in front of the falling lip, as in every surf film; only a sprint (more than five meters ahead) leads out onto the open wall */
export const close = p => p <= 0 ? p : .28 * p + .40 * Math.log(1 + Math.exp((p - 5.2) / .8));
const KEEP = ['curl', 'ox', 'high', 'tube', 'born', 'flow', 'p', 'h', 'a', 'rx', 'rs', 'lift', 'on', 'wx', 'wz', 'wy', 'th', 'free', 'v', 'turn', 'aim'];   // what is drawn between two steps
// some tricks steer the board by themselves: u = how far the trick is, w = the wave's state -> heading, or nothing
const STEER = {snap: (u, w) => u < .44 ? 1.15 : u < .80 ? -1.05 : 0, cutback: (u, w) => u < .16 ? .9 : u < .60 ? lerp(1.35, 2.55, clamp((w.p - 3.5) / 7, 0, 1)) : u < .84 ? .7 : 0, floater: (u, w) => u < .34 ? 1.0 : u < .74 ? clamp((.985 - w.h) * 6, -.2, .7) : -.9, s360: () => 0, tail: (u, w) => u < .6 ? clamp((.93 - w.h) * 5, -.1, .45) : -.3};
export class SurfRide {
  constructor(course) { this.c = course; this.kind = 'surf'; this.news = []; this.flow = flowStart(); this.near = []; this.spin = {angle: 0, rate: 0}; this.A = {}; this.B = {}; this.S = {x: 0, y: 0, z: 0, th: 0, s: 0, d: 0, ux: 0, uy: 1, uz: 0}; this.start(0); }
  tell(what, more) { this.news.push({what, t: this.t, ...more}); }
  /** s: meters of beach already ridden. 0 begins on the sand, more than that sitting outside, in front of the wave that belongs there */
  start(s = 0, {} = {}) {
    const c = this.c; Object.assign(this, {t: 0, s, d: 0, v: 0, y: SEA, mode: 'wait', part: 'sand', pt: 0, air: false, airT: 0, airLeft: 0, held: 0, was: false, sink: false, lean: 0, still: false, ended: false, during: '', n: 0, w: null, done: 0, hollow: 0, roof: 0, nose: 0, hand: 0, slides: false, slideT: 0, carried: 0, doing: '', style: -1, styleName: '', styles: 0, inStep: false, turn: 0, face: 0, fell: false, vf: C3, oxWas: undefined, off: 0, catch: 9, hit: 0, landT: 9, x: 0, z: 0, strokes: 0, turned: 0, rode: false, melts: false, stay: false, next: 0, around: 0, aroundT: 0, lipMove: '', lipU: 0}); flourish(this); trickState(this); this.spin.angle = 0;
    Object.assign(this, {curl: -60, ox: c.ox(0), high: c.waves[0].tall, tube: c.waves[0].pipe, born: 0, flow_: 0, p: FIRST, h: .5, a: 0, rx: 0, rs: FIRST, lift: 0, on: 0, wx: 0, wz: 0, wy: 0, th: 0, free: 1, aim: 0}); this.flowed = 0;
    this.seaward = atan2(D3[0], -D3[1]); const along = min(c.whole - 1, s / c.end * c.whole); this.n = min(4, Math.floor(along / LENGTH));
    if (s <= 0) { const q = W(c.shore.line(START) - 9, START, 0); this.wx = q[0]; this.wz = q[2]; this.th = this.seaward; } else { this.turned = TURN[this.n]; this.rs = along + FIRST; this.outside(); this.pt = 0; this.mode = 'wait'; }
    this.keep(this.A); this.keep(this.B); return this;
  }
  keep(o) { for (const k of KEEP) o[k] = k === 'flow' ? this.flowed : this[k]; }
  get L() { return null; }
  /* ---- the parts ---- */
  go(part) { this.part = part; this.pt = 0; }
  /** sitting behind the bars, the next line of swell still 85 m out */
  outside() {
    const c = this.c; this.go('quiet'); this.mode = 'wait'; this.free = 0; this.on = 0; this.born = 0; this.high = c.waves[this.n].tall; this.tube = c.waves[this.n].pipe; this.ox = c.ox(this.rs - FIRST) - LINES; this.rx = LINES + 1.2; this.curl = this.rs - FIRST - c.waves[this.n].C * PERIOD; this.v = 0; this.th = this.seaward; this.w = null; this.swapped = true;
  }
  step(key = {}) {
    const me = this, c = me.c, did = []; me.t += STEP; me.pt += STEP; me.landT += STEP; let during = 'wait'; const sink = !!key.sink, hit = me.hit_ = button(me, key), any = sink || key.lean || key.more || hit >= 0; me.pressed = sink && !me.was; me.released = !sink && me.was; me.was = me.sink = sink; me.lean = key.lean ?? 0; me.alone = any || key.less ? 0 : me.alone + STEP; const T = TIMES;
    const chop = C3 * STEP;                                      // the water runs through the wave as fast as the wave runs over it
    if (me.part === 'sand') { if (!me.waits && (any || me.go0 || me.pt > T.watch)) { me.go('wade'); me.tell('go'); } else me.still = true; if (me.part === 'wade') me.still = false; }
    else if (me.part === 'wade') {                               // up, the board under the arm, in to the hips
      me.mode = me.pt < T.rise ? 'rise' : 'walk'; me.v = near(me.v, me.pt < T.rise ? 0 : key.more ? T.wade * 1.45 : T.wade, .45); me.ground(STEP * me.v); const out = me.out(); if (out > 7.5) { me.go('out'); me.mode = 'paddle'; me.tell('splash', {small: true}); }
    } else if (me.part === 'sky') { me.mode = 'air'; me.vy -= me.fallG * STEP; me.wy += me.vy * STEP; me.airT += STEP; me.ground(STEP * me.v); const at = me.level?.(me.wx, me.wz) ?? SEA, h = me.wy - at; me.airLeft = max(0, (me.vy + Math.sqrt(max(0, me.vy ** 2 + 2 * me.fallG * h))) / me.fallG); if (h <= .05) { me.air = false; me.hit = 3; me.landT = 0; me.v = 6; me.go('out'); me.mode = 'paddle'; me.tell('land', {hit: 3, top: 10, air: 4.4, own: true, inStep: true, spin: 0}); me.tell('splash'); }
    } else if (me.part === 'out') { me.mode = 'paddle'; me.v = near(me.v, key.more ? T.stroke * 1.5 : T.stroke, .5); me.ground(STEP * me.v); if (me.out() > (me.meets ? me.meets(me.wx, me.wz) ? 26 : 46 : 32)) { me.go('dive'); me.mode = 'under'; me.tell('dive'); } }
    else if (me.part === 'dive') {                               // under the white wave. While all is green the rider comes out behind the bars
      me.v = near(me.v, .6, .4); me.ground(STEP * me.v); if (me.pt > T.dive * .5 && me.free) { me.rs = FIRST; me.n = 0; const pt = me.pt; me.outside(); me.go('dive'); me.pt = pt; me.mode = 'under'; me.tell('up'); } if (me.pt > T.dive) { me.go('quiet'); me.mode = 'wait'; }
    } else if (me.part === 'quiet') me.quiet(key, any); 
    else if (me.part === 'wave') during = me.ride(key, did); else if (me.part === 'in') me.takeIn(key); else if (me.part === 'walk') me.walkUp(key);
    if (me.part !== 'wave') me.flowed += chop; flourishStep(me, 'drive', key.more && !me.air && !me.fell && !me.hollow && (me.mode === 'paddle' || me.mode === 'wave' && me.part === 'wave') ? 1 : 0);   // W: quicker strokes, or low and forward on the board
    flowStep(me.flow, did, me.during = during); me.progress(); me.sunTurn(); const A = me.A; me.A = me.B; me.B = A; me.keep(me.B);
  }
  // on foot or swimming in the near sea, in the world's own frame
  ground(go) { this.wx += sin(this.th) * go; this.wz -= cos(this.th) * go; }
  out() { const {c} = this, a = c.west(this.wx, this.wz), d = c.north(this.wx, this.wz); return a - c.shore.line(d); }
  /** the wave rolls on toward the beach, the rider stays where he is in the world */
  roll(v) { const go = v * STEP; this.ox += go; this.rx -= go; }
  /** one line of swell steps in for the other when both are equally far away and equally flat: nobody can see it */
  swap() {
    const me = this, w = me.c.waves[me.next]; if (me.swapped || me.rx > -LINES / 2) return; me.swapped = true; me.n = me.next; me.ox -= LINES; me.rx += LINES; me.flowed -= LINES; me.born = 0; me.high = w.tall; me.tube = w.pipe; me.curl = me.rs - FIRST - w.C * (LINES / 2) / C3; me.A = {...me.A}; me.keep(me.A); me.keep(me.B); }
  /** the quiet: the old wave leaves, the next one comes. S held as it arrives lets it go by under you */
  quiet(key, any) {
    const me = this, T = TIMES, c = me.c, w = c.waves[me.n]; if (me.fell && me.pt > T.fall) { me.fell = false; me.tell('up'); } me.mode = me.fell ? 'under' : me.pt < T.over && me.rode && !me.swapped ? 'over' : 'wait'; const off = me.rode && !me.swapped, out = off && !me.fell && me.pt < .55;
    // off a wave: first a wide turn out onto the shoulder, where the wall leans back, then over the top while the break runs out behind you
    me.v = near(me.v, out ? max(me.v, 6.5) : 0, me.fell ? .2 : out ? .15 : .5); me.rs += me.v * STEP * cos(me.a); me.a = near(me.a, out ? .7 : 0, .3); if (off && !me.fell && me.pt < 1.4) { me.p = me.rs - me.curl; me.h = near(me.h, .92, .25); me.turn = near(me.turn, 0, .2); } me.on = off ? 1 - (me.fell ? ss(.05, .8, me.pt) : ss(.55, 1.4, me.pt)) : 0;
    me.turnTo(me.pt > 1.2 ? me.seaward : me.alongTh() + .5);
    if (!me.swapped) { me.roll(me.pt < 1.5 ? lerp(me.vf ?? C3, C3, me.pt / 1.5) : C3); if (me.on >= 1) me.rx = me.spot()[0]; me.born = 1 - ss(2.5, 7.5, me.pt); me.curl += (me.w0?.C ?? 6) * STEP * (me.fell ? 1 : 1 - .85 * ss(0, .7, me.pt)); me.swap(); return; }
    // the next one. Its crest will reach the rider in `left` seconds
    me.born = ss(LINES * .62, 9, me.rx); me.curl += w.C * STEP * (me.stay && me.rs - me.curl < 34 ? .1 : 1); const left = (me.rx - 1.2) / C3; if (left > T.paddle + T.stand + .5) me.stay = !!key.less; else if (key.less && me.mode === 'wait' && !me.w) me.stay = true;
    if (left < T.paddle + T.stand && !me.stay) { me.go('catch'); me.part = 'wave'; me.catch = 0; me.mode = 'paddle'; me.rx0 = me.rx; me.w = waveStart(w); me.oxWas = undefined; me.s0 = me.rs - FIRST; me.off = 0; me.tell('wave', {n: me.n}); return; }
    if (key.more && me.mode === 'wait' && !me.fell && left > T.paddle + T.stand + .4) { me.rx -= 2.8 * STEP; me.mode = 'paddle'; me.v = near(me.v, 2.8, .4); }   // W: paddling out to meet the next one
    me.roll(C3); if (me.rx < -6 && me.stay) { me.swapped = false; me.rode = false; me.next = me.n; me.w0 = w; me.stay = false; me.pt = 0; me.vf = C3; }
  }
  /** on the wave: two seconds of paddling, up, and then the rules of feel.js */
  ride(key, did) {
    const me = this, T = TIMES, c = me.c, W = c.waves[me.n], w = me.w; let during = '';
    if (me.catch < T.paddle + T.stand) {                         // the wave lifts the board from behind; the last bit of its speed the rider adds
      me.catch += STEP; const all = T.paddle + T.stand, k = me.catch / all, v0 = -C3 * all, to = me.home(); me.mode = me.catch < T.paddle ? 'paddle' : 'stand'; const x = (2 * k ** 3 - 3 * k ** 2 + 1) * me.rx0 + (k ** 3 - 2 * k ** 2 + k) * v0 + (-2 * k ** 3 + 3 * k ** 2) * to[0];
      const go = C3 * STEP; me.ox += go; me.rx = x; me.born = max(me.born, ss(LINES * .62, 9, me.rx)); me.curl = min(me.curl + W.C * STEP * 1.02, me.rs - FIRST); me.curl = near(me.curl, me.rs - FIRST, .5); me.on = ss(.35, 1, k); me.v = near(me.v, 3, .5); me.vf = C3; me.flowed += C3 * STEP; me.turnTo(me.alongTh() - .9 * (1 - k)); if (me.catch >= all) { me.mode = 'wave'; me.on = 1; me.off = me.curl - (me.s0 + w.curl); me.tell('up2'); } me.p = FIRST; me.h = .5; me.a = 0; return 'wait'; }
    // a new wave's break may have begun a little off its place: it slides there unseen
    if (w.held > 0 && !key.sink && key.thumb && !key.size && me.hit_ >= 0) w.held = 0;   // a quick swipe is a turn on the face. Only a thumb that was held before it goes up and over
    const wasAir = w.air > 0, doing = w.doing, held0 = w.held, rose = w.held > 0 && !key.sink && w.air <= 0 && w.up <= 0, v0 = w.v; const steer = me.trick && w.air <= 0 && w.up <= 0 && !rose && me.style >= 0 && me.style < 1 ? STEER[me.trick.id]?.(me.style, w) : undefined, goes = waveStep(w, {lean: key.lean ?? 0, sink: key.sink, more: key.more, less: key.less, aim: steer, quick: 1.8}, W);
    me.off = near(me.off, 0, 1); me.born = near(me.born, 1, .5); me.curl = me.s0 + w.curl + me.off; me.p = w.p; me.h = w.h; me.a = w.a; me.v = w.v; me.turn = w.turn; me.rs = me.curl + w.p; me.mode = 'wave'; me.doing = w.doing; me.held = w.held; me.inStep = w.inStep; const H = hollowAt(W, w.t); me.roof = H.roof;
    if ((H.roof > 0) !== !!me.hollow) { me.hollow = H.roof > 0 ? 1 : 0; me.tell(me.hollow ? 'hollow' : 'open'); } me.tube = near(me.tube, max(W.pipe, tubeFor(H.roof, W.tall)), .12); me.high = W.tall; me.under = H.roof > 0 && w.p < .3; me.hand = near(me.hand, w.doing === 'hand' ? 1 : 0, .12); me.nose = near(me.nose, me.trick?.id === 'nose' && me.style < .72 ? 1 : 0, .30);
    // the wave comes in with you, so that your way over the ground follows the beach
    const to = c.ox(me.curl), vf = me.oxWas === undefined ? 2.6 : clamp((to - me.oxWas) / STEP, -2, 7); me.oxWas = to; me.vf = near(me.vf ?? C3, clamp(vf + (to - me.ox) / 2.5, 0, 7), .5); me.ox += me.vf * STEP; me.flowed += 5 * STEP;
    const open = !H.roof && !H.soon, end = () => { if (me.trick) { if (me.trick.hold && me.style > .6) finish(me); touchDown(me); } me.trick = null; me.whirl = null; me.style = -1; me.styleName = ''; me.asked.length = 0; };   // what is not done when the board goes its own way does not count
    if (rose && w.up > 0) { if (open && me.trick) { end(); me.spin.angle = 0; } did.push(w.inStep ? 'rise' : 'hop'); me.tell('rise', {inStep: w.inStep, vy: 0, held: held0, helped: true}); }
    const rising = w.up > 0 && w.air <= 0 && open, begin = (t, lean, size = 0) => { me.trick = t; me.styleName = t.id; me.style = 0; me.styleAt = me.t; me.slow = t.long; me.kept = 0; me.told = false; me.styleSide = lean || (t.dir === 'left' ? -1 : 1); me.holds = me.btn; me.tricks++; me.styles++; did.push('style'); me.tell('style', {name: t.id, n: me.tricks, label: t.name, size}); const yaw = t.whole?.[0] ?? (t.id === 's360' ? 1 : 0); if (yaw) me.whirl = {of: t, u: 0, from: me.spin.angle, to: (me.whirl ? me.whirl.to : me.spin.angle) + 360 * yaw * (t.dir ? 1 : me.styleSide)}; }, firm = Math.abs(key.lean ?? 0) > .8 ? Math.sign(key.lean) : 0; if (me.hit_ >= 0) ask(me, me.hit_, key, key.thumb ? firm : Math.sign(key.lean ?? 0));
    if (w.air > 0) {
      if (!wasAir) { const kept = [...me.asked]; end(); me.asked.push(...kept); takeOff(me); me.airT = 0; me.airAll = w.air; me.air = true; me.tricks = 0; me.styles++; did.push('style'); me.lipMove = w.last.inStep || w.air > .80 ? 'air' : 'snap'; me.around = 0; me.tell('style', {name: me.lipMove, lip: true, inStep: w.last.inStep}); } me.airT += STEP; me.airLeft = w.air; me.lipU = min(1, me.airT / me.airAll);
      const on = !!me.trick && me.style < 1, lean = firm, go = nextTrick(me, on, q => q.thumb ? pickThumb('air', q.b, q.size, q.lean, w.air) : pick(TRICKS.air, q.b, q.lean, q.up, w.air)); if (go) { if (on) finish(me); const {q, t} = go; begin(t, q.lean, q.size); me.around = q.lean || me.around; } else if (!on && !me.around && !me.asked.length && lean && me.airT > .12 && w.air > .70) { me.around = lean; begin(TRICKS.air.find(t => t.id === (lean < 0 ? 'alley' : 'around')), lean); }   /* the button first: with A or D held it is a stalefish or a method, not a reverse; the reverse waits .12 s for it */
      me.h = lerp(w.h, TUNING.surf.lands, me.lipU); me.lift = TUNING.surf.g / 2 * me.airT * max(0, me.airAll - me.airT); }
    else { if (wasAir) { me.air = false; me.lift = 0; end(); me.around = 0; me.spin.angle = 0; me.landT = 0; me.hit = 2.6; me.airLeft = 0; me.lipU = 0; me.lipMove = ''; me.tell('land', {hit: 2.6, top: TUNING.surf.g * me.airAll ** 2 / 8, air: me.airAll, own: true, inStep: w.inStep}); }
      // on the face: a turn by itself, or something held as long as the button is down. In the hollow only what is held
      const on = me.trick && me.style < 1, l = me.asked; while (l.length && me.t - l[0].at > TUNING.style.waits) l.shift(); if (l.length && !rising && (!on || me.trick.hold && me.style > .7)) { const q = l.shift(), t = q.thumb ? TRICKS.wave.find(t => t.id === me.turnFor(q.b, open)) : pick(open ? TRICKS.wave : TRICKS.wave.filter(t => t.hold), q.b, q.lean, q.up); if (t && !(on && t === me.trick)) { if (on) finish(me); me.tricks = 0; begin(t, q.lean); } }   /* a turn runs to its end, only what is held makes room for the next */ if (H.soon && me.trick && !me.trick.hold && me.style > .8) { finish(me); me.style = 1; } if (w.up > 0 && me.trick?.hold && me.btn !== me.holds) me.style = max(me.style, .7); }
    // the lip of the wave is the surfer's rail: with the button held, floater and tail slide go on along it, up to three and a half seconds
    const slid = me.slides; const slides = me.slides = !!me.trick && w.air <= 0 && (me.trick.id === 'floater' || me.trick.id === 'tail') && me.btn === me.holds && me.style > (me.trick.id === 'floater' ? .56 : .42) && me.t - me.styleAt < 3.6 && !H.soon && !H.roof; me.carried = near(me.carried, me.trick && (me.trick.id === 'floater' || me.trick.id === 'tail') && w.air <= 0 && open ? clamp((5.4 - w.p) * 1.15, 0, 2) : 0, .16); if (me.carried > .005) w.p += me.carried * STEP;   // the lip carries him ahead of the break, softly, with two meters a second at most: further back the falling water would hide him
    if (slides) { during = 'slide'; me.slideT = (slid ? me.slideT : 0) + STEP; } else if (slid && me.trick && me.btn !== me.holds && w.air <= 0 && open) { finish(me); end(); me.spin.angle = 0; w.up = .9; w.load = min(.7, me.slideT * .35); w.boost = 4.6 + 2 * w.load; w.inStep = false; did.push('rise'); me.tell('rise', {inStep: false, vy: 0, held: w.load, helped: true}); }   // along the lip it is like on a rail: let go, and you fly
    if (me.trick && me.style >= 0) { const hold = me.trick.hold && me.btn === me.holds && !me.asked.length; if (!slides) me.style = styleStep(me.style, w.air > 0 ? w.air : 9, hold, STEP, me.slow); if (hold && me.style > .69) me.kept += STEP; if (me.style >= 1) finish(me);  if (me.style >= 1) { const id = me.trick.id; me.trick = null; me.style = -1; me.styleName = ''; if (w.air <= 0 && !me.whirl) me.spin.angle = 0; void id; } }
    if (me.whirl) { const q = me.whirl, u = whirls(me, q); me.spin.angle = lerp(q.from, q.to, u * u * (3 - 2 * u)); if (u >= 1) { me.whirl = null; if (w.air <= 0) me.spin.angle = 0; } }
    if (!me.trick && w.air > 0) { me.styleName = me.lipMove; me.style = me.lipU; }
    if (w.doing !== doing && w.doing === 'hand') { me.styles++; did.push('style'); me.tell('style', {name: 'hand', label: 'Hand in the wall'}); }
    flourishStep(me, 'drift', w.air > 0 || H.roof ? 0 : Math.sign(w.turn) * ease(1.6, 3.2, abs(w.turn)) * ease(6, 9, w.v)); flourishStep(me, 'tweak', me.trick?.hold && me.btn === me.holds && me.t - me.styleAt > (w.air > 0 ? .30 : 1.5) ? 1 : 0);
    if (H.roof > 0 && w.p < 0) during = 'slide'; else if (abs(w.a) > .5) during = 'carve';
    if (!goes) { me.air = false; me.lift = 0; if (w.lost === 'white water') { me.tell('stumble', {side: 0}); did.push('stumble'); me.leave('quiet'); me.fell = true; me.mode = 'under'; } else { me.tell('sit'); me.leave('quiet'); } }
    else if (w.curl >= LENGTH - me.short() && !(w.air > 0) && !H.roof && (!(w.up > 0) && me.landT > .4 || w.curl > LENGTH - me.short() + 30)) {   /* not in the middle of the way up, nor in the moment he lands; but whoever jumps on and on does not keep the wave alive for ever */ if (me.n < 4) { me.tell('done', {n: me.n}); me.leave('quiet'); } else { me.tell('done', {n: 4}); me.go('in'); me.vf0 = me.vf; me.leaveIn(); } }
    return during;
  }
  /** a swipe on the face, up, right, down, left: what it becomes depends on where the board is. Near the lip up means along the lip, close to the break or ahead of it; in the hollow only what one can hold */
  turnFor(b, open) { const {h, p} = this; return !open ? ['coffin', 'nose', 'soul', 'layback'][b] : b === 0 ? h > .56 ? p < 4.2 ? 'floater' : 'tail' : 'snap' : b === 1 ? p > 5 ? 'nose' : 'soul' : b === 2 ? 's360' : p > 2.2 ? 'cutback' : 'layback'; }
  /** meters of this wave that were ridden before a fall: it need not carry you over them again */
  short() { return max(0, this.s0 - this.n * LENGTH); }
  /** where on the wave a ride begins, in the wave's frame */
  home() { const me = this, at = now.curl, H = now.high, t = now.tube; now.high = me.high; now.tube = me.tube; const W = me.c.waves[me.n], u = uAt(close(FIRST), .5, W.wall), row = sea.cell(sea.rowOf(squeeze(close(FIRST) / me.high)), u); now.high = H; now.tube = t; void at; return [row[0] * me.high, u]; }
  alongTh() { return sea.HEAD * Math.PI / 180; }
  turnTo(th) { const d = atan2(sin(th - this.th), cos(th - this.th)); this.th += d * (1 - 2 ** (-STEP / .35)); }
  /** off the wave: from here the board floats where it is and the wave goes on without it */
  leave(part) {
    this.trick = null; this.whirl = null; this.style = -1; this.styleName = ''; this.asked.length = 0; this.spin.angle = 0; const me = this, W = me.c.waves[me.n], at = me.spot(); me.go(part); me.rx = at[0]; me.on = 1; me.offT = 0; me.w0 = W; me.w = null; me.hollow = 0; me.roof = 0; me.hand = me.nose = 0; me.under = false; me.swapped = false; me.rode = true; me.rode = true;
    const ridden = me.rs - FIRST; me.next = min(4, Math.floor((ridden + 60) / LENGTH)); if (me.next < me.n) me.next = me.n; }
  spot() { const me = this, H = now.high, t = now.tube; now.high = me.high; now.tube = me.tube; const u = uAt(close(me.p), me.h, me.c.waves[me.n].wall), q = sea.cell(sea.rowOf(squeeze(close(me.p) / me.high)), u); now.high = H; now.tube = t; return [q[0] * me.high + sea.run(u), u]; }
  /** the last wave: straight toward the beach, the wave breaking behind him. A moment later the picture melts (melts: main.js waits for it), and he is in the white water near the shore: so there is always a wave that carries him */
  leaveIn() { const me = this, at = me.spot(); me.rx = at[0]; me.w0 = me.c.waves[4]; me.w = null; me.on = 1; me.mode = 'wave'; me.doing = 'in'; me.rx0 = at[0]; me.melts = false; }
  /** IN meters from the sand, in the middle of the white water. The clock of the near sea is turned so that its best wave is right there (meet) */
  toShoal() { const me = this, c = me.c, d = HOME + 7, q = W(c.shore.line(d) + IN, d, 0); me.wx = q[0]; me.wz = q[2]; me.free = 1; me.on = 0; me.melts = false; me.meet?.(q[0], q[2], 0, AFTER + .9, 15); me.v = me.shoal?.(me.wx, me.wz)?.v ?? 4.4; me.th = me.seaward + Math.PI; me.keep(me.A); me.keep(me.B); me.tell('near'); }
  takeIn(key) {
    const me = this, c = me.c; if (!me.free) { me.v = near(me.v, C3, .6); me.on = 1 - ss(.4, 2.2, me.pt); me.curl += me.w0.C * STEP * .8; me.high = max(.7, me.high - .10 * STEP); me.vf = near(me.vf, C3, .6); me.ox += me.vf * STEP; me.rx = near(me.rx, 5.2, .6); me.turnTo(me.seaward + Math.PI); me.rs += STEP * 1.2 * 2 ** (-me.pt / .8);
      if (me.pt > 1.35) { me.melts = 'shoal'; if (me.pt > 1.75) me.toShoal(); } return; }
    // the near sea carries the board the rest of the way, slower and slower
    const out = me.out(), x = (Math.sqrt(9 + .22 * max(out, 0)) - 3) / .11, w = out > 9 ? me.shoal?.(me.wx, me.wz) : null; me.v = near(me.v, w ? w.v + clamp((w.front + AFTER) * .7, -1.4, 1.8) : out > 3 ? 3 + .11 * x : 0, .5);   /* w: the white wave of the near sea. He stays just in front of its crest */
    me.turnTo(me.seaward + Math.PI + clamp((c.north(me.wx, me.wz) - HOME) / 60, -.35, .35)); me.ground(STEP * me.v); me.mode = out > 12 ? 'wave' : 'off'; if (out < 4.5) { me.go('walk'); me.tell('splash', {small: true}); }
  }
  /** out of the sky, from the old door on the dune (street-ride.js: leap): over the wet sand and down behind the first white water, where the arms go on paddling */
  fromSky({y = 12, vy = -4.8, g = 5, v = 13} = {}) { const me = this, c = me.c, q = (me.start(0), W(c.shore.line(START) - 4, START, 0)); Object.assign(me, {wx: q[0], wz: q[2], wy: SEA + y, vy, fallG: g, v, th: me.seaward, mode: 'air', air: true, airLeft: 1.4}); me.go('sky'); me.keep(me.A); me.keep(me.B); return me; }
  /** straight to the end of the evening: out of the last ripples and up the sand */
  ashore() { const me = this, c = me.c, q = W(c.shore.line(HOME) - 5, HOME, 0); me.start(c.end - 40); me.free = 1; me.on = 0; me.n = 4; me.turned = 0; me.rode = true; me.wx = q[0]; me.wz = q[2]; me.th = me.seaward + Math.PI; me.s = c.end - 4; me.go('walk'); me.keep(me.A); me.keep(me.B); return me; }
  /** up the sand to the log, dripping, the board under the arm. A few easy steps, then the picture melts (melts: main.js waits for it) and the last meters before the log are left */
  walkUp() {
    const me = this, c = me.c, a = c.west(me.wx, me.wz), d = c.north(me.wx, me.wz), T = TIMES; me.mode = me.pt < T.off ? 'off' : 'walk'; me.v = near(me.v, me.pt < T.off ? .4 : T.walk, .4); const ta = me.goal[0] - a, td = me.goal[1] - d, left = hypot(ta, td), x = D3[0] * ta + N3[0] * td, z = D3[1] * ta + N3[1] * td; me.turnTo(atan2(x, -z)); me.ground(STEP * me.v);
    if (me.pt > T.off + 1.0 && left > 22) { me.melts = true; if (me.pt > T.off + 1.3) me.byLog(); } if (left < 3.2 && !me.ended) { me.ended = true; me.tell('end'); }
  }
  /** the same way, nine meters before its end */
  byLog() { const me = this, c = me.c, a = c.west(me.wx, me.wz), d = c.north(me.wx, me.wz), ta = me.goal[0] - a, td = me.goal[1] - d, k = max(0, 1 - 9.5 / hypot(ta, td)), q = W(a + ta * k, d + td * k, 0); me.wx = q[0]; me.wz = q[2]; me.th = atan2(D3[0] * ta + N3[0] * td, -(D3[1] * ta + N3[1] * td)); me.v = TIMES.walk; me.melts = false; me.keep(me.A); me.keep(me.B); me.tell('by the log'); }
  goal = [1656.5, 190.6];                                        // just below the south end of the log
  /** how much white water rolls over a camera under water, 0..1 */
  get white() { const P = this.part, t = this.pt; return P === 'dive' ? ss(.35, 1.05, t) * (1 - ss(1.5, 2.3, t)) : this.fell ? 1 - ss(.5, 2.4, t) * .85 : 0; }
  /** where the sun should stand for this part of the ride. It moves while the camera looks at the city, never while you look at the sun */
  sunTurn() {
    const me = this, P = me.part; let to = 0, rate = 0; if (P === 'dive') { to = TURN[0]; rate = me.pt > 1 && me.pt < 1.8 ? 60 : 0; } else if (P === 'quiet') { to = TURN[me.swapped ? me.n : me.next]; rate = me.fell ? (me.pt > .8 && me.pt < 2.6 ? 60 : 0) : (me.rode && me.pt > 2.6 && me.pt < 7.8) || !me.rode ? 12 : 0; } else if (P === 'wave') { to = me.n === 4 && me.w ? TURN[4] * (1 - ss(20, 190, me.w.curl)) : me.turned; rate = 2; } else if (P === 'in' || P === 'walk') rate = 2;
    const d = to - me.turned, go = rate * STEP * min(1, abs(d) / 2 + .08); me.turned += clamp(d, -go, go); }
  /** meters of beach behind you, for sun, sound and signs */
  progress() { const me = this, c = me.c, d = me.free ? c.north(me.wx, me.wz) : null; if (me.part === 'sand' || me.part === 'wade' || me.part === 'sky' || me.part === 'out' || me.part === 'dive') me.s = 0; else if (me.part === 'in' || me.part === 'walk') me.s = max(me.s, min(c.end, c.end - 30 + (me.free ? 30 * (1 - clamp(me.out() / 100, 0, 1)) : 0))); else me.s = clamp((me.rs - FIRST) / c.whole * (c.end - 30), 0, c.end - 30); me.d = 0; void d; }
  /* ---- what is drawn: a blend of the last two steps, handed to the wave, and the rider put on it ---- */
  /** how far under the surface, in meters: down before the white wave, up behind it */
  deepAt(t) { return this.part === 'dive' ? 1.25 * ss(.12, .85, t) * (1 - ss(1.72, 2.56, t)) : this.part === 'quiet' && this.fell ? 1.5 * ss(0, .5, t) * (1 - ss(2.3, 3.6, t)) : 0; }
  drawn(k = 1) { const t = max(0, this.pt + (k - 1) * STEP), S = this.put(k), d = this.deepAt(t); S.deep = d; S.y -= d; if (this.part === 'dive') S.pitch = .50 * (ss(1.55, 1.95, t) * (1 - ss(2.2, 2.6, t)) - ss(.05, .35, t) * (1 - ss(.65, 1.05, t))); return S; }
  put(k = 1) {
    const {A, B, S} = this, q = this.Q ??= {}; for (const n of KEEP) q[n] = A[n] + (B[n] - A[n]) * k; q.th = A.th + atan2(sin(B.th - A.th), cos(B.th - A.th)) * k; const t = this.t + (k - 1) * STEP, me = this, T3 = 1e-3;
    Object.assign(now, {high: q.high, tube: q.tube, ox: q.ox, flow: q.flow, born: q.born}); const dw = me.c.waves[me.n], wall = dw.wall; let x, s = q.rs, y, up = [0, 1, 0], u = 0;
    sea.moveBreak(t, breakAt(q.rs, close(q.rs - q.curl))); S.s = this.s; S.d = 0; S.u = 0;
    if (q.free > .5) { S.x = q.wx; S.z = q.wz; S.th = q.th; if (me.part === 'sky') { S.y = q.wy; S.ux = S.uz = 0; S.uy = 1; return S; } S.y = me.surface ? me.surface(S.x, S.z, t, me) : max(SEA, me.c.sand(S.x, S.z)); S.ux = S.uz = 0; S.uy = 1; if (me.normal) me.normal(S, t); return S; }
    // on the wave or beside it
    const face = on => { const uu = uAt(close(q.p), q.h, wall), W1 = wave(s, uu, t); return {u: uu, x: W1[0], y: W1[1]}; }; let a, b; if (q.on > 0) a = face(); if (q.on < 1) { const l = me.rode && me.part === 'quiet' && !me.swapped ? behind(q.rx, s, t) : level(q.rx, s, t); b = {u: l.u, x: q.rx, y: l.y}; }
    const m = q.on, P = a && b ? {u: a.u * m + b.u * (1 - m)} : a ?? b; if (a && b) { const W1 = wave(s, P.u, t); P.x = W1[0]; P.y = W1[1]; } u = P.u; x = P.x; y = P.y;   // between the two along the skin of the water, never through it
    // the water's own upright there, from two neighbors
    const e = wave(s, u + .006, t), f = wave(s, u - .006, t), g = wave(s + .15, u, t), h = wave(s - .15, u, t), ax = e[0] - f[0], ay = e[1] - f[1], bx = g[0] - h[0], by = g[1] - h[1], bz = .3; let nx = ay * bz - 0 * by, ny = 0 * bx - ax * bz, nz = ax * by - ay * bx; const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (ny < 0 && b && !a) { nx = -nx; ny = -ny; nz = -nz; }
    const face3 = [nx, ny, nz], tx = ax / (hypot(ax, ay) || 1), ty = ay / (hypot(ax, ay) || 1);
    // where the board points: along the crest, and by its heading up the skin of the wave. Up the skin is where u grows on the face
    const ca = cos(q.a), sa = sin(q.a), dx = tx * sa, dy = ty * sa, dz = ca; if (me.air && me.part === 'wave' && q.lift > 0) { const k = me.lipU; x += max(0, wave(s, sea.LIP, t)[0] - x + .5) * ss(.06, .40, k) * (1 - ss(.68, 1, k)); }   /* the lip throws him forward with it: he flies over its edge and comes down in front of it. Straight up and down he landed behind the falling water */ const wd = sea.toWorld(x, s, [0, 0]); S.x = wd[0]; S.z = wd[1]; S.y = SEA + y + q.lift; S.u = u; S.wx = x; S.ws = s;
    const hx = X3[0] * dx + S3[0] * dz, hz = X3[1] * dx + S3[1] * dz, onIt = me.part === 'wave' && me.mode !== 'paddle' || me.part === 'in'; S.th = me.part === 'wave' && me.catch >= TIMES.paddle + TIMES.stand ? atan2(hx, -hz) : q.th; S.pitch = me.part === 'wave' ? Math.asin(clamp(dy, -1, 1)) * m : 0;
    S.ux = X3[0] * face3[0] + S3[0] * face3[2]; S.uy = face3[1]; S.uz = X3[1] * face3[0] + S3[1] * face3[2]; S.nx = face3[0]; S.ny = face3[1]; S.nz = face3[2]; void onIt; void T3; return S;
  }
}
/** the game's runner for this ride: the rules in fixed steps, the picture whenever it likes */
export class SurfRunner {
  constructor(ride) { this.r = ride; this.left = 0; this.shown = ride.S; ride.drawn(1); }
  settle() { this.left = 0; this.shown = this.r.drawn(1); }
  advance(dt, input) { this.left = min(this.left + dt, .1); while (this.left >= STEP - 1e-9) { this.r.step(input()); this.left -= STEP; } return this.shown = this.r.drawn(max(0, this.left / STEP)); }
}
