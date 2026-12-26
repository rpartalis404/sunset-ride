// THE HIDDEN SLIDERS: the key left of 1. No person had felt this ride when it was built, so the most important numbers of the feel can be moved while riding. They stay until "As built".
import {TUNING} from '../rules/feel.js';
import {SHOTS} from './camera.js';
const T = TUNING, copy = JSON.parse(JSON.stringify({skate: T.skate, bike: T.bike, air: T.air, shots: SHOTS, help: T.help}));
const scale = (o, from, k, keys) => { for (const q of keys) o[q] = Array.isArray(from[q]) ? from[q].map(v => v * k) : from[q] * k; };
// name, from, to, what it moves
const ALL = {
  jump: ['Higher jumps', .6, 1.8, k => { for (const n of ['skate', 'bike']) scale(T[n], copy[n], k, ['legs']); }],
  float: ['Longer in the air', .6, 1.8, k => { for (const n of ['street', 'trail']) scale(T.air[n], copy.air[n], 1 / k, ['up', 'down']); }],
  speed: ['Faster', .7, 1.4, k => { for (const n of ['skate', 'bike']) { scale(T[n], copy[n], k, ['cruise', 'down', 'floor', 'cap']); scale(T[n].more, copy[n].more, k, ['cruise', 'down']); } }],
  steer: ['Quicker turns', .6, 1.6, k => { for (const n of ['skate', 'bike']) { scale(T[n], copy[n], k, ['turn', 'grip']); T[n].turnIn = copy[n].turnIn / k; } }],
  help: ['Pulled back to the line', .3, 2, k => { T.help.sharp = copy.help.sharp * k; }],
  far: ['Camera further back', .7, 1.7, k => { for (const n in SHOTS) scale(SHOTS[n], copy.shots[n], k, ['back', 'rise']); }],
  wide: ['Wider lens', .85, 1.25, k => { for (const n in SHOTS) scale(SHOTS[n], copy.shots[n], k, ['fov']); }],
};
export class Tuning {
  constructor(memory, remember) {
    this.m = memory.tune ??= {}; this.save = remember; const e = this.el = document.createElement('div'); e.id = 'tuning'; e.className = 'glass'; e.innerHTML = '<h2>How it feels</h2>' + Object.entries(ALL).map(([k, [name, a, b]]) => `<label>${name}<output></output><input type="range" min="${a}" max="${b}" step=".05" data-k="${k}"></label>`).join('') + '<button>As built</button>'; document.body.append(e);
    e.addEventListener('input', ev => { const k = ev.target.dataset.k; this.m[k] = +ev.target.value; this.apply(); this.save(); }); e.querySelector('button').addEventListener('click', () => { for (const k in this.m) delete this.m[k]; this.apply(); this.save(); document.activeElement?.blur(); }); e.addEventListener('change', () => document.activeElement?.blur()); this.apply();
  }
  apply() { for (const k in ALL) { const v = this.m[k] ?? 1; ALL[k][3](v); const i = this.el.querySelector(`[data-k=${k}]`); i.value = v; i.style.setProperty('--at', (v - ALL[k][1]) / (ALL[k][2] - ALL[k][1])); i.previousElementSibling.textContent = Math.round(v * 100) + ' %'; } }
  toggle() { this.on = !this.on; this.el.classList.toggle('on', this.on); }
}
