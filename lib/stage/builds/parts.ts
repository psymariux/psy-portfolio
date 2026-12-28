import { Build, TEXTURE, type Look } from "../voxels.ts";

export const T = TEXTURE;
export const look = (paint: string, texture: Look["texture"] = T.plain, more: Partial<Look> = {}): Look => ({ paint, texture, ...more });
export const LAMP = look("#ffd98a", T.lamp, { glow: 1 }), WINDOW = look("#ffd27a", T.window), GOLD = look("#f7c532", T.plain, { glow: 0.12 });
export const WOOD = look("#7a5a3c", T.planks), DARK = look("#4b3828", T.log), IRON = look("#3a4250");

/** Every cell of a disc; the radius may be a fraction. */
export function disc(cx: number, cz: number, r: number, each: (x: number, z: number, away: number) => void) {
  const n = Math.ceil(r); for (let x = -n; x <= n; x++) for (let z = -n; z <= n; z++) { const away = Math.hypot(x, z); if (away <= r) each(cx + x, cz + z, away); }
}

export type TowerStyle = { r: number; h: number; wall: (y: number) => Look; trim: Look; roof?: Look; top?: number; crown?: boolean; windows?: number[]; flag?: Look; turn?: number };
/** A round tower: foot, shaft, a wider crown, and a pointed hat that curves outward at the brim. */
export function tower(b: Build, cx: number, y: number, cz: number, { r, h, wall, trim, roof, top = r * 2.6 + 2, crown = true, windows = [], flag }: TowerStyle) {
  for (let i = 0; i < h; i++) disc(cx, cz, r + (i === 0 ? 0.6 : 0), (x, z, away) => { if (away > r - 1.5) b.put(x, y + i, z, i === 0 || i === h - 3 ? trim : wall(i)); });
  const n = Math.round(r);
  for (const at of windows) for (const [dx, dz] of [[0, n], [n, 0], [-n, 0]]) if (b.has(cx + dx, y + at, cz + dz)) { b.put(cx + dx, y + at, cz + dz, WINDOW); b.put(cx + dx, y + at + 1, cz + dz, WINDOW); b.part(cx + dx - (dz ? 0.1 : dx < 0 ? 0.25 : -1), y + at - 0.25, cz + dz + (dz ? 1 : -0.1), dz ? 1.2 : 0.25, 0.25, dz ? 0.25 : 1.2, trim); b.lamp([cx + dx + 0.5 + Math.sign(dx) * 1.1, y + at + 1, cz + dz + 0.5 + Math.sign(dz) * 1.1], 5); }
  let level = y + h;
  if (crown) {
    disc(cx, cz, r + 1, (x, z, away) => { if (away > r - 0.6) { b.part(x + 0.15, level - 0.6, z + 0.15, 0.7, 0.6, 0.7, trim); b.put(x, level, z, trim); } });
    if (!roof) disc(cx, cz, r + 1, (x, z, away) => { if (away > r - 0.1 && (x + z) % 2 === 0) b.put(x, level + 1, z, trim); else if (away <= r - 0.1) b.put(x, level, z, trim); });
    level += 1;
  }
  if (!roof) return level;
  const wide = r + (crown ? 1.7 : 1.1);
  for (let i = 0; i < top; i++) { const t = i / top, q = wide * (1 - t) ** 1.22 + 0.15; disc(cx, cz, q, (x, z, away) => { if (away > q - 1.6 || i === 0) { if (away > q - 0.45 && i > 0 && q > 1) b.part(x + 0.12, level + i, z + 0.12, 0.76, 0.6, 0.76, roof); else b.put(x, level + i, z, roof); } }); }
  const tip = level + Math.ceil(top);
  b.part(cx + 0.34, tip - 0.4, cz + 0.34, 0.32, 2.4, 0.32, GOLD); b.part(cx + 0.14, tip + 0.5, cz + 0.14, 0.72, 0.72, 0.72, GOLD);
  if (flag) { b.part(cx + 0.42, tip + 1.6, cz + 0.42, 0.16, 3.4, 0.16, GOLD); for (let i = 0; i < 5; i++) b.part(cx + 0.6 + i * 0.62, tip + 3 + i * 0.05, cz + 0.46, 0.62, 1.7 - i * 0.2, 0.1, { ...flag, wave: true, glow: 0.06 + i * 0.05 }); }
  return tip;
}

