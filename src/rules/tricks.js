// EVERY TRICK, its button and its name, in one table. The rides (street-ride.js, trail-ride.js, surf-ride.js) pick from it, the body (src/rider) does it, the menu (game/moves.js) lists it.
// Four buttons, each alone or together with left, right or up (W tapped just before):   0 = Z or J     1 = X or K     2 = C or L     3 = V or I     (Space in the air still does an easy one by itself)
// EVERY TRICK TAKES ITS TIME (asked for on December 31: "you need to actually do the trick to get the points"). It runs at its own pace from beginning to end. Nothing hurries it, the next one waits until body and board are ready for it, and it counts when it is done.
// So the height of a jump decides how much fits into it: a hop holds one quick trick, a big loaded jump from the flat two, or three that flow into each other. Hammering the buttons brings what the air has time for and no more.
//   id     what ride.styleName says while it runs (ride.style goes from 0 to 1, ride.trick is the row, ride.styleSide is -1 or 1: the side of the arrow, for what can go both ways)
//   long   seconds it takes. With less air than that it does not begin: a smaller one of the same button is done, or none, and the knees get ready for the ground
//   busy   the part of the body that does it. Two tricks for different parts go well together (LAP)
//   hold   kept as long as the button is down and there is air. `long` is the quickest such grab: out, there, back. Whoever keeps it longer gets more for it (score.js)
//   board  whole turns of the board or, on the bike, of bars or frame: [roll (plus = kickflip, toward the toes), yaw (plus = clockwise from above), pitch]
//   whole  turns of rider and board together: [yaw, pitch (minus = backwards, head over the back)]. The yaw is ride.spin.angle, done by the rules; the pitch is the body's
import {TUNING, STEP, mix, heldFor, styleStep} from './feel.js';
export const BUTTONS = [['Z', 'J'], ['X', 'K'], ['C', 'L'], ['V', 'I']];
const T = (b, dir, id, name, long, busy, more = {}) => ({b, dir, id, name, long, busy, hold: false, ...more}), H = {hold: true};
export const TRICKS = {
  board: [
    T(0, '', 'flip', 'Kickflip', .42, 'feet', {board: [1, 0, 0]}), T(0, 'left', 'heel', 'Heelflip', .42, 'feet', {board: [-1, 0, 0]}), T(0, 'right', 'double', 'Double kickflip', .68, 'feet', {board: [2, 0, 0]}), T(0, 'up', 'hard', 'Hardflip', .54, 'feet', {board: [1, -.5, 0]}),
    T(1, '', 'grab', 'Indy', .42, 'back', H), T(1, 'left', 'melon', 'Melon', .42, 'front', H), T(1, 'right', 'stale', 'Stalefish', .50, 'back', H), T(1, 'up', 'nosegrab', 'Nose grab', .46, 'front', H),
    T(2, '', 'shove', 'Pop shove-it', .39, 'feet', {board: [0, .5, 0]}), T(2, 'left', 'bigshove', '360 shove-it', .56, 'feet', {board: [0, -1, 0]}), T(2, 'right', 'tre', '360 flip', .64, 'feet', {board: [1, 1, 0]}), T(2, 'up', 'impossible', 'Impossible', .60, 'feet', {board: [0, 0, 1]}),
    T(3, '', 'method', 'Method', .60, 'front', H), T(3, 'left', 'airwalk', 'Airwalk', .66, 'front', H), T(3, 'right', 'mctwist', '540', 1.04, 'front', {whole: [1.5, 0]}), T(3, 'up', 'backflip', 'Backflip', 1.02, 'back', {whole: [0, -1]})],
  bike: [
    T(0, '', 'bars', 'Barspin', .44, 'hands', {board: [0, 1, 0]}), T(0, 'left', 'tailwhip', 'Tailwhip', .66, 'frame', {board: [0, -1, 0]}), T(0, 'right', 'xup', 'X-up', .48, 'style', H), T(0, 'up', 'truck', 'Truck driver', .94, 'hands', {whole: [1, 0], board: [0, 1, 0]}),
    T(1, '', 'wings', 'No-hander', .52, 'hands', H), T(1, 'left', 'onehand', 'One-hander', .42, 'hands', H), T(1, 'right', 'cancan', 'Can-can', .54, 'legs', H), T(1, 'up', 'superman', 'Superman', .72, 'legs', H),
    T(2, '', 'flat', 'Tabletop', .48, 'style', H), T(2, 'left', 'turndown', 'Turndown', .52, 'style', H), T(2, 'right', 'lookback', 'Look back', .50, 'style', H), T(2, 'up', 'nofoot', 'No-footer', .54, 'legs', H),
    T(3, '', 'backflip', 'Backflip', 1.02, 'body', {whole: [0, -1]}), T(3, 'left', 'spin', '360', .82, 'body', {whole: [1, 0]}), T(3, 'right', 'spin', '360', .82, 'body', {whole: [1, 0]}), T(3, 'up', 'frontflip', 'Front flip', 1.04, 'body', {whole: [0, 1]})],
  // on the face of the wave, any time. In the hollow only what is held
  wave: [
    T(0, '', 'snap', 'Snap', .95, 'body'), T(0, 'left', 'cutback', 'Cutback', 1.9, 'body'), T(0, 'right', 'floater', 'Floater', 1.5, 'body'), T(0, 'up', 'tail', 'Tail slide', 1.1, 'body'),
    T(1, '', 'soul', 'Soul arch', .9, 'body', H), T(1, 'left', 'layback', 'Layback', 1.0, 'body', H), T(1, 'right', 'nose', 'Hang five', 1.2, 'body', H), T(1, 'up', 'coffin', 'Coffin ride', 1.3, 'body', H),
    T(2, '', 's360', 'Surface 360', 1.1, 'body')],
  // above the lip
  air: [
    T(0, '', 'around', 'Air reverse', .62, 'turn', {whole: [1, 0]}), T(0, 'left', 'alley', 'Alley-oop', .64, 'turn', {whole: [-1, 0]}), T(0, 'right', 'around', 'Air reverse', .62, 'turn', {whole: [1, 0]}),
    T(1, '', 'slob', 'Slob grab', .44, 'front', H), T(1, 'left', 'stale', 'Stalefish', .46, 'back', H), T(1, 'right', 'method', 'Method', .56, 'front', H), T(1, 'up', 'superman', 'Superman', .70, 'both', H),
    T(2, '', 'shove', 'Shove-it', .50, 'feet', {board: [0, 1, 0]}), T(3, '', 'rodeo', 'Rodeo flip', .96, 'front', {whole: [1, -1]}), T(3, 'up', 'backflip', 'Backflip', .96, 'back', {whole: [0, -1]})],
};
/** How well two tricks go together, in seconds. Plus: the second begins before the first is quite over, because another part of the body does it. Minus: it has to wait, because first the board has to be back under the feet, or the feet on the pedals.
 *    flip, then grab: the hand is there when the board comes around.   grab, then a grab with the other hand: one comes, the other goes.   grab, then a flip: the hand lets go, the feet have to find the board. That is why this one is hard
 *    the turn of the whole body wants a hand on the board: out of a grab with the same hand it comes by itself.   on the bike: everything stays on it (tabletop, turndown, look back, X-up) = one swings into the next; first hands off, then feet off = good; the other way round the feet are not back yet */
