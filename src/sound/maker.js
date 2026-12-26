// The worker that makes all sounds (make.js) away from the picture, one after the other, and hands them over. It gets lists of names; the newest list goes first, because that is the place somebody rides now.
import {RECIPES, make, versions} from './make.js';
let list = [], busy = false, few = 99; const made = new Set();
onmessage = e => { if (e.data.few) { few = e.data.few; return; } list = [...e.data, ...list]; if (!busy) work(); };   // {few: 3}: no more than three versions of each sound (the light version)
async function work() {
  busy = true; while (list.length) { const name = list.shift(); if (made.has(name)) continue; made.add(name); const of = versions(name, few); for (let k = 0; k < of; k++) { const ch = make(name, k).map(c => c.byteLength === c.buffer.byteLength ? c : c.slice()); postMessage({name, k, of, rate: RECIPES[name].rate, ch}, ch.map(c => c.buffer)); } await new Promise(r => setTimeout(r)); }
  busy = false; postMessage({done: true});
}