export type HouseStyle = { w: number; d: number; floors: number; wall: Look; frame: Look; roof: Look; /** The ridge runs along x or z. */ along: "x" | "z"; /** Which side has the door. */ face: 0 | 1 | 2 | 3; steep?: number; chimney?: boolean; dice: () => number };
/** A timber house: stone foot, framed walls, an upper floor that leans out, a steep roof with eaves. x, z: the low corner. */
export function house(b: Build, x: number, y: number, z: number, { w, d, floors, wall, frame, roof, along, face, steep = 1.5, chimney = true, dice }: HouseStyle) {
  const stone = look("#98a1ab", T.brick), high = floors * 3 + 1, X = x + w - 1, Z = z + d - 1;
  const sides = (i: number, j: number) => i === x || i === X || j === z || j === Z, corner = (i: number, j: number) => (i === x || i === X) && (j === z || j === Z);
  for (let i = x; i <= X; i++) for (let j = z; j <= Z; j++) {
    for (let k = y - 5; k < y; k++) if (!b.has(i, k, j)) b.put(i, k, j, stone);
    if (!sides(i, j)) continue;
    for (let k = 0; k < high; k++) {
      const beam = k % 3 === 0 && k > 0, along2 = i === x || i === X ? j - z : i - x, length = i === x || i === X ? d : w;
      const open = k % 3 === 1 + (k > 2 ? 0 : 0) || k % 3 === 2, pane = open && !corner(i, j) && (length > 5 ? along2 === 1 || along2 === length - 2 || (length > 6 && along2 === 3) : along2 === Math.floor(length / 2)) && dice() < 0.86;
      b.put(i, y + k, j, k === 0 ? stone : corner(i, j) || beam ? frame : pane ? (k % 3 === 1 ? WINDOW : k < 3 ? wall : WINDOW) : wall);
    }
  }
  // The door, its step and its lamp.
  const mid = face < 2 ? x + Math.floor(w / 2) : z + Math.floor(d / 2), [dx, dz] = [[mid, Z], [mid, z], [X, mid], [x, mid]][face] as [number, number], [ox, oz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][face];
  b.put(dx, y + 0, dz, look("#3c6fa8", T.planks)); b.put(dx, y + 1, dz, look("#3c6fa8", T.planks)); b.put(dx, y + 2, dz, frame);
  b.part(dx + (ox ? (ox > 0 ? 1 : -0.5) : 0), y, dz + (oz ? (oz > 0 ? 1 : -0.5) : 0), ox ? 0.5 : 1, 0.3, oz ? 0.5 : 1, stone);
  b.part(dx + 0.36 + ox * 0.75 + (oz ? 0.75 : 0), y + 1.9, dz + 0.36 + oz * 0.75 + (ox ? 0.75 : 0), 0.3, 0.42, 0.3, LAMP); b.lamp([dx + 0.5 + ox * 1.2, y + 2.1, dz + 0.5 + oz * 1.2], 8, 1);
  // The roof climbs faster than it goes in; half blocks smooth the steps.
  const span = along === "x" ? d : w, half = (span + 2) / 2, top = y + high, from = along === "x" ? x - 1 : z - 1, to = along === "x" ? X + 1 : Z + 1;
  for (let i = 0; i < half; i++) {
    const low = top + Math.floor(i * steep), tall = Math.max(1, Math.floor((i + 1) * steep) - Math.floor(i * steep));
    for (const side of [0, 1]) {
      const across = (along === "x" ? z : x) - 1 + (side ? span + 1 - i : i);
      for (let run = from; run <= to; run++) { for (let k = 0; k < tall; k++) { if (along === "x") b.put(run, low + k, across, roof); else b.put(across, low + k, run, roof); }
        const edge = side ? across + 1 : across - 0.5; if (i < half - 1 || true) { if (along === "x") b.part(run, low, edge, 1, 0.5, 0.5, roof); else b.part(edge, low, run, 0.5, 0.5, 1, roof); } }
      // The gable under the slope.
      if (i > 0) for (const end of [from + 1, to - 1]) for (let k = top; k < low; k++) { if (along === "x") { if (!b.has(end, k, across)) b.put(end, k, across, k === top + 2 && Math.abs(across - (z + (d - 1) / 2)) < 0.6 ? WINDOW : wall); } else if (!b.has(across, k, end)) b.put(across, k, end, k === top + 2 && Math.abs(across - (x + (w - 1) / 2)) < 0.6 ? WINDOW : wall); }
    }
  }
  if (chimney) { const cx = x + 1, cz = z + 1, peak = top + Math.floor(half * steep) - 1; for (let k = top; k <= peak; k++) b.put(cx, k, cz, look("#8b929c", T.brick)); b.part(cx - 0.12, peak + 1, cz - 0.12, 1.24, 0.35, 1.24, look("#6b7480")); return [cx + 0.5, peak + 1.4, cz + 0.5] as const; }
  return null;
}

const near = (x: number, y: number, z: number) => Math.hypot(x, y, z);
export function oak(b: Build, x: number, y: number, z: number, size: number, paints: string[], dice: () => number, trunk = DARK) {
  const h = Math.round(size * 1.3) + 1; for (let i = 0; i < h; i++) b.put(x, y + i, z, trunk);
  const n = Math.ceil(size + 1); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) if (near(i / size, j / (size * 0.8), k / size) + (dice() - 0.5) * 0.34 < 1 && !b.has(x + i, y + h + j, z + k)) b.put(x + i, y + h + j, z + k, look(paints[Math.floor(dice() * paints.length)], T.leaves));
}
export function spruce(b: Build, x: number, y: number, z: number, h: number, paints: string[], dice: () => number) {
  for (let i = 0; i < h; i++) b.put(x, y + i, z, DARK);
  for (let i = 2; i <= h; i++) { const t = (i - 2) / (h - 2), r = (1 - t) * h * 0.27 * (i % 2 ? 1 : 0.68) + 0.3; disc(x, z, r, (p, q, away) => { if (!b.has(p, y + i, q) && (away < r - 0.6 || dice() < 0.8)) b.put(p, y + i, q, look(paints[Math.floor(dice() * paints.length)], T.leaves)); }); }
  b.part(x + 0.25, y + h + 1, z + 0.25, 0.5, 0.8, 0.5, look(paints[0], T.leaves));
}
export function lantern(b: Build, x: number, y: number, z: number, h = 2.4, reach = 9) {
  b.part(x + 0.4, y, z + 0.4, 0.2, h, 0.2, IRON); b.part(x + 0.26, y + h, z + 0.26, 0.48, 0.55, 0.48, LAMP); b.part(x + 0.2, y + h + 0.55, z + 0.2, 0.6, 0.14, 0.6, IRON); b.lamp([x + 0.5, y + h + 0.3, z + 0.5], reach, 1.6);
}
