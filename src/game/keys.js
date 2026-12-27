// Keyboard, controller and fingers (touch.js). Rides ask `keys.input()` once per step and get {lean, sink, more, less, trick, thumb: the trick is a swipe, size: how long the thumb was down before it, 0 1 2, rest: a thumb holds}. Everything else (Enter, F, M, T, Esc ...) arrives as an action, once per press.
// The four trick buttons lie under the left hand for whoever steers with the arrows (Z X C V), and under the right hand for whoever steers with W A S D (J K L I). What they do: rules/tricks.js
import {seen} from './glyphs.js';
const RIDE = {KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'more', ArrowUp: 'more', KeyS: 'less', Space: 'sink', ArrowDown: 'sink'}, TRICK = {KeyZ: 0, KeyJ: 0, KeyX: 1, KeyK: 1, KeyC: 2, KeyL: 2, KeyV: 3, KeyI: 3};
const ACT = {Enter: 'picture', KeyF: 'fog', KeyM: 'music', KeyT: 'tricks', Escape: 'pause', KeyP: 'pause', Backquote: 'tuning'};
// a controller, standard layout: A sinks, X B Y and the right shoulder are the tricks, triggers are more and less, left shoulder takes the picture, the cross brings fog (up) and the trick list (down)
const typing = e => e.target?.tagName === 'INPUT' && e.target.type !== 'range';   // a name for the list of high scores: letters are letters then
const PAD = {sink: 0, trick0: 2, trick1: 1, trick2: 3, trick3: 5, picture: 4, less: 6, more: 7, music: 8, pause: 9, fog: 12, tricks: 13}, MENU = {up: 12, down: 13, left: 14, right: 15};
export class Keys {
  constructor(onAction = () => {}, onAny = () => {}) {
    this.down = new Set(); this.act = onAction; this.any = onAny; this.tapMode = false; this.sunk = false; this.pad = {}; this.last = 0; this.trick = -1; this.tapped = -1; this.menu = {}; this.byThumb = false; this.out = {lean: 0, sink: false, more: false, less: false, trick: -1, thumb: false, size: 0, rest: false}; this.size = 0; this.look = [0, 0]; this.finger = null;
    if (typeof addEventListener === 'undefined') return;
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return; if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Enter') e.preventDefault(); if (e.repeat) return; this.press(e.code, e); }, {passive: false});
    addEventListener('keyup', e => { if (/^(Meta|OS)/.test(e.code)) return this.clear(); this.release(e.code); });   // macOS hides key releases while Cmd is down
    addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
  }
  press(code, e) {
    if (this.down.has(code)) return; this.down.add(code); this.last = performance.now(); seen(code); const ride = RIDE[code], act = ACT[code]; if (this.any(code, e) === true) return;   // true: the title or a menu took it
    if (ride === 'sink' && this.tapMode) this.sunk = !this.sunk; if (TRICK[code] !== undefined) { this.trick = this.tapped = TRICK[code]; this.byThumb = false; } if (act) this.act(act, e);
  }
  release(code) { this.down.delete(code); if (TRICK[code] === this.trick) { this.trick = -1; for (const c of this.down) if (TRICK[c] !== undefined) this.trick = TRICK[c]; } }
  clear() { this.down.clear(); this.sunk = false; this.trick = this.tapped = -1; this.finger?.clear(); }
  on(what) { for (const c of this.down) if (RIDE[c] === what) return true; return false; }
  /** once a picture. In a menu (menu = true) the stick and the cross step like the arrow keys */
  poll(menu = false) {
    const g = [...(navigator.getGamepads?.() ?? [])].find(p => p?.connected); if (!g) { this.stick = 0; return; } const b = i => !!(g.buttons[i]?.pressed || g.buttons[i]?.value > .3), was = this.pad, now = {}, x = g.axes[0] ?? 0, y = g.axes[1] ?? 0; for (const k in PAD) now[k] = b(PAD[k]); this.stick = Math.abs(x) > .25 ? x : b(14) ? -1 : b(15) ? 1 : 0; this.look = [Math.abs(g.axes[2] ?? 0) > .15 ? g.axes[2] : 0, Math.abs(g.axes[3] ?? 0) > .15 ? g.axes[3] : 0];
    const step = {ArrowUp: b(MENU.up) || y < -.6, ArrowDown: b(MENU.down) || y > .6, ArrowLeft: b(MENU.left) || x < -.6, ArrowRight: b(MENU.right) || x > .6}; for (const k in step) if (step[k] && !this.menu[k]) { this.last = performance.now(); seen('Pad'); if (menu) this.any(k); } this.menu = step;
    for (const k in now) if (now[k] && !was[k]) { this.last = performance.now(); seen('Pad'); if (menu && (k === 'fog' || k === 'tricks')) continue; if (this.any('Pad' + k) === true) continue; if (k === 'sink' && this.tapMode) this.sunk = !this.sunk; if (k.startsWith('trick') && k !== 'tricks') { this.tapped = +k[5]; this.byThumb = false; } else if (/picture|fog|music|pause|tricks/.test(k)) this.act(k); } if (this.stick) this.last = performance.now(); this.pad = now;
  }
  /** eat = false: only looks. Otherwise a quick tap on a trick button is used up by the first step that asks */
  input(eat = true) { const o = this.out, s = this.stick || 0; o.lean = s ? Math.sign(s) * Math.min(1, Math.abs(s) * 1.1) : (this.on('right') ? 1 : 0) - (this.on('left') ? 1 : 0); o.sink = this.tapMode ? this.sunk : this.on('sink') || !!this.pad.sink; o.more = this.on('more') || !!this.pad.more; o.less = this.on('less') || !!this.pad.less;
    let t = this.trick; if (t < 0) for (let i = 0; i < 4; i++) if (this.pad['trick' + i]) t = i; o.thumb = o.rest = false; o.size = 0; if (this.tapped >= 0) { t = this.tapped; o.thumb = this.byThumb; o.size = this.size; if (eat) this.tapped = -1; } o.trick = t; this.finger?.put(o); return o; }   // a tap shorter than one picture still counts once
}
