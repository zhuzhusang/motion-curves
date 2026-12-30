// Solve x(u) = elapsed time before reading y(u). Bezier parameter u is not time.
export function cubicBezier(time, points) {
  const [x1, y1, x2, y2] = points;
  if (points.length !== 4 || !points.every(Number.isFinite) || x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) throw new RangeError("Bezier requires four finite values and X in [0, 1]");
  if (time <= 0) return 0;
  if (time >= 1) return 1;
  const component = (u, a, b) => 3 * (1-u) * (1-u) * u * a + 3 * (1-u) * u * u * b + u * u * u;
  let low = 0, high = 1, u = time;
  for (let i = 0; i < 30; i++) {
    if (component(u, x1, x2) < time) low = u; else high = u;
    u = (low + high) / 2;
  }
  return component(u, y1, y2);
}
export function evaluate(preset, time) {
  const t = Math.max(0, Math.min(1, time));
  if (preset.kind === "hold") return t === 1 ? 1 : 0;
  if (preset.kind === "linear") return t;
  return cubicBezier(t, preset.points);
}
export function cssEasing(preset) {
  return preset.kind === "hold" ? "steps(1, end)" : preset.kind === "linear" ? "linear" : `cubic-bezier(${preset.points.join(", ")})`;
}
