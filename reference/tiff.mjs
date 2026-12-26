// Reads the ground files that fetch-map.mjs downloads: uncompressed 32-bit float TIFF, in tiles or strips. No packages.
//   const {width, height, data} = readTiff(await readFile('data/raw/ground-1m-544512_4179200.tif'))
//   data is a Float32Array of heights, row by row, first row = north edge, first column = west edge
export function readTiff(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), size = {1: 1, 2: 1, 3: 2, 4: 4, 11: 4, 12: 8, 16: 8}, tag = {};
  if (v.getUint32(0, true) !== 0x002a4949) throw new Error('not a little-endian TIFF');
  const dir = v.getUint32(4, true), count = v.getUint16(dir, true);
  for (let i = 0; i < count; i++) {
    const at = dir + 2 + i * 12, id = v.getUint16(at, true), type = v.getUint16(at + 2, true), n = v.getUint32(at + 4, true), bytes = (size[type] ?? 1) * n, from = bytes <= 4 ? at + 8 : v.getUint32(at + 8, true);
    if (type === 3 || type === 4) tag[id] = Array.from({length: n}, (_, k) => type === 3 ? v.getUint16(from + k * 2, true) : v.getUint32(from + k * 4, true));
  }
  const width = tag[256][0], height = tag[257][0], data = new Float32Array(width * height);
  if ((tag[259]?.[0] ?? 1) !== 1 || tag[258][0] !== 32) throw new Error('expected uncompressed 32-bit heights');
  const tw = tag[322]?.[0] ?? width, th = tag[323]?.[0] ?? tag[278]?.[0] ?? height, starts = tag[324] ?? tag[273];
  let k = 0;
  for (let y = 0; y < height; y += th) for (let x = 0; x < width; x += tw, k++)
    for (let r = 0; r < Math.min(th, height - y); r++) for (let c = 0; c < Math.min(tw, width - x); c++) data[(y + r) * width + x + c] = v.getFloat32(starts[k] + (r * tw + c) * 4, true);
  return {width, height, data};
}
