// One small file format for everything that is baked: a line of JSON, then typed arrays, all zipped.
//   unpack(bytes) gives back the object that tools/pack.mjs was given. load(url) fetches and unzips it in the browser.
const KIND = {i8: Int8Array, u8: Uint8Array, i16: Int16Array, u16: Uint16Array, i32: Int32Array, u32: Uint32Array, f32: Float32Array};
export function unpack(buffer) {
  const v = new DataView(buffer), n = v.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), out = head.json;
  for (const [name, kind, from, count, delta] of head.arrays) {
    const A = new KIND[kind](buffer, from, count); if (delta) for (let i = delta; i < count; i++) A[i] += A[i - delta];   // stored as differences, which zip far better
    out[name] = A;
  }
  return out;
}
export async function load(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('could not load ' + url);
  return unpack(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
