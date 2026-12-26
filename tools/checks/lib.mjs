// Every check is one line: a name, a number, the limits, and where the evidence is. Written to checks.json, one group at a time.
import {readFileSync, writeFileSync, existsSync, mkdirSync, rmdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
export const ROOT = fileURLToPath(new URL('../..', import.meta.url)).replace(/\/$/, ''), FILE = join(ROOT, 'checks.json');
const n3 = x => typeof x === 'number' ? +x.toFixed(3) : x;
export class Checks {
  constructor(group, how = '') { this.group = group; this.how = how; this.list = []; }
  ok(name, value, lo, hi, unit = '', evidence) { const pass = typeof value === 'number' && value >= lo && value <= hi; this.list.push({name, value: n3(value), from: n3(lo), to: n3(hi), unit, pass, ...(evidence && {evidence})}); console.log(`${pass ? 'pass' : 'FAIL'}  ${name}: ${n3(value)}${unit}  (${n3(lo)} to ${n3(hi)})`); return pass; }
  yes(name, pass, evidence = '') { this.list.push({name, pass: !!pass, evidence}); console.log(`${pass ? 'pass' : 'FAIL'}  ${name}${evidence ? ': ' + evidence : ''}`); return pass; }
  save() { const lock = join(ROOT, 'node_modules/.checks.lock'), t0 = Date.now(); for (;;) { try { mkdirSync(lock); break; } catch { if (Date.now() - t0 > 3000) break; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } }   // several checks run side by side and share one file
    const all = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}; all[this.group] = {checked: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC', how: this.how, passed: this.list.filter(c => c.pass).length, of: this.list.length, checks: this.list}; writeFileSync(FILE, JSON.stringify(all, null, 1) + '\n'); try { rmdirSync(lock); } catch {} const bad = this.list.filter(c => !c.pass).length; console.log(bad ? `${bad} of ${this.list.length} FAILED (${this.group})` : `all ${this.list.length} pass (${this.group})`); return bad; }
}
export const sum = A => A.reduce((a, b) => a + b, 0), mean = A => sum(A) / (A.length || 1), most = A => A.length ? Math.max(...A) : 0, least = A => A.length ? Math.min(...A) : 0, mid = A => [...A].sort((a, b) => a - b)[A.length >> 1];
