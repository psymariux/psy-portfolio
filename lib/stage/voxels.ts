import { hex, random, type V3 } from "./math.ts";

/** The pixel patterns a block can carry; the shader draws them. */
export const TEXTURE = { plain: 0, grass: 1, planks: 2, log: 3, brick: 4, leaves: 5, roof: 6, window: 7, rock: 8, sand: 9, fall: 10, lamp: 11, concrete: 12, cloth: 13, belt: 14, grooves: 15 } as const;
export type Texture = (typeof TEXTURE)[keyof typeof TEXTURE];
export type Look = { paint: string; texture?: Texture; glow?: number; wave?: boolean };
type Cell = Look & { x: number; y: number; z: number };
type Part = Cell & { w: number; h: number; d: number };
export type Lamp = { at: V3; reach: number; size?: number };
/** Bytes per side: place 6, size 4, kind 4, paint 4, sky light 4, lamp light 4. */
export const STRIDE = 26;
export type Baked = { sides: Uint8Array; count: number; lamps: Lamp[] };

const HALF = 512, SPAN = 1024;
const key = (x: number, y: number, z: number) => ((x + HALF) * SPAN + (y + HALF)) * SPAN + (z + HALF);

/** A model under construction: whole blocks on a grid, and loose parts of any size. */
export class Build {
  cells = new Map<number, Cell>();
  parts: Part[] = [];
  lamps: Lamp[] = [];
  put(x: number, y: number, z: number, look: Look) { this.cells.set(key(x, y, z), { ...look, x, y, z }); }
  has(x: number, y: number, z: number) { return this.cells.has(key(x, y, z)); }
  get(x: number, y: number, z: number) { return this.cells.get(key(x, y, z)); }
  clear(x: number, y: number, z: number) { this.cells.delete(key(x, y, z)); }
  part(x: number, y: number, z: number, w: number, h: number, d: number, look: Look) { this.parts.push({ ...look, x, y, z, w, h, d }); }
  lamp(at: V3, reach: number, size = 0) { this.lamps.push({ at, reach, size }); }
  /** Both ends included. A look can depend on the place; undefined leaves the block out. */
  fill([x0, y0, z0]: V3, [x1, y1, z1]: V3, look: Look | ((x: number, y: number, z: number) => Look | undefined)) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const l = typeof look === "function" ? look(x, y, z) : look; if (l) this.put(x, y, z, l); }
  }
}

type Side = { n: V3; u: 0 | 2; v: 1 | 2; axis: 0 | 1 | 2; up: 0 | 1 };
export const sides: Side[] = [
  { n: [0, 1, 0], u: 0, v: 2, axis: 1, up: 1 }, { n: [0, -1, 0], u: 0, v: 2, axis: 1, up: 0 },
  { n: [1, 0, 0], u: 2, v: 1, axis: 0, up: 1 }, { n: [-1, 0, 0], u: 2, v: 1, axis: 0, up: 0 },
  { n: [0, 0, 1], u: 0, v: 1, axis: 2, up: 1 }, { n: [0, 0, -1], u: 0, v: 1, axis: 2, up: 0 },
];

/** Directions over the open half of the sky, denser around the normal. */
function rays(n: V3, count: number): V3[] {
  const list: V3[] = [], a: V3 = Math.abs(n[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0];
  const t: V3 = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]], b: V3 = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt((i + 0.5) / count), turn = i * 2.39996 + 0.4, x = r * Math.cos(turn), y = r * Math.sin(turn), z = Math.sqrt(Math.max(0, 1 - r * r));
    list.push([t[0] * x + b[0] * y + n[0] * z, t[1] * x + b[1] * y + n[1] * z, t[2] * x + b[2] * y + n[2] * z]);
  }
  return list;
}