const LAP = {
  feet: {front: .10, back: .10, both: .06, feet: -.05, turn: 0}, front: {back: .12, front: 0, feet: -.07, turn: .12, both: .04}, back: {front: .12, back: 0, feet: -.07, turn: .12, both: .04}, both: {feet: -.07}, turn: {front: .08, back: .08, both: .04, feet: -.04, turn: -.04},
  hands: {legs: .10, style: .06, hands: .02}, legs: {hands: -.05, legs: .06, style: .04, frame: -.05}, frame: {hands: -.05, legs: -.05, frame: -.06, body: -.05}, style: {style: .12, hands: .05, legs: .05}, body: {style: .10, hands: .08, legs: 0, frame: -.04, body: -.10}};
const lap = (a, b) => a.whole && a.busy === b.busy && b.hold ? .10 : b.whole && a.busy === b.busy && a.hold ? .12 : b.whole && b.busy !== 'body' ? -.04 : LAP[a.busy]?.[b.busy] ?? 0;
// on an edge (a curb, a wall, a bench, a parked car, a log) the buttons choose how you slide: alone, or on the board together with an arrow
const G = (b, dir, id, name) => ({b, dir, id, name});
export const SLIDES = {
  board: [G(0, '', 'fifty', '50-50'), G(0, 'arrow', 'smith', 'Smith'), G(1, '', 'nose', 'Nose slide'), G(1, 'arrow', 'crook', 'Crooked'), G(2, '', 'board', 'Board slide'), G(2, 'arrow', 'lip', 'Lip slide'), G(3, '', 'tail', 'Tail slide'), G(3, 'arrow', 'blunt', 'Blunt slide')],
  bike: [G(0, '', 'ride', 'Rail ride'), G(1, '', 'front', 'Nose manual'), G(2, '', 'ring', 'Ring slide'), G(3, '', 'rear', 'Manual')]};
