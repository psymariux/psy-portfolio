export type V3 = [number, number, number];
/** Column by column, as the graphics card reads it. */
export type M4 = Float32Array;

export const TAU = Math.PI * 2;
export const clamp = (v: number, low = 0, high = 1) => v < low ? low : v > high ? high : v;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
export const span = (v: number, from: number, to: number) => clamp((v - from) / (to - from));
/** 0 before `from`, 1 after `to`, soft at both ends. */
export const glide = (v: number, from: number, to: number) => ease(span(v, from, to));
/** 0, up to 1 in the middle, 0 again. */
export const arch = (v: number, from: number, to: number) => Math.sin(Math.PI * span(v, from, to));
export const settle = (v: number) => { const t = clamp(v) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const hex = (value: string): V3 => [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16) / 255) as V3;

/** Reads a value from stops [place, value], soft between one stop and the next. */
export function keys(p: number, ...stops: [number, number][]) {
  if (p <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) if (p <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], ease((p - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])));
  return stops[stops.length - 1][1];
}

/** Small and repeatable: the same world on every visit. */
export function random(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function multiply(a: M4, b: M4, out: M4 = new Float32Array(16)): M4 {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return out;
}
export function transform(m: M4, p: V3): [number, number, number, number] {
  return [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]) as [number, number, number, number];
}
/** `shift` moves the middle of the picture, from -1 to 1, without turning the camera. */
export function perspective(fov: number, aspect: number, near: number, far: number, shift: [number, number] = [0, 0]): M4 {
  const f = 1 / Math.tan(fov / 2);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -shift[0], -shift[1], (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
}
export function orthographic(half: number, near: number, far: number, tall = half): M4 {
  return new Float32Array([1 / half, 0, 0, 0, 0, 1 / tall, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);
}
export function look(eye: V3, target: V3, up: V3 = [0, 1, 0]): M4 {
  const z = unit([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]), x = unit(cross(up, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
/** Moves, turns (yaw, then pitch, then roll) and scales. */
export function place(at: V3, [pitch, yaw, roll]: V3 = [0, 0, 0], s: number | V3 = 1): M4 {
  const [sx, sy, sz] = typeof s === "number" ? [s, s, s] : s;
  const cx = Math.cos(pitch), nx = Math.sin(pitch), cy = Math.cos(yaw), ny = Math.sin(yaw), cz = Math.cos(roll), nz = Math.sin(roll);
  return new Float32Array([
    (cy * cz + ny * nx * nz) * sx, cx * nz * sx, (-ny * cz + cy * nx * nz) * sx, 0,
    (-cy * nz + ny * nx * cz) * sy, cx * cz * sy, (ny * nz + cy * nx * cz) * sy, 0,
    ny * cx * sz, -nx * sz, cy * cx * sz, 0,
    at[0], at[1], at[2], 1,
  ]);
}

/**
 * A picture to take: a box of the world that has to fit into an area of the screen.
 * The area runs from 0 to 1, from the top left corner, so every shot works on a phone and on a wide screen.
 */
export type Shot = { target: V3; yaw: number; pitch: number; box: [number, number]; area?: [number, number, number, number]; fov?: number };
export type Lens = { target: V3; yaw: number; pitch: number; distance: number; shift: [number, number]; fov: number };
export type Camera = Lens & { eye: V3; matrix: M4; right: V3; up: V3; forward: V3; aspect: number };

export function frame({ target, yaw, pitch, box, area = [0, 0, 1, 1], fov = 0.5 }: Shot, aspect: number): Lens {
  const tan = Math.tan(fov / 2) * 2;
  return { target, yaw, pitch, fov, distance: Math.max(box[0] / (tan * aspect * (area[2] - area[0])), box[1] / (tan * (area[3] - area[1]))), shift: [area[0] + area[2] - 1, 1 - area[1] - area[3]] };
}
export function between(a: Lens, b: Lens, t: number): Lens {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return { target: mix3(a.target, b.target, t), yaw: mix(a.yaw, b.yaw, t), pitch: mix(a.pitch, b.pitch, t), fov: mix(a.fov, b.fov, t), distance: Math.exp(mix(Math.log(a.distance), Math.log(b.distance), t)), shift: [mix(a.shift[0], b.shift[0], t), mix(a.shift[1], b.shift[1], t)] };
}
export function camera(lens: Lens, aspect: number, near = 0.02, far = 12): Camera {
  const { target, yaw, pitch, distance, fov, shift } = lens;
  const back: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], eye = add(target, scale(back, distance));
  const forward = scale(back, -1), right = unit(cross(forward, [0, 1, 0])), up = cross(right, forward);
  return { ...lens, eye, right, up, forward, aspect, matrix: multiply(perspective(fov, aspect, distance * near, distance * far, shift), look(eye, target)) };
}
/** Where a point lands, in pixels of a screen of this size; the third number is the distance. */
export function project(cam: Camera, p: V3, width: number, height: number): V3 {
  const [x, y, , w] = transform(cam.matrix, p);
  return [(x / w * 0.5 + 0.5) * width, (0.5 - y / w * 0.5) * height, w];
}
/** The direction from the eye through a pixel. */
export function through(cam: Camera, x: number, y: number, width: number, height: number): V3 {
  const tan = Math.tan(cam.fov / 2), nx = (x / width * 2 - 1 - cam.shift[0]) * tan * cam.aspect, ny = (1 - y / height * 2 - cam.shift[1]) * tan;
  return unit(add(cam.forward, add(scale(cam.right, nx), scale(cam.up, ny))));
}
