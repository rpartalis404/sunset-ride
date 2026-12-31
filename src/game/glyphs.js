// KEY CAPS AND SMALL PICTURES of the menus and tips: drawn here, one line width, nothing is loaded.
//   cap('sink') -> the key for it, on the keys this visitor really uses     caps('left right')     spell('{sink} Hold to crouch')     icon('skate')     hand.now: 'arrows' | 'letters' | 'pad' | 'touch'
//   seg(id, label, [[value, words, icon]]) -> one choice out of a few     choose(element, value) moves its plate
// On a phone nobody has keys: hand.now is 'touch', and the same words in braces become small drawings of what the finger does. finger('slide')
// Whoever steers with the arrows has the left hand free for Z X C V; whoever steers with A and D has the right hand on J K L I. The tips always speak of the keys under the fingers.
const MAC = typeof navigator === 'undefined' || /Mac/.test(navigator.platform ?? '');
const SAME = {less: 'S', sink: 'space', picture: MAC ? 'return' : 'Enter', fog: 'F', music: 'M', tricks: 'T', pause: 'esc', look: 'drag', click: 'click'};
export const SETS = {
  arrows: {left: '←', right: '→', more: '↑', trick0: 'Z', trick1: 'X', trick2: 'C', trick3: 'V', ...SAME},
  letters: {left: 'A', right: 'D', more: 'W', trick0: 'J', trick1: 'K', trick2: 'L', trick3: 'I', ...SAME},
  pad: {left: '←', right: '→', more: 'RT', less: 'LT', sink: 'A', trick0: 'X', trick1: 'B', trick2: 'Y', trick3: 'RB', picture: 'LB', fog: '↑', music: 'view', tricks: '↓', pause: 'menu', look: 'right stick'}};
/** a phone or a tablet without mouse and keys; whoever connects some is believed as soon as a key goes down */
const asks = q => typeof matchMedia !== 'undefined' && matchMedia(q).matches;
export const TOUCH = asks('(pointer: coarse)') || /iPhone|iPad|iPod|Android/.test(globalThis.navigator?.userAgent ?? '') || /[?&]touch\b/.test(globalThis.location?.search ?? '');   // only the first pointer counts: a phone with a pen, or a simulated one, also speaks of a mouse
/** which hand steers. <html class="touch"> follows it, so the styles know too (pages.css) */
export const hand = {is: 'arrows', get now() { return this.is; }, set now(v) { if (this.is === v) return; this.is = v; if (typeof document !== 'undefined') document.documentElement.classList.toggle('touch', v === 'touch'); }};
if (TOUCH) hand.now = 'touch';
const FAMILY = {ArrowLeft: 'arrows', ArrowRight: 'arrows', ArrowUp: 'arrows', KeyA: 'letters', KeyD: 'letters', KeyW: 'letters'};
/** keys.js tells every key that is pressed */
export const seen = code => { const f = code.startsWith('Pad') ? 'pad' : code === 'Touch' ? 'touch' : FAMILY[code] ?? (hand.is === 'touch' && /^(Space|Enter|Escape|Key.)$/.test(code) ? 'arrows' : ''); if (f) hand.now = f; };
export const cap = (what, set = hand.now) => { if (set === 'touch') return finger(DOES[what] ?? what); const t = SETS[set][what] ?? what; return `<kbd${t.length > 2 ? ' class="wide"' : ''} data-key="${what}">${t}</kbd>`; };
export const caps = (list, set = hand.now) => set === 'touch' && BOTH[list] ? finger(BOTH[list]) : list.split(' ').filter(Boolean).map(k => cap(k, set)).join('');
/* what a finger does, drawn: a round fingertip and where it goes. A slide has the fingertip in the middle, a swipe leaves it behind */
const DOES = {left: 'left', right: 'right', more: 'up', less: 'down', sink: 'press', trick0: 'swipe0', trick1: 'swipe1', trick2: 'swipe2', trick3: 'swipe3', look: 'drag'}, BOTH = {'left right': 'slide', 'trick0 trick1 trick2 trick3': 'swipe', 'trick0 trick1 trick2': 'swipe'};
const TURN = a => `transform="rotate(${a} 12 12)"`, LEAN = a => `<g ${TURN(a)}><circle class="tip" cx="14.600" cy="12" r="3.700"/><path d="M8.300 12H3.200M6.200 8.900 3.100 12l3.100 3.100"/></g>`, SWIPE = a => `<g ${TURN(a)}><circle class="tip" cx="5.700" cy="12" r="3.100"/><path d="M11 12h9.500M16.700 8.200 20.500 12l-3.800 3.800"/></g>`;
const F = {
  slide: '<circle class="tip" cx="12" cy="12" r="3.700"/><path d="M5.200 8.900 2.100 12l3.100 3.100M18.800 8.900l3.100 3.100-3.100 3.100"/>', left: LEAN(0), right: LEAN(180), up: LEAN(90), down: LEAN(-90),
  press: '<circle class="tip" cx="12" cy="12" r="3.700"/><circle cx="12" cy="12" r="8.200"/>', drag: '<circle class="tip" cx="12" cy="12" r="3.300"/><path d="M4.900 9.600 2.500 12l2.400 2.400M19.100 9.600l2.400 2.400-2.400 2.400M9.600 4.900 12 2.500l2.400 2.400M9.600 19.100l2.400 2.400 2.400-2.400"/>',
  swipe0: SWIPE(-90), swipe1: SWIPE(0), swipe2: SWIPE(90), swipe3: SWIPE(180), swipe: '<path d="M12 9V2.800M9.300 5.300 12 2.600l2.700 2.700M12 15v6.200M9.300 18.700l2.700 2.700 2.700-2.700M9 12H2.800M5.300 9.300 2.600 12l2.700 2.700M15 12h6.200M18.700 9.300l2.700 2.700-2.700 2.700"/>',
  picture: '<rect x="2.800" y="6.900" width="18.400" height="12.700" rx="3.200"/><circle cx="12" cy="13.200" r="3.700"/><path d="M8.300 6.900l1.500-2.500h4.400l1.500 2.500"/>', pause: '<path d="M8.600 5.500v13M15.400 5.500v13"/>', cross: '<path d="M6.800 6.800l10.400 10.400M17.200 6.800 6.800 17.200"/>'};
