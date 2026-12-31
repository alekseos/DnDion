export type Rect = { x: number; y: number; width: number; height: number };
export const directions = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;
export type Direction = (typeof directions)[number] | "";
export function adjust(
  r: Rect,
  d: Direction,
  dx: number,
  dy: number,
  minW: number,
  minH: number,
): Rect {
  let { x, y, width, height } = r;
  if (!d) return { ...r, x: x + dx, y: y + dy };
  if (d.includes("w")) {
    width = Math.max(minW, width - dx);
    x += r.width - width;
  }
  if (d.includes("e")) width = Math.max(minW, width + dx);
  if (d.includes("n")) {
    height = Math.max(minH, height - dy);
    y += r.height - height;
  }
  if (d.includes("s")) height = Math.max(minH, height + dy);
  return { x, y, width, height };
}
