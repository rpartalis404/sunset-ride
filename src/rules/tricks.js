// EVERY TRICK, its button and its name, in one table. The rides (street-ride.js, trail-ride.js, surf-ride.js) pick from it, the body (src/rider) does it, the menu (game/moves.js) lists it.
// Four buttons, each alone or together with left, right or up (W tapped just before):   0 = Z or J     1 = X or K     2 = C or L     3 = V or I     (Space in the air still does an easy one by itself)
//   id     what ride.styleName says while it runs (ride.style goes from 0 to 1, ride.trick is the row, ride.styleSide is -1 or 1: the side of the arrow, for what can go both ways)
//   long   seconds it takes when there is time.   least: the shortest in which it still looks right. With less air than that the plain one of the same button is done, squeezed
//   hold   kept as long as the button is down: out within the first .18 s, back in the last
//   board  whole turns of the board or, on the bike, of bars or frame: [roll (plus = kickflip, toward the toes), yaw (plus = clockwise from above), pitch]
//   whole  turns of rider and board together: [yaw, pitch (minus = backwards, head over the back)]. The yaw is ride.spin.angle, done by the rules; the pitch is the body's
import {TUNING, STEP, mix, heldFor, styleStep} from './feel.js';
export const BUTTONS = [['Z', 'J'], ['X', 'K'], ['C', 'L'], ['V', 'I']];
const T = (b, dir, id, name, long, least, more = {}) => ({b, dir, id, name, long, least, hold: false, ...more}), H = {hold: true};
export const TRICKS = {
  board: [
    T(0, '', 'flip', 'Kickflip', .44, .25, {board: [1, 0, 0]}), T(0, 'left', 'heel', 'Heelflip', .44, .25, {board: [-1, 0, 0]}), T(0, 'right', 'double', 'Double kickflip', .62, .44, {board: [2, 0, 0]}), T(0, 'up', 'hard', 'Hardflip', .52, .34, {board: [1, -.5, 0]}),
    T(1, '', 'grab', 'Indy', .46, .30, H), T(1, 'left', 'melon', 'Melon', .46, .30, H), T(1, 'right', 'stale', 'Stalefish', .50, .34, H), T(1, 'up', 'nosegrab', 'Nose grab', .46, .30, H),
    T(2, '', 'shove', 'Pop shove-it', .38, .24, {board: [0, .5, 0]}), T(2, 'left', 'bigshove', '360 shove-it', .54, .36, {board: [0, -1, 0]}), T(2, 'right', 'tre', '360 flip', .60, .40, {board: [1, 1, 0]}), T(2, 'up', 'impossible', 'Impossible', .56, .38, {board: [0, 0, 1]}),
    T(3, '', 'method', 'Method', .62, .42, H), T(3, 'left', 'airwalk', 'Airwalk', .62, .44, H), T(3, 'right', 'mctwist', '540', 1.0, .78, {whole: [1.5, 0]}), T(3, 'up', 'backflip', 'Backflip', .98, .76, {whole: [0, -1]})],
  bike: [
    T(0, '', 'bars', 'Barspin', .44, .28, {board: [0, 1, 0]}), T(0, 'left', 'tailwhip', 'Tailwhip', .62, .44, {board: [0, -1, 0]}), T(0, 'right', 'xup', 'X-up', .46, .32, H), T(0, 'up', 'truck', 'Truck driver', .90, .70, {whole: [1, 0], board: [0, 1, 0]}),
    T(1, '', 'wings', 'No-hander', .50, .34, H), T(1, 'left', 'onehand', 'One-hander', .44, .30, H), T(1, 'right', 'cancan', 'Can-can', .54, .38, H), T(1, 'up', 'superman', 'Superman', .68, .50, H),
    T(2, '', 'flat', 'Tabletop', .48, .32, H), T(2, 'left', 'turndown', 'Turndown', .50, .34, H), T(2, 'right', 'lookback', 'Look back', .50, .34, H), T(2, 'up', 'nofoot', 'No-footer', .50, .34, H),
    T(3, '', 'backflip', 'Backflip', 1.0, .78, {whole: [0, -1]}), T(3, 'left', 'spin', '360', .80, .58, {whole: [1, 0]}), T(3, 'right', 'spin', '360', .80, .58, {whole: [1, 0]}), T(3, 'up', 'frontflip', 'Front flip', 1.0, .78, {whole: [0, 1]})],
  // on the face of the wave, any time. In the hollow only what is held
  wave: [
    T(0, '', 'snap', 'Snap', .95, .95), T(0, 'left', 'cutback', 'Cutback', 1.9, 1.9), T(0, 'right', 'floater', 'Floater', 1.5, 1.5), T(0, 'up', 'tail', 'Tail slide', 1.1, 1.1),
    T(1, '', 'soul', 'Soul arch', .9, .5, H), T(1, 'left', 'layback', 'Layback', 1.0, .5, H), T(1, 'right', 'nose', 'Hang five', 1.2, .6, H), T(1, 'up', 'coffin', 'Coffin ride', 1.3, .7, H),
    T(2, '', 's360', 'Surface 360', 1.1, 1.1)],
  // above the lip
  air: [
    T(0, '', 'around', 'Air reverse', .62, .40, {whole: [1, 0]}), T(0, 'left', 'alley', 'Alley-oop', .62, .40, {whole: [-1, 0]}), T(0, 'right', 'around', 'Air reverse', .62, .40, {whole: [1, 0]}),
    T(1, '', 'slob', 'Slob grab', .50, .32, H), T(1, 'left', 'stale', 'Stalefish', .50, .32, H), T(1, 'right', 'method', 'Method', .56, .36, H), T(1, 'up', 'superman', 'Superman', .70, .50, H),
    T(2, '', 'shove', 'Shove-it', .52, .34, {board: [0, 1, 0]}), T(3, '', 'rodeo', 'Rodeo flip', .95, .70, {whole: [1, -1]}), T(3, 'up', 'backflip', 'Backflip', .95, .70, {whole: [0, -1]})],
};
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
/** the trick of a swipe: the size that was asked for, or the next smaller one when there is not enough air for it, or null */
export function pickThumb(kind, b, size, lean, air = 9, spare = .06) {
  const row = THUMB[kind]?.[b]; if (!row) return null; const list = TRICKS[kind]; for (let k = size; k >= 0; k--) { const id = k === 2 && lean && row[3] || row[k], t = list.find(t => t.id === id && (t.dir !== 'left' || lean <= 0 || !t.whole)) ?? list.find(t => t.id === id); if (t && air - spare >= t.least) return t; } return null; }
