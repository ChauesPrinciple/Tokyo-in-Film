// Sketches are editable lines. Erasing cuts the vector path rather than
// painting opaque white onto a photograph, a caption or a direction arrow.
type Point = [number, number];

/** Return the last point inside the convex panel when the nib leaves it. */
export function atEdge(poly: Point[], from: Point, to: Point): Point {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  let end = 1;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0], ey = b[1] - a[1];
    const cross = dx * ey - dy * ex;
    if (cross <= 0) continue;
    end = Math.min(end, ((a[0] - from[0]) * ey - (a[1] - from[1]) * ex) / cross);
  }
  return [from[0] + dx * Math.max(0, end), from[1] + dy * Math.max(0, end)];
}

/** Remove a swept circular eraser in page coordinates. Null means untouched.
 * Split sparse input segments too, including a two-point pen line crossed
 * between two mouse events. The original points are never mutated. */
export function eraseStroke(pts: number[], from: Point, to: Point, radius: number): number[][] | null {
  const [x, y] = from, dx = to[0] - x, dy = to[1] - y;
  const length = Math.hypot(dx, dy), cos = length ? dx / length : 1, sin = length ? dy / length : 0;
  // Rotate the samples into the eraser's reference frame. The swept region
  // is a strip from 0 to length plus a circle at each end.
  let ax = (pts[0] - x) * cos + (pts[1] - y) * sin;
  let ay = (pts[1] - y) * cos - (pts[0] - x) * sin;
  if (pts.length === 2) return Math.hypot(ax - Math.max(0, Math.min(length, ax)), ay) < radius ? [] : null;
  const parts: number[][] = [];
  let start = 0, head: number[] = [];
  for (let i = 2; i < pts.length; i += 2) {
    const bx = (pts[i] - x) * cos + (pts[i + 1] - y) * sin;
    const by = (pts[i + 1] - y) * cos - (pts[i] - x) * sin;
    if (Math.max(ax, bx) > -radius && Math.min(ax, bx) < length + radius &&
        Math.max(ay, by) > -radius && Math.min(ay, by) < radius) {
      let enter = 1, leave = 0;
      const u = bx - ax, v = by - ay, norm = u * u + v * v;
      const disc = (cx: number): void => {
        const a = ax - cx;
        if (!norm) { if (a * a + ay * ay < radius * radius) { enter = 0; leave = 1; } return; }
        const t = -(a * u + ay * v) / norm;
        const half = (radius * radius - (a + t * u) ** 2 - (ay + t * v) ** 2) / norm;
        if (half > 0) { enter = Math.min(enter, t - Math.sqrt(half)); leave = Math.max(leave, t + Math.sqrt(half)); }
      };
      if (length) {
        const x0 = u ? -ax / u : -Infinity, x1 = u ? (length - ax) / u : Infinity;
        const y0 = v ? (-radius - ay) / v : -Infinity, y1 = v ? (radius - ay) / v : Infinity;
        const lo = Math.max(Math.min(x0, x1), Math.min(y0, y1));
        const hi = Math.min(Math.max(x0, x1), Math.max(y0, y1));
        if ((u || (ax >= 0 && ax <= length)) && lo < hi) { enter = lo; leave = hi; }
        disc(length);
      }
      disc(0);
      if (Math.max(0, enter) < Math.min(1, leave)) {
        const at = (t: number): number[] => [
          pts[i - 2] + (pts[i] - pts[i - 2]) * t, pts[i - 1] + (pts[i + 1] - pts[i - 1]) * t
        ];
        if (enter > 0) parts.push(head.concat(pts.slice(start, i), at(enter)));
        head = leave < 1 ? at(leave) : [];
        start = i;
      }
    }
    ax = bx; ay = by;
  }
  if (!start) return null;
  if (head.length || start < pts.length - 2) parts.push(head.concat(pts.slice(start)));
  return parts;
}
