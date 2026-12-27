// FINGERS. The whole game on a phone, with two thumbs or only one, and nothing on the screen but two small buttons:
//   left half      rest the thumb and slide it: left and right lean, up is faster, down is slower. A short tap: a small jump
//   right half     hold and let go: jump, the longer the higher. Swipe: a trick. The direction says which kind, and how long the thumb was down before says how big (rules/tricks.js, THUMB). From the ground it jumps by itself.
//                  One touch, one trick: the next one needs the thumb to come up first. Keep it down after a swipe to hold on (a grab, a slide along the lip of the wave)
//   the sky        drag there to look around
//   only one thumb: on the right it leans, too, when it is dragged slowly
// Nobody has to touch anything: the ride goes on by itself, as with the keys. The round button at the top right is the pause on a ride and closes every page.
//   const fingers = new Touch(keys, {mode, look})     mode(): 'ride' on the ground, 'air' while flying, 'film' (a tap goes on), 'prints' (the pictures on the log: swipe, tap), '' somebody else's turn
//   edge(): would letting go right now end on an edge? then the ring lights up     look(x, y): the view is dragged, in pixels.   keys.input() asks put(o) once a step.   keys.any('Touch') is called inside every real touch: only there an iPhone lets the sound begin
import {hand, seen, finger} from './glyphs.js';
import {sizeOf} from '../rules/tricks.js';
const REACH = 58, SOFT = 5, UP = 34, DOWN = 38, EDGE = 20;   // CSS pixels: full lean, the still middle, more, less, the strip on the left that belongs to the browser
const TAP = 230, FAR = 13, PULSE = 85, SWIFT = .24, LOFTY = .14, LONG = 22, REST = 150;   // ms: how short a tap is, px: how still, ms: how long its small jump is pressed, px a ms: what is a swipe, and in the air, where nobody wants to lean slowly, already a lazy one, px: how long, ms: a thumb that rests in the air
const {abs, sign, min, max, hypot} = Math, now = () => performance.now(), soft = d => { const k = min(1, max(0, abs(d) - SOFT) / (REACH - SOFT)); return sign(d) * k * (.62 + .38 * k); };
export class Touch {
  constructor(keys, {mode = null, look = () => {}} = {}) {
    Object.assign(this, {keys, look, left: null, right: null, eye: null, other: null, pulse: 0, asked: -999, lean: 0, more: false, less: false, sink: false, trick: -1, late: 0, fill: 0, size: 0, sunkAt: 0, lay: 0, rose: -999}); this.mode = mode ?? (() => document.body.classList.contains('riding') && !document.body.classList.contains('resting') ? 'ride' : '');
    if (typeof document === 'undefined') return; keys.finger = this; const e = this.el = document.createElement('div'); e.id = 'fingers';
    e.innerHTML = `<button type="button" class="shot" aria-label="Take a picture">${finger('picture')}</button><button type="button" class="halt" aria-label="Pause, or close the page">${finger('pause')}${finger('cross')}</button><i class="ring"><b></b></i><i class="hold"><b></b></i>`; document.body.append(e); this.ring = e.querySelector('.ring'); this.dot = this.ring.firstElementChild; this.held = e.querySelector('.hold'); this.core = this.held.firstElementChild;
    const on = (name, f, o = {passive: false}) => addEventListener(name, f, o);
    on('pointerdown', ev => this.down(ev)); on('pointermove', ev => this.move(ev)); on('pointerup', ev => this.up(ev)); on('pointercancel', ev => this.up(ev, true)); addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); else this.awake(); });
    // an iPhone lets sound begin only at the end of a touch, so it is asked there, inside the event itself
    for (const n of ['touchend', 'click']) on(n, ev => { if (n === 'click' && ev.pointerType && ev.pointerType !== 'touch') return; if (n === 'touchend' || ev.pointerType === 'touch') this.keys.any('Touch'); }, {passive: true, capture: true});
    // no zoom, no lens, no menu over a long press; the pages scroll as always
    const play = ev => !ev.target.closest?.('.page, #tuning, button, a, input'); on('touchstart', ev => { if (play(ev) && ev.cancelable) ev.preventDefault(); }); on('touchmove', ev => { if (!ev.target.closest?.('.page, #tuning, input') && ev.cancelable) ev.preventDefault(); }); for (const n of ['gesturestart', 'gesturechange']) on(n, ev => ev.preventDefault()); on('contextmenu', ev => { if (hand.now === 'touch') ev.preventDefault(); });
    // the two buttons. The camera: a tap takes a picture; held, time almost stands still, and sliding the same finger swings around the rider until it lets go
    const shot = e.querySelector('.shot'), halt = e.querySelector('.halt'); let from = null; halt.addEventListener('pointerdown', ev => { ev.preventDefault(); this.clear(); this.tick(); if (document.querySelector('.page.on')) keys.any('Escape'); else keys.act('pause'); });   // always in the same place: pause on a ride, on a page the way back
    shot.addEventListener('pointerdown', ev => { ev.preventDefault(); shot.setPointerCapture?.(ev.pointerId); from = {id: ev.pointerId, x: ev.clientX, y: ev.clientY}; this.tick(); keys.down.add('Enter'); keys.act('picture', ev); });
    shot.addEventListener('pointermove', ev => { if (from?.id === ev.pointerId) keys.look = [max(-1, min(1, (ev.clientX - from.x) / 70)), max(-1, min(1, (ev.clientY - from.y) / 90))]; }); const end = ev => { if (from?.id !== ev.pointerId) return; from = null; keys.look = [0, 0]; keys.down.delete('Enter'); }; shot.addEventListener('pointerup', end); shot.addEventListener('pointercancel', end); shot.addEventListener('lostpointercapture', end);
  }
  tick(ms = 8) { try { navigator.vibrate?.(ms); } catch { /* not everywhere */ } }
  /** whoever only watches does not touch the screen, and it shall not go dark for that */
  async awake() { if (this.lock && !this.lock.released || document.hidden) return; try { this.lock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed, low battery */ } }
  down(ev) {
    if (ev.pointerType !== 'touch') return; seen('Touch'); this.awake(); const m = this.mode(), t = ev.target; if (!m || t.closest?.('button, a, input, label, .page, #tuning, #rest, #start')) return; const f = {id: ev.pointerId, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, t0: now(), far: 0, own: 0, last: ev.timeStamp, trail: [[0, ev.clientX, ev.clientY]], swiped: false}; this.keys.last = f.t0;
    if (m !== 'ride' && m !== 'air') { this.other ??= f; return; } if (f.x < EDGE) return; const w = innerWidth, h = innerHeight;
    if (f.y < h * .30 && !this.eye) { this.eye = f; return; }
    if (f.x < w / 2 && !this.left) { this.left = f; this.show(this.ring, f); this.steer(f); return; } if (this.right) return;
    this.right = f; this.show(this.held, f); if (m === 'ride') { this.press(); } else this.late = f.t0 + REST;   // in the air a thumb comes down to swipe: only if it rests it is the thumb that holds
  }
  press() { this.late = 0; if (this.keys.tapMode) { const t = now(); this.keys.sunk = !this.keys.sunk; if (this.keys.sunk) this.sunkAt = t; else { this.tick(); this.lay = t - this.sunkAt; this.rose = t; } } else this.sink = true; }   // (tap instead of hold: the time between the two taps counts as held)
  move(ev) {
    if (ev.pointerType !== 'touch') return; const id = ev.pointerId, f = this.left?.id === id ? this.left : this.right?.id === id ? this.right : this.eye?.id === id ? this.eye : this.other?.id === id ? this.other : null; if (!f) return;
    const dx = ev.clientX - f.x, dy = ev.clientY - f.y; f.x = ev.clientX; f.y = ev.clientY; f.far = max(f.far, hypot(f.x - f.x0, f.y - f.y0)); this.keys.last = now();
    if (f === this.eye) return this.look(dx, dy); if (f === this.left) return this.steer(f); if (f === this.right) this.swipe(f, ev);
  }
  /** the left thumb: where it went down is the middle, and the middle comes along when it goes far, so that the way back answers at once */
  steer(f) {
    let x = f.x - f.x0, y = f.y - f.y0; const wide = REACH * 1.15, high = 74; if (abs(x) > wide) { f.x0 = f.x - sign(x) * wide; x = sign(x) * wide; } if (abs(y) > high) { f.y0 = f.y - sign(y) * high; y = sign(y) * high; }
    this.lean = soft(x); this.more = y < -(this.more ? UP * .62 : UP); this.less = y > (this.less ? DOWN * .62 : DOWN); this.ring.classList.toggle('up', this.more); this.ring.classList.toggle('down', this.less); this.dot.style.transform = `translate(${max(-46, min(46, x)).toFixed(1)}px, ${max(-46, min(46, y)).toFixed(1)}px)`; if (f.x0 !== f.rx || f.y0 !== f.ry) { f.rx = f.x0; f.ry = f.y0; this.ring.style.transform = `translate(${f.x0.toFixed(1)}px, ${f.y0.toFixed(1)}px)`; }
  }
  /** the right thumb: fast is a swipe, slow is leaning (for whoever plays with one thumb). Reckoned with the finger's own times, because a slow phone tells several steps at once; a rest before the swipe counts for a moment only */
  swipe(f, ev) {
    const all = ev.getCoalescedEvents?.(); for (const e of all?.length ? all : [ev]) { f.own += max(0, min(50, e.timeStamp - f.last)); f.last = e.timeStamp; f.trail.push([f.own, e.clientX, e.clientY]); } while (f.trail.length > 2 && f.own - f.trail[0][0] > 150) f.trail.shift();
    if (f.swiped) return;   // one touch, one trick. Before, thumbs that just went around in circles did a hundred and fifty a minute
    const t = now(), [t1, x1, y1] = f.trail[0], x = f.x - x1, y = f.y - y1, far = hypot(x, y), ms = max(8, f.own - t1);
    if (far > LONG && far / ms > (this.mode() === 'air' ? LOFTY : SWIFT)) { const b = abs(x) > abs(y) ? x > 0 ? 1 : 3 : y < 0 ? 0 : 2; f.swiped = true; f.trail = [[f.own, f.x, f.y]]; f.slow = false; this.late = 0; this.sink = false; if (this.keys.tapMode) this.keys.sunk = false; this.trick = this.keys.tapped = b; this.keys.byThumb = true; this.keys.size = sizeOf((this.keys.tapMode && t - this.rose < 320 ? this.lay : t - f.t0 - ms) / 1000); this.asked = t; this.tick(12); this.flash(f, b); return; }
    if (f.far > FAR && this.late) this.late = max(this.late, t + 60); if (!this.left && f.far > 20) f.slow = true; f.lean = f.slow ? soft(f.x - f.x0) : 0; if (f.slow && abs(f.x - f.x0) > REACH * 1.15) f.x0 = f.x - sign(f.x - f.x0) * REACH * 1.15;
  }
  up(ev, lost = false) {
    if (ev.pointerType !== 'touch') return; const id = ev.pointerId, t = now(), short = f => t - f.t0 < TAP && f.far < FAR;
    if (this.eye?.id === id) { const f = this.eye; this.eye = null; if (!lost && short(f)) this.pulse = t + PULSE; return; } if (this.other?.id === id) { const f = this.other; this.other = null; if (!lost) this.answer(f, t); return; }
    if (this.left?.id === id) { const f = this.left; this.left = null; this.lean = 0; this.more = this.less = false; this.hide(this.ring); if (!lost && short(f)) this.pulse = t + PULSE; return; }
    if (this.right?.id === id) { const f = this.right; this.right = null; this.hide(this.held); this.trick = -1; if (this.late) { this.late = 0; if (!lost && f.far < FAR) this.pulse = t + PULSE; } else if (this.sink && t - f.t0 < PULSE) this.pulse = f.t0 + PULSE; this.sink = false; }
  }
  /** a tap or a swipe that is not for the ride goes on as the key it stands for */
  answer(f, t) {
    const m = this.mode(), x = f.x - f.x0, y = f.y - f.y0, any = c => this.keys.any(c); if (m === 'film') return void any('Space'); if (m !== 'prints') return;
    if (hypot(x, y) < FAR) { if (t - f.t0 < 420) any('Space'); } else if (abs(x) > abs(y)) { if (abs(x) > 30) any(x < 0 ? 'ArrowRight' : 'ArrowLeft'); } else if (y > 40) any('ArrowDown');
  }
  clear() { this.left = this.right = this.eye = this.other = null; this.lean = 0; this.sink = this.more = this.less = false; this.trick = -1; this.late = this.pulse = 0; if (this.el) { this.hide(this.ring); this.hide(this.held); } }
  /** once a step (keys.input): what the fingers want is added to what the keys want */
  put(o) {
    if (!this.left && !this.right && !this.pulse) return; const t = now(); if (this.late && t > this.late) this.press(); if (this.pulse && t > this.pulse) this.pulse = 0;
    let lean = this.left ? this.lean : this.right?.lean ?? 0; if (t - this.asked < 130 && abs(lean) < .5) lean = 0;   /* a thumb that only rests a little beside its middle does not make another trick out of a swipe */
    if (abs(lean) > abs(o.lean)) o.lean = lean; if (this.sink || this.pulse) o.sink = true; if (this.more) o.more = true; if (this.less) o.less = true; if (o.trick < 0 && this.trick >= 0) { o.trick = this.trick; o.thumb = true; o.size = this.keys.size; } if (this.sink) o.rest = true;
    if (this.right) { const k = this.sink ? min(1, (t - this.right.t0) / 1000) : 0, z = this.sink ? sizeOf((t - this.right.t0) / 1000) : 0; if (z !== this.size) { this.size = z; this.held.classList.toggle('mid', z === 1); this.held.classList.toggle('big', z === 2); if (z) this.tick(5); } const e = this.sink && !!this.edge?.(); if (e !== this.lit) { this.lit = e; this.held.classList.toggle('now', e); if (e) this.tick(10); } if (abs(k - this.fill) > .02 || !k !== !this.fill) { this.fill = k; this.core.style.transform = `scale(${(.42 + .58 * k).toFixed(3)})`; } }
  }
  /* what one sees: a quiet ring where the thumb rests, under it, so it covers nothing */
  show(e, f) { e.style.transform = `translate(${f.x}px, ${f.y}px)`; e.classList.add('on'); }
  hide(e) { e.classList.remove('on', 'up', 'down', 'mid', 'big', 'now'); if (e === this.held) { this.fill = 0; this.size = 0; this.lit = false; this.core.style.transform = 'scale(.42)'; } else this.dot.style.transform = 'none'; }
  flash(f, b) { const a = [-90, 0, 90, 180][b]; this.held.animate?.([{transform: `translate(${f.x}px, ${f.y}px) rotate(${a}deg) scale(1, 1)`}, {transform: `translate(${f.x}px, ${f.y}px) rotate(${a}deg) scale(1.5, .72)`}, {transform: `translate(${f.x}px, ${f.y}px) rotate(${a}deg) scale(1, 1)`}], {duration: 260, easing: 'ease-out'}); this.held.style.transform = `translate(${f.x}px, ${f.y}px)`; }
}
