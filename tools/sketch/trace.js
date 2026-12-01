// CS1c: click-to-trace ("magic wand", no AI). Pure maths on a pixel array, no DOM, tested in tests/sketch-trace.test.js.
//   img = { data: Uint8ClampedArray (RGBA, as canvas getImageData gives it), w, h }
// flood fill by colour -> fill holes, smooth specks away -> outer edge (Moore tracing) -> Douglas-Peucker down to ~10-20 points.
export const TRACE_MAX_SIDE = 640; // px: the picture is traced at this size at most (speed)
export const TRACE_MAX_POINTS = 20;
export const TRACE_MIN_PIXELS = 24; // a region smaller than this is a speck
export const TRACE_SMOOTH_R = 2; // px: specks and hairs thinner than this go

// The colour under the click: the average of the opaque pixels in its 3 x 3 neighbourhood (one noisy pixel does not decide)
export function seedColour(img, sx, sy) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = sy - 1; y <= sy + 1; y++) for (let x = sx - 1; x <= sx + 1; x++) {
    if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue;
    const i = y * img.w + x;
    if (img.data[i * 4 + 3] < 128) continue;
    r += img.data[i * 4]; g += img.data[i * 4 + 1]; b += img.data[i * 4 + 2]; n++;
  }
  return n ? [r / n, g / n, b / n] : null;
}
// 4-connected flood fill from (sx, sy): every pixel within `tol` (RGB distance, 0..441) of the seed colour. Returns a mask (1 = in).
export function floodFill(img, sx, sy, tol) {
  const { data, w, h } = img, mask = new Uint8Array(w * h);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return mask;
  const c = seedColour(img, sx, sy);
  if (!c) return mask;
  const t2 = tol * tol, stack = [sy * w + sx];
  const ok = i => {
    if (data[i * 4 + 3] < 128) return false;
    const dr = data[i * 4] - c[0], dg = data[i * 4 + 1] - c[1], db = data[i * 4 + 2] - c[2];
    return dr * dr + dg * dg + db * db <= t2;
  };
  mask[stack[0]] = 1; // the click itself always counts
  while (stack.length) {
    const i = stack.pop(), x = i % w, y = (i / w) | 0;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (!mask[j] && ok(j)) { mask[j] = 1; stack.push(j); }
    }
  }
  return mask;
}
// Fill the holes: whatever the outside cannot reach is inside (a pond in a fairway is traced on its own)
export function fillHoles(mask, w, h) {
  const out = Uint8Array.from(mask), outside = new Uint8Array(w * h), stack = [];
  const push = i => { if (!out[i] && !outside[i]) { outside[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const i = stack.pop(), x = i % w, y = (i / w) | 0;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (y > 0) push(i - w);
    if (y < h - 1) push(i + w);
  }
  for (let i = 0; i < out.length; i++) if (!outside[i]) out[i] = 1;
  return out;
}
// Smooth: a pixel stays when at least half of its (2r+1)² window is in (a box filter through a summed-area table).
// Specks and hairs thinner than about r go; corners round off by about r pixels.
export function smoothMask(mask, w, h, r = TRACE_SMOOTH_R) {
  if (r <= 0) return Uint8Array.from(mask);
  const W = w + 1, S = new Int32Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) { row += mask[y * w + x]; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + row; }
  }
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    const n = S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0];
    out[y * w + x] = n * 2 >= (x1 - x0) * (y1 - y0) ? 1 : 0;
  }
  return out;
}
// Keep one connected piece: the one that holds the click, else the biggest
export function keepComponent(mask, w, h, sx, sy) {
  const label = new Int32Array(w * h), sizes = [0];
  let id = 0;
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || label[s]) continue;
    id++; sizes[id] = 0; label[s] = id;
    const stack = [s];
    while (stack.length) {
      const i = stack.pop(), x = i % w, y = (i / w) | 0;
      sizes[id]++;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (mask[j] && !label[j]) { label[j] = id; stack.push(j); }
      }
    }
  }
  let pick = sx >= 0 && sy >= 0 && sx < w && sy < h ? label[sy * w + sx] : 0;
  if (!pick) for (let k = 1; k <= id; k++) if (sizes[k] > (sizes[pick] ?? 0)) pick = k;
  const out = new Uint8Array(w * h);
  if (pick) for (let i = 0; i < out.length; i++) if (label[i] === pick) out[i] = 1;
  return out;
}
const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; // clockwise on screen (y down), east first
// The outer edge of a one-piece mask as pixel centres (+0.5), Moore-neighbour tracing from the first pixel in reading order
export function traceContour(mask, w, h) {
  const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] ? 1 : 0);
  const start = mask.indexOf(1);
  if (start < 0) return [];
  const sx = start % w, sy = (start / w) | 0, out = [[sx + 0.5, sy + 0.5]];
  let x = sx, y = sy, back = 4; // the pixel to the west of the first one is outside
  for (let guard = 0; guard < 4 * w * h + 8; guard++) {
    let moved = false;
    for (let k = 1; k <= 8; k++) {
      const d = (back + k) % 8, nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      if (!at(nx, ny)) continue;
      const pd = (d + 7) % 8, px = x + DIRS[pd][0], py = y + DIRS[pd][1]; // the empty pixel looked at just before
      back = DIRS.findIndex(([ax, ay]) => ax === px - nx && ay === py - ny);
      x = nx; y = ny; moved = true;
      break;
    }
    if (!moved || (x === sx && y === sy)) break;
    out.push([x + 0.5, y + 0.5]);
  }
  return out;
}
const segDist = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const u = L ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy);
};
function dp(pts, eps) { // Douglas-Peucker on an open run; keeps both ends
  if (pts.length < 3) return pts.slice();
  let worst = 0, at = -1;
  for (let i = 1; i < pts.length - 1; i++) { const d = segDist(pts[i], pts[0], pts[pts.length - 1]); if (d > worst) { worst = d; at = i; } }
  if (worst <= eps) return [pts[0], pts[pts.length - 1]];
  return [...dp(pts.slice(0, at + 1), eps).slice(0, -1), ...dp(pts.slice(at), eps)];
}
// Douglas-Peucker for a closed outline: split at the point farthest from the first, simplify both halves
export function simplifyClosed(pts, eps) {
  if (pts.length <= 3) return pts.slice();
  let far = 1, fd = -1;
  pts.forEach((p, i) => { const d = Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]); if (d > fd) { fd = d; far = i; } });
  const a = dp(pts.slice(0, far + 1), eps), b = dp([...pts.slice(far), pts[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}
// Raise the tolerance until the outline has at most maxPts points
export function simplifyTo(pts, maxPts = TRACE_MAX_POINTS) {
  let eps = 0.5, out = simplifyClosed(pts, eps);
  while (out.length > maxPts && eps < 1e6) { eps *= 1.2; out = simplifyClosed(pts, eps); }
  return out;
}
// The whole thing: a click at (sx, sy) in image pixels. Returns { pts (pixel coordinates, a closed outline), pixels } or null.
export function traceRegion(img, sx, sy, tol, { maxPts = TRACE_MAX_POINTS, minPixels = TRACE_MIN_PIXELS, smooth = TRACE_SMOOTH_R } = {}) {
  const { w, h } = img, x = Math.floor(sx), y = Math.floor(sy);
  let m = floodFill(img, x, y, tol);
  m = fillHoles(m, w, h);
  m = keepComponent(smoothMask(m, w, h, smooth), w, h, x, y);
  let pixels = 0;
  for (let i = 0; i < m.length; i++) pixels += m[i];
  if (pixels < minPixels) return null;
  const pts = simplifyTo(traceContour(m, w, h), maxPts);
  return pts.length >= 3 ? { pts, pixels } : null;
}
// A traced outline from the working size back to the picture's full pixel size
export const scaleUp = (pts, kx, ky) => pts.map(([x, y]) => [x / kx, y / ky]);
