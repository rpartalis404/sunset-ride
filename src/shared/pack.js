// One small file format for everything that is baked: a line of JSON, then typed arrays, all zipped.
//   unpack(bytes) gives back the object that tools/pack.mjs was given. load(url) fetches and unzips it in the browser. bring(url): any other file, as it is. Both ask until it is there (again.js)
import {again, tell, stop} from './again.js';
const KIND = {i8: Int8Array, u8: Uint8Array, i16: Int16Array, u16: Uint16Array, i32: Int32Array, u32: Uint32Array, f32: Float32Array};
export function unpack(buffer) {
  const v = new DataView(buffer), n = v.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), out = head.json;
  for (const [name, kind, from, count, delta] of head.arrays) {
    const A = new KIND[kind](buffer, from, count); if (delta) for (let i = delta; i < count; i++) A[i] += A[i - delta];   // stored as differences, which zip far better
    out[name] = A;
  }
  return out;
}
export async function bring(url, zipped = false) {
  tell(1); try { return await again(async (moved, signal) => {
    const r = await fetch(url, {signal}), no = new Error('could not load ' + url); if (r.status === 404 || r.status === 410) throw stop(Object.assign(no, {gone: true})); if (!r.ok) throw no;   // (gone: this page is older than the game that lies there now)
    const all = r.body.pipeThrough(new TransformStream({transform(piece, on) { moved(); on.enqueue(piece); }})); return new Response(zipped ? all.pipeThrough(new DecompressionStream('gzip')) : all).arrayBuffer(); }); } finally { tell(-1); }
}
export const load = async url => unpack(await bring(url, true));