const UNDER = {curb: 'Curb', rail: 'Rail', pole: 'Rail', wall: 'Wall', bench: 'Bench', log: 'Log', car: 'Car', planter: 'Planter'};
/** which slide: kind 'board' | 'bike', button 0..3, lean -1 | 0 | 1 */
export const slideOf = (kind, b, lean) => { const of = SLIDES[kind].filter(s => s.b === b); return (lean && of.find(s => s.dir)) || of[0]; };
/** its name on the screen. w: the line under the wheels (course.walls) */
export const slideName = (kind, id, w) => id === 'ride' ? `${UNDER[w?.kind] ?? 'Rail'} ride` : SLIDES[kind].find(s => s.id === id)?.name ?? '';
// the thumb alone (Space in the air) does an easy one by itself, each time another: small ones, and harder ones when there is much air. Held on, it becomes the first grab
const EASY = {board: [['flip', 'shove', 'heel'], ['tre', 'hard', 'impossible', 'double']], bike: [['bars', 'flat', 'onehand'], ['tailwhip', 'cancan', 'wings', 'nofoot']]}, KEPT = {board: 'grab', bike: 'wings'};
// TWO THUMBS (game/touch.js). The way of the swipe says which kind of trick, how long the thumb was down before it says how big: [quick, held half a second, held a whole second, the same while leaning]. One swipe, one trick
export const THUMB = {
  board: [['flip', 'hard', 'double'], ['grab', 'stale', 'method'], ['shove', 'bigshove', 'tre'], ['heel', 'impossible', 'backflip', 'mctwist']],
  bike: [['bars', 'tailwhip', 'truck'], ['wings', 'cancan', 'superman'], ['flat', 'turndown', 'nofoot'], ['xup', 'spin', 'backflip', 'frontflip']],
  air: [['around', 'around', 'rodeo'], ['slob', 'method', 'superman'], ['shove', 'shove', 'shove'], ['alley', 'alley', 'backflip']]};
const HELD = [.42, .88];
/** 0, 1 or 2: how big a trick is asked for by a thumb that was down for so many seconds before it swiped. Held and swiped in one go it is one big trick; held, let go and swiped again it is a high jump with room for two quick ones */
export const sizeOf = held => held >= HELD[1] ? 2 : held >= HELD[0] ? 1 : 0;
/** is there time for it? (a twentieth less will do: the way out of a trick may be that much shorter) */
const fits = (t, air) => !!t && air - TUNING.style.spare >= t.long * .95;
/** the trick of a swipe: the size that was asked for, or the next smaller one when there is not enough air for it, or null */
export function pickThumb(kind, b, size, lean, air = 9) {
  const row = THUMB[kind]?.[b]; if (!row) return null; const list = TRICKS[kind]; for (let k = size; k >= 0; k--) { const id = k === 2 && lean && row[3] || row[k], t = list.find(t => t.id === id && (t.dir !== 'left' || lean <= 0 || !t.whole)) ?? list.find(t => t.id === id); if (fits(t, air)) return t; } return null; }