export const finger = name => `<svg class="finger ${name}" viewBox="0 0 24 24" aria-hidden="true">${F[name] ?? ''}</svg>`;
const P = {
  skate: '<path d="M2.6 8.6c1.5 0 1.9 2.7 3.9 2.7h11c2 0 2.4-2.7 3.9-2.7"/><path d="M7.6 11.3v2M16.4 11.3v2"/><circle cx="7.6" cy="15.3" r="1.9"/><circle cx="16.4" cy="15.3" r="1.9"/>',
  surf: '<g transform="rotate(40 12 12)"><path d="M12 1.6c2.9 3 4 6.4 4 10 0 4-1.2 7.6-2.4 10.4h-3.2C9.200 19.200 8 15.600 8 11.600c0-3.600 1.100-7 4-10z"/><path d="M12 5.400V19"/></g>',
  bike: '<circle cx="5.700" cy="15.600" r="3.900"/><circle cx="18.300" cy="15.600" r="3.900"/><path d="M5.700 15.600 9 9.200h6.300l-3.700 6.400H5.700M9 9.200l2.600 6.400M18.300 15.600 14.900 6.800h2.600M7.400 7h3.200M8.500 7 9 9.200"/>',
  sunset: '<path d="M2.800 16.600h18.400M6.900 16.600a5.100 5.100 0 0 1 10.200 0M12 5.600v2.500M4.700 8.900l1.700 1.700M19.300 8.900l-1.700 1.700M7.200 20h9.600"/>',
  music: '<path d="M9.200 17.600V5.900l9.600-2v11.600M9.200 17.600a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM18.800 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z"/>',
  fog: '<path d="M7.200 12.800a3.700 3.700 0 0 1 .3-7.300 5.100 5.100 0 0 1 9.700 1.500 2.950 2.950 0 0 1 .3 5.800M4.200 16.300h12.200M8.200 19.700h11.600"/>',
  loud: '<path d="M3.900 9.500v5h3.300l4.700 3.900V5.600L7.200 9.500z"/><path d="M15.200 9.300a3.900 3.900 0 0 1 0 5.400M17.900 6.700a7.600 7.600 0 0 1 0 10.600"/>', silent: '<path d="M3.900 9.500v5h3.300l4.700 3.900V5.600L7.200 9.500z"/><path d="m15.700 9.700 4.700 4.700M20.400 9.700l-4.700 4.700"/>',
  tick: '<path d="M5 12.700 10 17.500 19.200 7"/>', chevron: '<path d="M9.500 5.500 16 12l-6.500 6.500"/>', updown: '<path d="M8 9.500 12 5.500l4 4M8 14.500l4 4 4-4"/>'};
export const icon = (name, extra = '') => `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${P[name]}</svg>`;
/** key caps that are already on a page: the names of the keys (or buttons) this visitor uses now. menu: here the cross of a controller moves through the page, so what it does on a ride is not shown */
export const recap = (root, menu = false) => { for (const k of root.querySelectorAll('kbd[data-key]')) { if (menu) k.classList.toggle('none', hand.now === 'pad' && /^(tricks|fog)$/.test(k.dataset.key)); const t = SETS[hand.now]?.[k.dataset.key]; if (t && k.textContent !== t) { k.textContent = t; k.classList.toggle('wide', t.length > 2); } } };
/** one choice out of a few, side by side, with a light plate under the chosen one that glides over. items: [value, words, icon?] */
export const seg = (id, label, items, extra = '') => `<div class="seg ${extra}" data-row="${id}" role="radiogroup" aria-label="${label}" style="--n:${items.length};--k:0"><i></i>${items.map(([v, words, pic]) => `<button type="button" role="radio" tabindex="-1" data-v="${v}">${pic ? icon(pic) : ''}<span>${words}</span></button>`).join('')}</div>`;
export const choose = (el, v) => { const b = [...el.querySelectorAll('button')]; b.forEach((q, k) => { const on = q.dataset.v === String(v); q.setAttribute('aria-checked', on); if (on) el.style.setProperty('--k', k); }); };
/** words with keys in them: 'Hold {sink} to crouch' */
export const spell = words => words.replace(/\{([^}]+)\}/g, (_, list) => caps(list));
