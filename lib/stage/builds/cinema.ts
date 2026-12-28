import { blend, Build, dice } from "../voxels.ts";
import { GOLD, look, T, WOOD } from "./parts.ts";

/** The picture hangs at z = 0, its middle at y = 20; the rows climb towards +z. */
export const SCREEN = { y: 20, half: 12, wide: 12 * 16 / 9 }, ROW = 7, HIS_ROW = 3;
export const seatAt = (row: number) => ({ y: row * 2, z: 17 + row * ROW });

export function cinema() {
  const b = new Build(), rand = dice(5), violet = ["#4b35b8", "#543cc8", "#4430a8"], carpet = ["#2c2166", "#30246f", "#281e5e"], pick = (l: string[]) => l[Math.floor(rand() * l.length)], W = 37;
  const level = (z: number) => z < 14 ? 0 : Math.min(5, Math.floor((z - 14) / ROW)) * 2;
  for (let x = -W; x <= W; x++) for (let z = -1; z <= 58; z++) { const h = level(z); b.put(x, h - 1, z, look(pick(carpet), T.cloth)); if (level(z + 1) !== h || z === 58) b.put(x, h, z, look("#1b1444")); }
  // Side walls in panels, with a lamp on every pillar.
  for (const s of [-1, 1]) for (let z = -1; z <= 58; z++) for (let y = level(z); y < 38; y++) { const pillar = z % 12 === 4 || z % 12 === 5; b.put(s * (W + 1), y, z, look(pillar ? blend("#2a1f63", "#3b2c8a", y / 38) : pick(["#1d1648", "#201950", "#1a1342"]), pillar ? T.brick : T.cloth)); if (pillar) b.put(s * W, y, z, look(blend("#33267a", "#45349c", y / 38), T.brick)); }
  for (const s of [-1, 1]) for (let z = 4; z < 58; z += 12) { b.part(s * (W - 0.9) - (s > 0 ? 0 : -0.1), 17, z + 0.5, 0.9, 2.6, 1, look("#ffd98a", T.lamp, { glow: 1 })); b.lamp([s * (W - 2) + 0.5, 18.5, z + 1], 13, 3); }
  // The stage, the frame of the picture and the wall around it.
  for (let x = -W; x <= W; x++) { for (let z = 0; z <= 8; z++) for (let y = 0; y < 4; y++) if (z > 6 || y === 3) b.put(x, y, z, z === 8 && y === 3 ? GOLD : look(y === 3 ? pick(["#8a6844", "#7d5d3c", "#94714b"]) : "#241a58", y === 3 ? T.planks : T.plain)); for (let y = 0; y < 40; y++) if (Math.abs(x + 0.5) > SCREEN.wide + 0.6 || Math.abs(y + 0.5 - SCREEN.y) > SCREEN.half + 0.5) b.put(x, y, -1, look(pick(["#15103a", "#181241"]))); }
  const w = SCREEN.wide, h = SCREEN.half; b.part(-w - 1, SCREEN.y - h - 1, -0.4, 2 * w + 2, 0.8, 1, GOLD); b.part(-w - 1, SCREEN.y + h + 0.2, -0.4, 2 * w + 2, 0.8, 1, GOLD); for (const x of [-w - 1, w + 0.2]) b.part(x, SCREEN.y - h - 1, -0.4, 0.8, 2 * h + 2, 1, GOLD);
  // Curtains with deep folds, tied back in gold, and the short one above.
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const x = s * (23 + i), fold = Math.round(1.4 + 1.4 * Math.sin(i * 1.35)); for (let y = 4; y < 38; y++) for (let z = 1; z <= 1 + fold; z++) if (z > fold - 1 || y === 4) b.put(x, y, z, y === 15 ? GOLD : look(fold > 1.6 ? pick(["#6d50ee", "#6448e2"]) : pick(violet), T.cloth)); }
  for (let x = -W; x <= W; x++) { const drop = 33 + Math.round(2.4 * Math.abs(Math.cos(x * Math.PI / 14))); for (let y = drop; y < 40; y++) b.put(x, y, 4, y === drop ? GOLD : look(pick(["#6d50ee", "#5b42d6"]), T.cloth)); }
  for (let row = 0; row < 6; row++) { const { y, z } = seatAt(row); for (let i = -4; i <= 4; i++) { armchair(b, i * 7, y, z, rand); } }
  // The light of the picture falls on everything that faces it.
  for (const x of [-14, 0, 14]) for (const y of [14, 25]) b.lamp([x, y, 5], 64, 0);
  return b;
}
function armchair(b: Build, x: number, y: number, z: number, rand: () => number) {
  const cloth = look(rand() < 0.5 ? "#6a4dea" : "#6247dd", T.cloth), dark = look("#3c2b99", T.cloth);
  b.part(x - 2.5, y + 1.2, z - 2.4, 5, 1.9, 4.6, cloth); b.part(x - 2.7, y + 1.2, z + 2, 5.4, 5.9, 1.5, cloth); b.part(x - 2.1, y + 7, z + 2.1, 4.2, 0.7, 1.3, cloth); b.part(x - 2.3, y, z - 1.8, 4.6, 1.2, 4.6, look("#17113d"));
  for (const s of [-1, 1]) { b.part(x + s * 2.9 - 0.55, y, z - 2.3, 1.1, 4.4, 5, dark); b.part(x + s * 2.9 - 0.65, y + 4.4, z - 2.4, 1.3, 0.4, 5.2, WOOD); }
}
/** A striped bucket and what is in it; it sits in his hand. */
export function popcorn() { const b = new Build(), rand = dice(2); for (let i = 0; i < 6; i++) for (let y = 0; y < 5; y++) for (const [x, z, w, d] of [[i - 3, -3, 1, 0.3], [i - 3, 2.7, 1, 0.3], [-3, i - 3, 0.3, 1], [2.7, i - 3, 0.3, 1]]) b.part(x, y, z, w, 1, d, look(i % 2 ? "#ffffff" : "#7154f5")); for (let i = 0; i < 44; i++) b.part(rand() * 5 - 2.8, 4 + rand() * 1.8, rand() * 5 - 2.8, 0.9, 0.8, 0.9, look(rand() < 0.4 ? "#ffe08a" : "#fff4d2")); return b; }
