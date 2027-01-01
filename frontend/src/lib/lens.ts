/**
 * The picture that tells an SVG displacement filter how a rounded pane of glass
 * bends light. Red says how far to look sideways and green how far up or down,
 * and the middle grey means "straight through". Only the outer `rim` pixels
 * bend, most of all at the lip, as a round edge does.
 */
export function lensPixels(w: number, h: number, rim: number, radius: number): Uint8ClampedArray<ArrayBuffer> {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - w / 2, dy = y + 0.5 - h / 2;
      const qx = Math.abs(dx) - (w / 2 - radius), qy = Math.abs(dy) - (h / 2 - radius);
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), corner = Math.hypot(ox, oy);
      const depth = radius - corner - Math.min(Math.max(qx, qy), 0);
      const near = Math.min(1, Math.max(0, 1 - depth / rim));
      const bend = 1 - Math.sqrt(1 - near * near);
      const nx = corner > 0 ? ox / corner : Number(qx > qy), ny = corner > 0 ? oy / corner : Number(qx <= qy);
      const i = (y * w + x) * 4;
      px[i] = 127.5 - Math.sign(dx) * nx * bend * 127;
      px[i + 1] = 127.5 - Math.sign(dy) * ny * bend * 127;
      px[i + 3] = 255;
    }
  }
  return px;
}