export type BakeOptions = { quality?: number; reach?: number; /** The ground takes light away below this height. */ ground?: number; /** Sides under this height are never seen. */ from?: number; order?: (x: number, y: number, z: number) => number };
/** Works out which sides can be seen, how much sky each corner sees and how much lamp light reaches it. */
export function bake(build: Build, { quality = 20, reach = 12, ground = -Infinity, from = -Infinity, order = () => 0 }: BakeOptions = {}): Baked {
  if (!build.cells.size && !build.parts.length) return { sides: new Uint8Array(), count: 0, lamps: [] };
  let low: V3 = [1e9, 1e9, 1e9], high: V3 = [-1e9, -1e9, -1e9];
  const grow = (a: V3, b: V3) => { low = low.map((v, i) => Math.min(v, a[i])) as V3; high = high.map((v, i) => Math.max(v, b[i])) as V3; };
  for (const c of build.cells.values()) grow([c.x, c.y, c.z], [c.x + 1, c.y + 1, c.z + 1]);
  for (const p of build.parts) grow([p.x, p.y, p.z], [p.x + p.w, p.y + p.h, p.z + p.d]);
  const o = low.map(v => Math.floor(v) - 1) as V3, w = high.map((v, i) => Math.ceil(v) + 1 - o[i]) as V3, thick = new Float32Array(w[0] * w[1] * w[2]);
  const at = (x: number, y: number, z: number) => (x - o[0]) + w[0] * ((y - o[1]) + w[1] * (z - o[2]));
  for (const c of build.cells.values()) thick[at(c.x, c.y, c.z)] = c.texture === TEXTURE.leaves ? 0.72 : 1;
  for (const p of build.parts) for (let x = Math.floor(p.x); x < p.x + p.w; x++) for (let y = Math.floor(p.y); y < p.y + p.h; y++) for (let z = Math.floor(p.z); z < p.z + p.d; z++) {
    const part = (a: number, from: number, size: number) => Math.max(0, Math.min(a + 1, from + size) - Math.max(a, from)), i = at(x, y, z);
    thick[i] = Math.min(1, thick[i] + part(x, p.x, p.w) * part(y, p.y, p.h) * part(z, p.z, p.d));
  }
  const inX = o[0] + w[0], inY = o[1] + w[1], inZ = o[2] + w[2];
  /** How much light passes from a point along a direction. `own`: the block the point belongs to does not count. */
  const pass = (x: number, y: number, z: number, d: V3, length: number, own: number) => {
    let clear = 1;
    for (let s = 0.32; s < length; s += s < 4 ? 0.5 : 1) {
      const px = x + d[0] * s, py = y + d[1] * s, pz = z + d[2] * s;
      if (py < ground) return 0;
      if (px < o[0] || py < o[1] || pz < o[2] || px >= inX || py >= inY || pz >= inZ) { if (d[1] >= 0 || ground === -Infinity) break; continue; }
      const i = at(Math.floor(px), Math.floor(py), Math.floor(pz)); if (i === own) continue;
      clear *= 1 - thick[i]; if (clear < 0.03) return 0;
    }
    return clear;
  };
  const fans = sides.map(s => rays(s.n, quality)), seen = new Map<number, [number, number]>();
  const corner = (p: V3, side: number, own: number): [number, number] => {
    const id = own < 0 ? (((p[0] * 16 + 8192) * 16384 + (p[1] * 16 + 8192)) * 16384 + (p[2] * 16 + 8192)) * 6 + side : -1, known = own < 0 ? seen.get(id) : undefined; if (known) return known;
    const n = sides[side].n, x = p[0] + n[0] * 0.02, y = p[1] + n[1] * 0.02, z = p[2] + n[2] * 0.02; let sky = 0, warm = 0;
    for (const d of fans[side]) sky += pass(x, y, z, d, reach, own);
    for (const l of build.lamps) {
      const d: V3 = [l.at[0] - x, l.at[1] - y, l.at[2] - z], far = Math.hypot(d[0], d[1], d[2]); if (far >= l.reach) continue;
      const to: V3 = far > 0.001 ? [d[0] / far, d[1] / far, d[2] / far] : n, facing = to[0] * n[0] + to[1] * n[1] + to[2] * n[2]; if (facing <= -0.15) continue;
      warm += (1 - far / l.reach) ** 2 * (0.3 + 0.7 * Math.max(0, facing)) * pass(x, y, z, to, far - 0.6, own);
    }
    const result: [number, number] = [sky / quality, Math.min(1, warm)]; if (own < 0) seen.set(id, result); return result;
  };

  let data = new DataView(new ArrayBuffer(1 << 20)), count = 0;
  const add = (from: V3, size: V3, side: number, look: Look, own: number, when: number) => {
    const s = sides[side], p: V3 = [...from]; if (s.up) p[s.axis] += size[s.axis];
    const light = [0, 1, 2, 3].map(i => { const q: V3 = [...p]; if (i & 1) q[s.u] += size[s.u]; if (i & 2) q[s.v] += size[s.v]; return corner(q, side, own); });
    if (light.every(l => l[0] < 0.012 && l[1] < 0.02)) return;
    if ((count + 1) * STRIDE > data.byteLength) { const more = new Uint8Array(data.byteLength * 2); more.set(new Uint8Array(data.buffer)); data = new DataView(more.buffer); }
    const b = count++ * STRIDE, rgb = hex(look.paint);
    p.forEach((v, i) => data.setInt16(b + i * 2, Math.round(v * 16), true)); data.setUint16(b + 6, Math.round(size[s.u] * 16), true); data.setUint16(b + 8, Math.round(size[s.v] * 16), true);
    data.setUint8(b + 10, side); data.setUint8(b + 11, look.texture ?? 0); data.setUint8(b + 12, Math.round(Math.min(1, Math.max(0, when)) * 255)); data.setUint8(b + 13, look.wave ? 1 : 0);
    rgb.forEach((v, i) => data.setUint8(b + 14 + i, Math.round(v * 255))); data.setUint8(b + 17, Math.round(Math.min(1, look.glow ?? 0) * 255));
    light.forEach((l, i) => { data.setUint8(b + 18 + i, Math.round(l[0] * 255)); data.setUint8(b + 22 + i, Math.round(l[1] * 255)); });
  };
  for (const c of build.cells.values()) sides.forEach((s, side) => {
    if (c.y + s.up * (s.axis === 1 ? 1 : 0) < from || (s.axis === 1 && c.y + s.up <= from) || build.has(c.x + s.n[0], c.y + s.n[1], c.z + s.n[2])) return;
    add([c.x, c.y, c.z], [1, 1, 1], side, c, -1, order(c.x, c.y, c.z));
  });
  for (const p of build.parts) sides.forEach((s, side) => {
    const edge = [p.x, p.y, p.z][s.axis] + (s.up ? [p.w, p.h, p.d][s.axis] : 0), middle: V3 = [p.x + p.w / 2, p.y + p.h / 2, p.z + p.d / 2];
    if (Number.isInteger(edge)) { const beside: V3 = [...middle]; beside[s.axis] = edge + s.n[s.axis] * 0.5; if (Math.max(p.w, p.h, p.d) <= 1 && build.has(Math.floor(beside[0]), Math.floor(beside[1]), Math.floor(beside[2]))) return; }
    const m = middle.map(Math.floor) as V3;
    add([p.x, p.y, p.z], [p.w, p.h, p.d], side, p, at(m[0], m[1], m[2]), order(m[0], m[1], m[2]));
  });
  return { sides: new Uint8Array(data.buffer, 0, count * STRIDE), count, lamps: build.lamps };
}

/** Mixes two paints; used for walls that change slowly with height. */
export function blend(a: string, b: string, t: number) { const x = hex(a), y = hex(b); return `#${x.map((v, i) => Math.round(255 * Math.min(1, Math.max(0, v + (y[i] - v) * t))).toString(16).padStart(2, "0")).join("")}`; }
export const dice = random;
