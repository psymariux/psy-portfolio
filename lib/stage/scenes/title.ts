import { CAPITAL, word, type WordStyle } from "../letters.ts";
import { camera, clamp, ease, frame, place, project, unit } from "../math.ts";
import type { Kit, Light, Picture } from "../kit.ts";
import type { Moment } from "../stage.ts";

/**
 * The name of a project in letters of blocks, laid over the scene inside the element `data-box="title"`:
 * nothing in the picture can ever cover it. Returns the place of a letter that was left free.
 */
export function makeTitle(kit: Kit, text: string, style: WordStyle) {
  const name = word(text, style), models = name.letters.map(l => kit.model(l.baked)), free = name.letters.find(l => style.leave?.includes(l.sign));
  return (m: Moment, shown: number, gone: number, light: Partial<Light>): { front?: Picture; hole: { x: number; y: number; size: number } | null } => {
    const box = m.box("title"); if (!box) return { hole: null };
    const lens = frame({ target: [name.width / 2, CAPITAL / 2, -1.5], yaw: -0.2 + m.pointer.x * 0.12 * m.pointer.on, pitch: 0.1 + m.pointer.y * 0.06 * m.pointer.on, box: [name.width * 1.02, CAPITAL + 1.2], area: [box.left / m.width, box.top / m.height, box.right / m.width, box.bottom / m.height], fov: 0.34 }, m.aspect), cam = camera(lens, m.aspect);
    const low = free ? project(cam, [free.x + free.width / 2, 0, -1.5], m.width, m.height) : null, high = free ? project(cam, [free.x + free.width / 2, 8, -1.5], m.width, m.height) : null, hole = low && high ? { x: (low[0] + high[0]) / 2, y: (low[1] + high[1]) / 2, size: low[1] - high[1] } : null;
    if (shown <= 0 || gone >= 1) return { hole };
    const draws = models.map((model, i) => {
      const k = clamp(shown * 1.7 - i * 0.7 / models.length), out = ease(clamp(gone * 1.6 - i * 0.6 / models.length)), wave = Math.sin(m.time * 1.3 - i * 0.55) * 0.16;
      return kit.faces(model, place([name.letters[i].x, wave + out * 26, 0], [-(1 - k) * 0.9 + out * 0.7, 0, 0]), { build: [k, 16, 1.1] });
    });
    return { hole, front: { camera: cam, sky: null, draws, light: { sun: unit([0.5, 0.62, 0.6]), strength: 1, tint: [0.62, 0.6, 0.55], above: [0.86, 0.9, 0.96], below: [0.4, 0.5, 0.66], fog: [1, 1, 1], density: 0, night: 0, lamps: 0, centre: [name.width / 2, 5, 0], reach: name.width * 0.62, ...light } } };
  };
}
