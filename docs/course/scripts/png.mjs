// CS4: a small PNG reader (node:zlib only, no dependency) for the course designer's helpers. Not part of the game.
// Reads 8-bit greyscale / grey+alpha / RGB / RGBA / palette PNGs, not interlaced (what screenshots are).
// Returns { data: Uint8ClampedArray RGBA, w, h }: the same shape as a canvas getImageData, which tools/sketch/trace.js reads.
import { inflateSync } from 'node:zlib';

const SIG = [137, 80, 78, 71, 13, 10, 26, 10];
const CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

export function decodePng(buf) {
  if (!SIG.every((b, i) => buf[i] === b)) throw new Error('Not a PNG file.');
  let pos = 8, w = 0, h = 0, depth = 0, type = 0, interlace = 0, palette = null, trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), kind = buf.toString('latin1', pos + 4, pos + 8), body = buf.subarray(pos + 8, pos + 8 + len);
    if (kind === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); depth = body[8]; type = body[9]; interlace = body[12]; }
    else if (kind === 'PLTE') palette = body;
    else if (kind === 'tRNS') trns = body;
    else if (kind === 'IDAT') idat.push(body);
    else if (kind === 'IEND') break;
    pos += 12 + len;
  }
  if (depth !== 8 || interlace || !(type in CHANNELS)) throw new Error(`PNG kind not supported (bit depth ${depth}, colour type ${type}, interlace ${interlace}): save it as an 8-bit PNG.`);
  const ch = CHANNELS[type], stride = w * ch, raw = inflateSync(Buffer.concat(idat)), px = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) { // undo the per-row filters
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, o = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? px[o + i - ch] : 0, b = y ? px[o - stride + i] : 0, c = i >= ch && y ? px[o - stride + i - ch] : 0;
      let v = raw[src + i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[o + i] = v & 255;
    }
  }
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const s = i * ch;
    let r, g, b, a = 255;
    if (type === 0 || type === 4) { r = g = b = px[s]; if (type === 4) a = px[s + 1]; }
    else if (type === 3) { const k = px[s]; r = palette[k * 3]; g = palette[k * 3 + 1]; b = palette[k * 3 + 2]; if (trns && k < trns.length) a = trns[k]; }
    else { r = px[s]; g = px[s + 1]; b = px[s + 2]; if (type === 6) a = px[s + 3]; }
    data.set([r, g, b, a], i * 4);
  }
  return { data, w, h };
}