/** which one: button 0..3, lean -1 | 0 | 1, up: W is down, air: seconds left. Without enough air it is the plain one of that button, then any of its group that fits, or null */
export function pick(list, button, lean, up, air = 9) {
  const dir = lean < 0 ? 'left' : lean > 0 ? 'right' : up ? 'up' : '', of = list.filter(t => t.b === button); if (!of.length) return null;
  const want = of.find(t => t.dir === dir) ?? of[0]; return fits(want, air) ? want : fits(of[0], air) ? of[0] : of.filter(t => fits(t, air)).sort((a, b) => b.long - a.long)[0] ?? null;
}
/* ---- the same few steps for all three rides. me: the ride (street-ride.js, trail-ride.js, surf-ride.js) ---- */
/** asked: the buttons that still wait for their turn, two at most. wind: seconds of winding up for a trick that was asked for on the ground, 0: none. last, lastAt: the trick before, in this same jump. kept: seconds a grab was held beyond its shortest */
export const trickState = o => Object.assign(o, {trick: null, styleSide: 1, asked: [], wind: 0, needs: 0, byThumb: false, holds: -1, btn: -1, whirl: null, nth: o.nth ?? 0, upAt: -9, upHeld: false, tap: false, last_: null, lastAt: -9, kept: 0, told: true});
/** a button that has just gone down, or -1. Asked once a step. W held down for speed is no direction (or the plain tricks would never come at full speed); W tapped shortly before the button, or any time in this air, is: me.tap */
export const button = (me, key) => { if (key.more && !me.upHeld) me.upAt = me.t; me.upHeld = !!key.more; const ago = me.t - me.upAt; me.tap = ago < .35 || me.upHeld && (ago < .6 || !!me.air && ago < me.airT); const b = key.trick ?? -1, hit = b >= 0 && b !== me.btn ? b : -1; me.btn = b; return hit; };
const put = (me, q) => { const l = me.asked; if (l.length > 1) l.length = 1; l.push(q); };
export const ask = (me, hit, key, lean = Math.sign(Math.abs(key.lean ?? 0) > .3 ? key.lean : 0)) => put(me, {b: hit, lean, up: me.tap, thumb: !!key.thumb, size: key.size ?? 0, at: me.t});
/** a button on the ground: how long Space would have been down for a jump that has room for what was asked. So long he winds up by himself, then he goes: a big trick wants a big jump, and that takes its time */
export const windFor = (kind, me, hit, key, legs, g) => { const t = key.thumb ? pickThumb(kind, hit, key.size ?? 0, 0) : pick(TRICKS[kind], hit, key.lean ?? 0, me.tap); me.needs = t.long + .12; return heldFor(t.long + .14, legs, g); };
/** ... and when he goes: over the real ground the same jump can be shorter (the landings of the long stairs, a climb). Then he jumps as much harder as the trick needs, and without a trick at least so much that it is a jump at all (HOP). air(seconds held) -> seconds in the air */
const HOP = .42;
export const enough = (me, most, air) => { const need = Math.max(me.needs, HOP); let h = me.held; while (h < most && air(h) < need) h += .08; me.needs = 0; return h; };
/** off the ground: what was asked down there begins to wait only now */
export const takeOff = me => { me.wind = me.needs = 0; me.last_ = null; for (const q of me.asked) q.at = me.t; };
/** it is done: only now it counts */
export const finish = me => { if (me.told || !me.trick) return; me.told = true; me.last_ = me.trick; me.lastAt = me.t; me.tell('did', {name: me.trick.id, label: me.trick.name, kept: me.kept, n: me.tricks}); };
/** back on the ground, or on an edge: what is not done by now does not count. Returns true when one was cut off */
export const touchDown = me => { const cut = me.style >= 0 && me.style < .88 && !me.told; if (cut) { me.told = true; me.tell('cut'); } else finish(me); if (!me.wind) me.asked.length = 0; return cut; };   // (whoever winds up while the wheels only skim over a hump keeps what they asked for)
/** may this one begin now? on: another one still runs */
export const mayBegin = (me, t, on) => { const was = on ? me.trick : me.last_; return !was || (on ? (me.style - 1) * me.slow : me.t - me.lastAt) >= -lap(was, t); };
/** the first of those that wait, when its time has come: {q, t}, or null. find(q) says which trick it would be with the air that is left */
const NEXT = {q: null, t: null};
export function nextTrick(me, on, find) {
  const l = me.asked; while (l.length && me.t - l[0].at > TUNING.style.waits) l.shift(); if (!l.length || me.tricks >= TUNING.style.most) return null;
  const q = l[0], t = find(q); if (!t) { l.shift(); if (q.b === 4) me.held = 0; return null; } if (!mayBegin(me, t, on)) return null; l.shift(); NEXT.q = q; NEXT.t = t; return NEXT; }
