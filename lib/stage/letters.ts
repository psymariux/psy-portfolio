import { bake, Build, TEXTURE, type Baked } from "./voxels.ts";

/**
 * The alphabet of the site, drawn for it block by block: strokes two blocks wide, small letters eight high, capitals eleven.
 * Everything stands on the line, the y included: these letters are things on a floor.
 */
const tall = (rows: string) => rows.trim().split(/\s+/), low = (rows: string) => ["", "", "", ...tall(rows)];
const glyphs: Record<string, string[]> = {
  P: tall("#######. ######## ##....## ##....## ##....## ######## #######. ##...... ##...... ##...... ##......"),
  M: tall("##......## ###....### ####..#### ########## ##.####.## ##..##..## ##......## ##......## ##......## ##......## ##......##"),
  S: tall(".####### ######## ##...... ##...... #######. ######## .####### ......## ......## ######## #######."),
  L: tall("##..... ##..... ##..... ##..... ##..... ##..... ##..... ##..... ##..... ####### #######"),
  Y: tall("##....## ##....## ##....## ###..### .######. ..####.. ...##... ...##... ...##... ...##... ...##..."),
  s: low(".###### ####### ##..... ######. .###### .....## ####### ######."),
  y: low("##...## ##...## ##...## ####### .###### .....## .###### .#####."),
  a: low(".#####. ####### .....## .###### ####### ##...## ####### .######"),
  r: low("##.### ###### ####.. ##.... ##.... ##.... ##.... ##...."),
  i: tall("oo oo .. ## ## ## ## ## ## ## ##"),
  u: low("##...## ##...## ##...## ##...## ##...## ##...## ####### .######"),
  x: low("##....## ###..### .######. ..####.. ..####.. .######. ###..### ##....##"),
  o: low(".#####. ####### ##...## ##...## ##...## ##...## ####### .#####."),
  d: tall(".....## .....## .....## .###### ####### ##...## ##...## ##...## ##...## ####### .######"),
  t: tall("...... .##... .##... ###### ###### .##... .##... .##... .##... .##### ..####"),
  m: low("#########. ########## ##..##..## ##..##..## ##..##..## ##..##..## ##..##..## ##..##..##"),
  e: low(".#####. ####### ##...## ####### ####### ##..... ####### .######"),
  f: tall("..#### .##### .##... ###### ###### .##... .##... .##... .##... .##... .##..."),
  n: low("######. ####### ##...## ##...## ##...## ##...## ##...## ##...##"),
  ".": tall(".. .. .. .. .. .. .. .. .. ## ##"),
};
export const CAPITAL = 11, GAP = 2;

export type Letter = { sign: string; x: number; width: number; baked: Baked };
export type Word = { letters: Letter[]; width: number };
export type WordStyle = { /** One colour, or one for each block: where it is in the word, and its row from the top. */ paint: string | ((x: number, row: number, sign: number) => string); mark?: string; depth?: number; /** Letters that leave their place free for something else. */ leave?: string; /** Something the letters stand on. */ stands?: boolean; quality?: number };

export function measure(text: string) { return [...text].reduce((sum, sign) => sum + glyphs[sign][glyphs[sign].length - 1].length + GAP, -GAP); }

/** Letters stand on y = 0, side by side from x = 0, with their front at z = 0. */
export function word(text: string, { paint, mark, depth = 3, leave = "", stands = false, quality = 16 }: WordStyle): Word {
  const letters: Letter[] = []; let x = 0;
  for (const [index, sign] of [...text].entries()) {
    const rows = glyphs[sign], width = Math.max(...rows.map(row => row.length)), build = new Build();
    if (!leave.includes(sign)) rows.forEach((row, line) => [...row].forEach((dot, column) => {
      if (dot !== ".") for (let z = -depth; z < 0; z++) build.put(column, CAPITAL - 1 - line, z, { paint: dot === "o" && mark ? mark : typeof paint === "string" ? paint : paint(x + column, line, index), texture: TEXTURE.concrete });
    }));
    letters.push({ sign, x, width, baked: bake(build, { quality, reach: 9, ground: stands ? 0 : -Infinity }) });
    x += width + GAP;
  }
  return { letters, width: x - GAP };
}