/** which one: button 0..3, lean -1 | 0 | 1, up: W is down, air: seconds left. Without enough air it is the plain one of that button, then any of its group that fits, or null */
export function pick(list, button, lean, up, air = 9, spare = .06) {
  const dir = lean < 0 ? 'left' : lean > 0 ? 'right' : up ? 'up' : '', of = list.filter(t => t.b === button), fits = t => t && air - spare >= t.least; if (!of.length) return null;
  const want = of.find(t => t.dir === dir) ?? of[0]; return fits(want) ? want : fits(of[0]) ? of[0] : of.filter(fits).sort((a, b) => b.least - a.least)[0] ?? null;
}
/* ---- the same few steps for the skateboard and the bike. me: the ride (street-ride.js, trail-ride.js) ---- */
export const trickState = o => Object.assign(o, {trick: null, styleSide: 1, asked: null, byThumb: false, holds: -1, btn: -1, whirl: null, nth: o.nth ?? 0, upAt: -9, upHeld: false, tap: false});
/** a button that has just gone down, or -1. Asked once a step. W held down for speed is no direction (or the plain tricks would never come at full speed); W tapped shortly before the button, or any time in this air, is: me.tap */
export const button = (me, key) => { if (key.more && !me.upHeld) me.upAt = me.t; me.upHeld = !!key.more; const ago = me.t - me.upAt; me.tap = ago < .35 || me.upHeld && (ago < .6 || !!me.air && ago < me.airT); const b = key.trick ?? -1, hit = b >= 0 && b !== me.btn ? b : -1; me.btn = b; return hit; };
export const ask = (me, hit, key) => { me.asked = {b: hit, lean: Math.sign(Math.abs(key.lean ?? 0) > .3 ? key.lean : 0), up: me.tap, thumb: !!key.thumb, size: key.size ?? 0}; };
/** a button on the ground: the rider pops by himself, just high enough for what was asked. Returns how long Space would have been down for that */
export const popFor = (kind, me, hit, key, legs, g) => heldFor((key.thumb ? pickThumb(kind, hit, key.size ?? 0, 0) : pick(TRICKS[kind], hit, key.lean ?? 0, me.tap)).long + .17, legs, g);
/** one step in the air. hit: button that went down, pressed: Space went down. Every trick that begins ends before the wheels touch */
export function airTricks(me, key, kind, hit, pressed, did) {
  const Y = TUNING.style, list = TRICKS[kind], on = me.style >= 0 && me.style < 1; if (hit >= 0) ask(me, hit, key); else if (pressed && !key.rest) me.asked = {b: 4, lean: 0, up: false};   // (a thumb that only rests in the air gets ready for the next jump)
  if (on && me.asked) me.slow = Math.min(me.slow, Math.max(me.trick?.least ?? Y.quick, (me.airLeft - Y.spare - .34) / (1 - me.style)));   // the next one is waiting: this one hurries, so that both fit
  if (me.asked && !on) {
    const q = me.asked, thumb = q.b === 4, fits = t => me.airLeft - Y.spare >= t.least; me.asked = null; let t = null;
    if (me.tricks < Y.most) { if (thumb) { const [few, many] = EASY[kind], L = me.airLeft > .64 ? many : few; for (let k = 0; k < L.length && !t; k++) { const c = list.find(r => r.id === L[(me.nth + k) % L.length]); if (fits(c)) t = c; } me.nth++; } else t = q.thumb ? pickThumb(kind, q.b, q.size, q.lean, me.airLeft, Y.spare) : pick(list, q.b, q.lean, q.up, me.airLeft, Y.spare); }
    if (t) { me.trick = t; me.styleName = t.id; me.styleSide = q.lean || (t.dir === 'left' ? -1 : t.dir === 'right' ? 1 : me.nth % 2 ? 1 : -1); me.style = 0; me.styleAt = me.t; me.slow = t.long; me.byThumb = thumb; me.holds = thumb ? -1 : q.b; me.tricks++; me.styles++; did.push('style'); me.tell('style', {name: t.id, n: me.tricks, label: t.name, size: q.thumb ? q.size : 0});
      if (t.whole?.[0]) { const w = me.styleSide, a = me.spin.angle; me.whirl = {from: a, to: 180 * Math.round(a / 180) + w * 360 * t.whole[0]}; } }
    else if (thumb) me.held = 0; }
  if (me.style >= 0 && me.style < 1) {
    let hold = false; if (me.byThumb) { hold = me.sink && me.pressAt <= me.styleAt && me.t - me.styleAt > .18; if (hold && me.styleName !== KEPT[kind]) { me.trick = list.find(r => r.id === KEPT[kind]); me.styleName = me.trick.id; me.tell('style name', {name: me.styleName, label: me.trick.name}); } } else hold = !!me.trick?.hold && me.btn === me.holds && !me.asked;
    me.style = styleStep(me.style, me.airLeft, hold, STEP, me.slow); }
  if (me.whirl) { const q = me.whirl, u = me.style < 0 ? 1 : me.style, a = mix(q.from, q.to, u * u * (3 - 2 * u)); me.spin.rate = (a - me.spin.angle) / STEP; me.spin.angle = a; if (u >= 1) { me.whirl = null; me.spin.rate = 0; } return true; }
  return false;
}
export const nameOf = (kind, id) => (kind === 'surf' ? [...TRICKS.wave, ...TRICKS.air] : TRICKS[kind] ?? []).find(t => t.id === id)?.name ?? {whip: 'Whip', hand: 'Hand in the wall', air: 'Air'}[id] ?? '';