const easy = (me, kind, list) => { const [few, many] = EASY[kind], L = me.airLeft > .64 ? many : few; for (let k = 0; k < L.length; k++) { const t = list.find(r => r.id === L[(me.nth + k) % L.length]); if (fits(t, me.airLeft)) return t; } return null; };
/** how far a turn of the whole body has come. It has a clock of its own: when the next trick begins a little before the end (a hand that goes from one grab to the next), the turn is still finished */
export const whirls = (me, q) => q.u = me.trick === q.of ? me.style < 0 ? 1 : Math.max(q.u, me.style) : Math.min(1, q.u + STEP / q.of.long);
/** one step in the air. hit: button that went down, pressed: Space went down. Every trick that begins ends before the wheels touch */
export function airTricks(me, key, kind, hit, pressed, did) {
  const list = TRICKS[kind]; if (hit >= 0) ask(me, hit, key); else if (pressed && !key.rest) put(me, {b: 4, lean: 0, up: false, at: me.t});   // (a thumb that only rests in the air gets ready for the next jump)
  if (me.style >= 0 && me.style < 1) {                                          // the one that runs, at its own pace
    let hold = false; if (me.byThumb) { hold = me.sink && me.pressAt <= me.styleAt && me.t - me.styleAt > .18; if (hold && me.styleName !== KEPT[kind]) { me.trick = list.find(r => r.id === KEPT[kind]); me.styleName = me.trick.id; me.slow = me.trick.long; me.tell('style name', {name: me.styleName, label: me.trick.name}); } } else hold = !!me.trick?.hold && me.btn === me.holds && !me.asked.length;
    me.style = styleStep(me.style, me.airLeft, hold, STEP, me.slow); if (hold && me.style > .69) me.kept += STEP; if (me.style >= 1) finish(me); }
  const on = me.style >= 0 && me.style < 1, go = nextTrick(me, on, q => q.b === 4 ? easy(me, kind, list) : q.thumb ? pickThumb(kind, q.b, q.size, q.lean, me.airLeft) : pick(list, q.b, q.lean, q.up, me.airLeft));
  if (go) { if (on) finish(me); const {q, t} = go, thumb = q.b === 4; if (thumb) me.nth++; me.trick = t; me.styleName = t.id; me.styleSide = q.lean || (t.dir === 'left' ? -1 : t.dir === 'right' ? 1 : me.nth % 2 ? 1 : -1); me.style = 0; me.styleAt = me.t; me.slow = t.long; me.kept = 0; me.told = false; me.byThumb = thumb; me.holds = thumb ? -1 : q.b; me.wind = 0; me.tricks++; me.styles++; did.push('style'); me.tell('style', {name: t.id, n: me.tricks, label: t.name, size: q.thumb ? q.size : 0});
    if (t.whole?.[0]) { const w = me.styleSide, a = me.spin.angle; me.whirl = {of: t, u: 0, from: a, to: 180 * Math.round(a / 180) + w * 360 * t.whole[0]}; } }
  if (me.whirl) { const q = me.whirl, u = whirls(me, q), a = mix(q.from, q.to, u * u * (3 - 2 * u)); me.spin.rate = (a - me.spin.angle) / STEP; me.spin.angle = a; if (u >= 1) { me.whirl = null; me.spin.rate = 0; } return true; }
  return false;
}
export const nameOf = (kind, id) => (kind === 'surf' ? [...TRICKS.wave, ...TRICKS.air] : TRICKS[kind] ?? []).find(t => t.id === id)?.name ?? {whip: 'Whip', hand: 'Hand in the wall', air: 'Air'}[id] ?? '';
