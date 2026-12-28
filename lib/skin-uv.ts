// Minecraft's unfolded cube layout: right, left, top, bottom, front, back.
export function skinFaces(x: number, y: number, w: number, h: number, d: number) {
  return [
    [x + d + w, y + d, d, h], // right
    [x, y + d, d, h], // left
    [x + d, y, w, d], // top
    [x + d + w, y, w, d], // bottom
    [x + d, y + d, w, h], // front
    [x + 2 * d + w, y + d, w, h], // back
  ];
}
