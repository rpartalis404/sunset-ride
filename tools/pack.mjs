// Writes and reads the baked files (see src/shared/pack.js).  pack({json fields and typed arrays}, {name: stride to store differences})
import {gzipSync, gunzipSync} from 'node:zlib';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {unpack} from '../src/shared/pack.js';
export const BAKE = join(dirname(fileURLToPath(import.meta.url)), '../public/bake');
const NAME = new Map([[Int8Array, 'i8'], [Uint8Array, 'u8'], [Int16Array, 'i16'], [Uint16Array, 'u16'], [Int32Array, 'i32'], [Uint32Array, 'u32'], [Float32Array, 'f32']]);
export function writePack(file, data, delta = {}) {
  const json = {}, list = []; for (const [k, v] of Object.entries(data)) if (ArrayBuffer.isView(v)) list.push([k, v]); else json[k] = v;
  const layout = at => { const rows = []; for (const [k, v] of list) { at = Math.ceil(at / 4) * 4; rows.push([k, NAME.get(v.constructor), at, v.length, ...(delta[k] ? [delta[k]] : [])]); at += v.byteLength; } return [rows, at]; };
  let head, rows, end, n = 0; for (let i = 0; i < 4; i++) { [rows, end] = layout(4 + n); head = new TextEncoder().encode(JSON.stringify({json, arrays: rows})); if (head.length === n) break; n = head.length; }
  while (true) { [rows, end] = layout(4 + n); head = new TextEncoder().encode(JSON.stringify({json, arrays: rows})); if (head.length <= n) break; n = head.length; }
  const pad = new Uint8Array(n).fill(32); pad.set(head); const buf = new Uint8Array(end); new DataView(buf.buffer).setUint32(0, n, true); buf.set(pad, 4);
  rows.forEach(([k, , at, , d], i) => { let v = list[i][1]; if (d) { v = v.slice(); for (let j = v.length - 1; j >= d; j--) v[j] -= v[j - d]; } buf.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), at); });
  mkdirSync(BAKE, {recursive: true}); const z = gzipSync(buf, {level: 9}); writeFileSync(join(BAKE, file), z); console.log(file.padEnd(14), (buf.length / 1024).toFixed(0).padStart(6) + ' KB,', (z.length / 1024).toFixed(0) + ' KB zipped'); return z.length;
}
export const readPack = file => { const b = gunzipSync(readFileSync(join(BAKE, file))); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
