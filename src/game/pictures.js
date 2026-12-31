// PICTURES. Tap C: a click, a white border, and the picture slides into the rider's pocket; the ride goes on. The game frames it: the rider at one third, the sun or a sight at the other.
// Hold C: time almost stands still and the mouse (or A and D) swings around the rider; letting go takes the picture.
// The game takes three of its own without a word: the best float, the first time a moment is found, the last light. On the log the evening's pictures lie in front of the rider; one of them becomes a postcard.
//   const pics = new Pictures({keep, click})
//   k = pics.time(dt, held)          how fast time runs           pics.swing(cam, S, level)     turns the ready camera around the rider
//   if (pics.due) { if (pics.due === 'tap') pics.frame(...); draw; pics.copy(canvas, meta) }
import * as THREE from 'three/webgpu';
import './pages.css';
import {LIGHT} from '../shared/device.js';
const {sin, cos, atan, atan2, tan, abs, min, max, hypot, exp, PI} = Math, W = 1200, H = 800, WIDE = W / H, clamp = (x, a, b) => max(a, min(b, x)), wrap = a => atan2(sin(a), cos(a));
const up = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), right = new THREE.Vector3(), q = new THREE.Quaternion(), qx = new THREE.Quaternion();
export class Pictures {
  constructor({click = () => {}} = {}) {
    Object.assign(this, {click, due: null, down: false, t: 0, k: 1, yaw: 0, pitch: 0, rest: 9, tonight: [], best: 0, laid: false, at: 0, calm: false}); if (typeof document === 'undefined') return;
    const add = id => { const e = document.createElement('div'); e.id = id; document.body.append(e); return e; }; this.flash = add('flash'); this.print = add('print'); this.prints = add('prints');
    // all paper is there before the ride begins. A phone gets each sheet when it is needed, and no more than six large ones: together they would take 50 MB
    this.sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.ink = c.getContext('2d', {alpha: false}); c.ink.fillRect(0, 0, 1, 1); return c; }; this.slip = () => { const c = document.createElement('canvas'); c.width = 480; c.height = 320; c.ink = c.getContext('2d', {alpha: false}); c.ink.imageSmoothingQuality = 'high'; c.ink.fillRect(0, 0, 1, 1); c.of = ''; return c; };
    this.pool = LIGHT ? [] : Array.from({length: 12}, this.sheet); this.small = LIGHT ? [] : Array.from({length: 14}, this.slip);
  }
  /** behind the opening: every sheet of paper takes one picture, because the very first copy of all is slow */
  ready(from) { for (const c of this.pool) c.ink.drawImage(from, 0, 0, W, H); for (const c of this.small) c.ink.drawImage(from, 0, 0, 480, 320); }
  /* ---------- the key ---------- */
  time(dt, down, lean = 0) {
    if (down && !this.down) { this.t = 0; this.slow = false; } if (down) { this.t += dt; if (this.t > .2) this.slow = true; if (this.slow) { this.yaw += lean * dt * 1.5; this.rest = 0; } } else if (this.down) { this.due = this.slow ? 'held' : 'tap'; this.slow = false; } this.down = down;
    const goal = this.slow ? .012 : 1; this.k += (goal - this.k) * (1 - exp(-dt / .065)); if (abs(this.k - goal) < .003) this.k = goal; if (!this.slow) { this.rest = this.held ? 0 : this.rest + dt * (lean ? 2 : 1); /* held: the mouse button is still down */ /* a turned view stays for a good second, then it comes home softly; sooner when the rider is steered */ if (this.rest > 1.2) { const r = 1 - 2 ** (-dt / .42 * min(1, (this.rest - 1.2) / .8)), a = 2.2 * dt; this.yaw -= clamp(this.yaw * r, -a, a); this.pitch -= clamp(this.pitch * r, -a, a); if (abs(this.yaw) + abs(this.pitch) < 5e-4) this.yaw = this.pitch = 0; } } return this.k;
  }
  /** the mouse, in pixels */
  look(x, y) { this.rest = 0; const far = this.slow ? PI * 1.02 : 2.3; this.yaw = this.slow ? this.yaw + x * .0052 : clamp(this.yaw + x * .0036, -far, far); this.pitch = clamp(this.pitch + y * .0026, -.22, .62); }
  stick(x, y, dt) { if (x || y) { this.rest = 0; this.yaw = clamp(this.yaw + x * dt * 2.2, this.slow ? -99 : -2.3, this.slow ? 99 : 2.3); this.pitch = clamp(this.pitch + y * dt * 1.2, -.22, .62); } }
  /** the camera that is ready to draw turns around the rider's chest */
  swing(cam, S, level) {
    if (!this.yaw && !this.pitch) return; o.set(cam.position.x - S.x, cam.position.y - S.y - .95, cam.position.z - S.z); q.setFromAxisAngle(up, -this.yaw); o.applyQuaternion(q); cam.quaternion.premultiply(q);
    right.set(1, 0, 0).applyQuaternion(cam.quaternion); qx.setFromAxisAngle(right, -this.pitch); o.applyQuaternion(qx); cam.quaternion.premultiply(qx); cam.position.set(S.x + o.x, S.y + .95 + o.y, S.z + o.z); const low = level(cam.position.x, cam.position.z) + .38; if (cam.position.y < low) cam.position.y = low; cam.updateMatrixWorld();
  }
  /* ---------- the game frames one ---------- */
  /** to: the sight [x, y, z] or null; sun: a point far away where the sun is; blocked(x, z) -> how bad a place is for a camera (0 is free), ground(x, z) */
  frame(cam, S, to, sun, blocked, ground) {
    const fov = to?.[3] ?? 37, half = tan(fov * PI / 360), a1 = atan(.42 * half * WIDE), a2 = atan(.36 * half * WIDE), D = to?.[4] ?? 4.7, back = atan2(S.x - cam.position.x, cam.position.z - S.z); let best = null;
    const tries = []; for (const [p, w] of [[to, 0], [sun, to ? 1.2 : 0]]) if (p) { const b = atan2(p[0] - S.x, S.z - p[2]); for (const g of [1, -1]) tries.push({yaw: b - a2 * g, way: b - (a1 + a2) * g, cost: w}); } for (const g of [1, -1]) tries.push({yaw: back + a1 * g, way: back, cost: 2.2});
    for (const t of tries) { t.x = S.x - sin(t.way) * D; t.z = S.z + cos(t.way) * D; t.cost += blocked(t.x, t.z) + .25 * abs(wrap(t.way - back)) / PI; if (!best || t.cost < best.cost) best = t; }
    const g = ground(best.x, best.z), lift = max(0, S.y - ground(S.x, S.z)), rise = g - (S.y - lift), y = max(g + .55, min(g, S.y - lift) + .98 + lift * .45, rise > .7 ? g + 1.25 : 0), cy = S.y + .74, pitch = atan2(cy - y, D) + atan(.16 * half); cam.position.set(best.x, y, best.z); cam.fov = cam.aspect >= WIDE ? fov : 2 * atan(half * WIDE / cam.aspect) * 180 / PI; cam.up.set(0, 1, 0);
    cam.lookAt(best.x + sin(best.yaw) * cos(pitch), y + sin(pitch), best.z - cos(best.yaw) * cos(pitch)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return best;
  }
  /* ---------- paper ---------- */
  paper() { let c = this.pool.find(p => !this.tonight.some(t => t.canvas === p)); if (!c && LIGHT && this.pool.length < 6) this.pool.push(c = this.sheet()); if (!c) { const i = max(0, this.tonight.findIndex(t => t.kind === 'own')); c = this.tonight.splice(i, 1)[0].canvas; } return c; }
  /** in the same breath as the drawing: the finished picture onto paper */
  ink(from, meta) { const same = meta.kind !== 'own' ? this.tonight.find(t => t.kind === meta.kind) : null, c = same?.canvas ?? this.paper(), w = from.width, h = from.height, sw = min(w, h * WIDE), sh = sw / WIDE; c.ink.imageSmoothingQuality = 'high'; c.ink.drawImage(from, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, W, H); if (same) Object.assign(same, meta); else this.tonight.push({canvas: c, ...meta}); return c; }
  /** the player's own picture: seen for a moment, then into the pocket at (x, y) on the screen */
  copy(from, meta, x, y) {
    this.due = null; const c = this.ink(from, {kind: 'own', ...meta}), p = this.print, vw = innerWidth, vh = innerHeight, w = vw * .25, h = w * H / W + vw * .0212; this.click(); p.replaceChildren(c); const big = min(vh * .80 / h, 3.4), at = (cx, cy, s, r = 0) => `translate3d(${cx - w / 2}px, ${cy - h / 2}px, 0) scale(${s}) rotate(${r}deg)`;
    p.getAnimations().forEach(a => a.cancel()); this.flash.getAnimations().forEach(a => a.cancel()); if (!this.calm) this.flash.animate([{opacity: .92}, {opacity: .55, offset: .25}, {opacity: 0}], {duration: 330, easing: 'ease-out'});
    const s0 = this.calm ? 1 : big; p.animate([{transform: at(vw / 2, vh / 2, s0), opacity: 1}, {transform: at(vw / 2, vh / 2, s0 * .985), opacity: 1, offset: .20, easing: 'cubic-bezier(.5, .02, .35, 1)'}, {transform: at(x, y, .10, -7), opacity: 1, offset: .92}, {transform: at(x, y + 6, .05, -9), opacity: 0}], {duration: 1050, fill: 'forwards'});
  }
  /** one of the game's own: nobody notices */
  quiet(from, kind, meta) { this.ink(from, {kind, ...meta}); }
  /** the first time a moment is found: a small one for its light on the title's map. It is written down when nobody rides */
  find(from, id) { let c = this.small.find(q => !q.of); if (!c && LIGHT && this.small.length < 14) this.small.push(c = this.slip()); if (!c) return; const w = from.width, h = from.height, sw = min(w, h * WIDE), sh = sw / WIDE; c.ink.drawImage(from, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, 480, 320); c.of = id; }
  async keepFinds() { for (const c of this.small ?? []) if (c.of && !c.busy) { c.busy = true; try { await box.find(c.of, c); } catch (e) { console.warn('the small picture could not be kept:', e.message ?? e); } c.of = ''; c.busy = false; } }
  /* ---------- on the log ---------- */
  lay() { if (this.laid || !this.tonight.length) return false; this.laid = true; this.at = max(0, this.tonight.findLastIndex(t => t.kind === 'own')); if (!this.tonight.some(t => t.kind === 'own')) this.at = this.tonight.length - 1; this.prints.replaceChildren(...this.tonight.map(t => { const e = document.createElement('div'); e.className = 'card'; t.canvas.remove(); e.append(t.canvas); t.el = e; return e; })); this.prints.offsetWidth; this.show(); return true; }
  show() { this.tonight.forEach((t, i) => { const d = i - this.at, n = abs(d), s = Math.sign(d); t.el.style.transform = d ? `translate(${s * (11.5 + 8.6 * n)}vw, ${3.2 + 2.0 * n}vw) rotate(${s * (3.5 + 2.6 * n)}deg) scale(.74)` : 'translate(0, -1.2vw) rotate(-1.1deg) scale(1)'; t.el.style.opacity = n < 4 ? 1 : 0; t.el.style.zIndex = 20 - n; }); }
  turn(d) { if (this.laid) { this.at = clamp(this.at + d, 0, this.tonight.length - 1); this.show(); } }
  /** back into the pocket, nothing chosen */
  fold() { if (!this.laid) return; this.laid = false; for (const c of this.tonight) { c.el.style.opacity = 0; c.el.style.transform += ' translate(0, 5vw)'; } }
  /** the one in the middle goes along */
  take() { if (!this.laid) return null; const t = this.tonight[this.at]; this.laid = false; this.tonight.forEach((c, i) => { c.el.style.opacity = 0; c.el.style.transform = i === this.at ? 'translate(0, -9vw) rotate(2deg) scale(.82)' : c.el.style.transform + ' translate(0, 6vw)'; }); return t; }
  /** a new evening: all paper is blank again */
  clear() { this.laid = false; this.tonight.length = 0; this.best = 0; this.prints?.replaceChildren(); this.print?.replaceChildren(); }
}
/* ---------- the box of postcards: in this browser only, nothing leaves the Mac ---------- */
let base = null; const open = () => base ??= new Promise((yes, no) => { const r = indexedDB.open('sunset-ride', 2); r.onupgradeneeded = () => { const d = r.result, has = n => d.objectStoreNames.contains(n); if (!has('cards')) d.createObjectStore('cards', {keyPath: 'id', autoIncrement: true}); if (!has('finds')) d.createObjectStore('finds', {keyPath: 'id'}); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); base = null; }; yes(r.result); }; r.onerror = () => no(r.error); });
const ask = async (mode, f, store = 'cards') => { const db = await open(); return new Promise((yes, no) => { const t = db.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => yes(r?.result); t.onerror = () => no(t.error); }); };
export const box = {
  async put(card) { const blob = await new Promise(r => card.canvas.toBlob(r, 'image/jpeg', .88)), {name, day, fact, x, z, kind} = card; await ask('readwrite', s => s.add({jpg: blob, name, day, fact, x, z, kind})); const ids = await ask('readonly', s => s.getAllKeys()); for (const id of ids.slice(0, max(0, ids.length - 60))) await ask('readwrite', s => s.delete(id)); },
  all: () => ask('readonly', s => s.getAll()),
  /** the small pictures of the found moments: one for each */
  async find(id, canvas) { const jpg = await new Promise(r => canvas.toBlob(r, 'image/jpeg', .84)); await ask('readwrite', s => s.put({id, jpg}), 'finds'); },
  finds: () => ask('readonly', s => s.getAll(), 'finds'),
};
void hypot;
