import * as code from "./shaders.ts";
import { layout, program, texture, type Program } from "./gpu.ts";
import { place, type Camera, type M4, type V3 } from "./math.ts";
import { skinMesh } from "./figure.ts";
import { STRIDE, type Baked } from "./voxels.ts";

export type Pass = "main" | "mirror" | "shadow";
/** One thing on the stage. Things that let light through (`late`) are drawn last. */
export type Draw = { cast: boolean; late?: boolean; run: (pass: Pass) => void };
export type Light = { sun: V3; strength: number; tint: V3; above: V3; below: V3; fog: V3; density: number; night: number; lamps: number; /** Colour of the lamps. */ warm?: V3; flat?: number; /** What the shadow map covers. */ centre: V3; reach: number };
export type Sky = { zenith: V3; horizon: V3; ground: V3; halo: V3; blaze: V3; power: number; stars: number };
export type Picture = { camera: Camera; light: Light; sky: Sky | null; draws: Draw[]; /** Height of the water, if the picture is mirrored in it. */ mirror?: number; /** A second picture laid over the first. */ front?: Picture };
export type Model = { array: WebGLVertexArrayObject; count: number };
export type Image = { texture: WebGLTexture; width: number; height: number };
export type FaceOptions = { /** How much of the model stands, how far blocks fall, how long they wait for each other. */ build?: V3; tint?: V3; alight?: number; cast?: boolean };
export type Mood = { blink?: number; hush?: number; flat?: number; rim?: V3; cast?: boolean };

const box: number[] = [];
for (const axis of [0, 1, 2]) for (const way of [1, -1]) {
  const n = [0, 0, 0]; n[axis] = way; const u = (axis + 1) % 3, v = (axis + 2) % 3;
  for (const [a, b] of way > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) { const c = [0, 0, 0]; c[axis] = way / 2; c[u] = a / 2; c[v] = b / 2; box.push(...c, ...n); }
}
const PER = 18;

/** Loose boxes that are placed anew whenever something changes. */
export class Batch {
  data: Float32Array; count = 0; fresh = true;
  constructor(public most: number, public array: WebGLVertexArrayObject, public buffer: WebGLBuffer) { this.data = new Float32Array(most * PER); }
  clear() { this.count = 0; this.fresh = true; }
  /** turn: pitch, yaw, roll. extra: pattern (1 = tower with windows), light at the foot, windows per unit, seed. */
  add(at: V3, size: V3, paint: V3, glow = 0, turn: V3 = [0, 0, 0], extra: [number, number, number, number] = [0, 1, 1, 0]) {
    if (this.count >= this.most) return;
    const i = this.count++ * PER, d = this.data, [x, y, z] = turn.map(a => a / 2), cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    d[i] = at[0]; d[i + 1] = at[1]; d[i + 2] = at[2]; d[i + 3] = size[0]; d[i + 4] = size[1]; d[i + 5] = size[2];
    d[i + 6] = sx * cy * cz + cx * sy * sz; d[i + 7] = cx * sy * cz - sx * cy * sz; d[i + 8] = cx * cy * sz - sx * sy * cz; d[i + 9] = cx * cy * cz + sx * sy * sz;
    d[i + 10] = paint[0]; d[i + 11] = paint[1]; d[i + 12] = paint[2]; d[i + 13] = glow; d[i + 14] = extra[0]; d[i + 15] = extra[1]; d[i + 16] = extra[2]; d[i + 17] = extra[3];
  }
}

/** Everything the scenes can put on the stage. */
export function makeKit(gl: WebGL2RenderingContext, skin: WebGLTexture) {
  const pair = (name: string, vertex: (shadow: boolean) => string, fragment: string, shadow = code.shadowFragment) => ({ main: program(gl, name, vertex(false), fragment), shadow: program(gl, `${name} shadow`, vertex(true), shadow) });
  const faces = pair("faces", code.facesVertex, code.facesFragment), figure = pair("figure", code.figureVertex, code.figureFragment), cubes = pair("cubes", code.cubesVertex, code.cubesFragment), logo = pair("logo", code.logoVertex, code.logoFragment, code.logoShadowFragment);
  const sheet = program(gl, "sheet", code.sheetVertex, code.sheetFragment), water = program(gl, "water", code.waterVertex, code.waterFragment), glow = program(gl, "glow", code.glowVertex, code.glowFragment), panel = program(gl, "panel", code.panelVertex, code.panelFragment);
  const lit: Program[] = [faces.main, figure.main, cubes.main, logo.main, sheet, water];
  for (const p of lit) { p.use(); gl.uniform1i(p.at("shade"), 7); }
  const none = gl.createVertexArray()!, person = layout(gl, skinMesh(), 36, [{ size: 3, at: 0 }, { size: 3, at: 12 }, { size: 2, at: 24 }, { size: 1, at: 32 }]);
  const corners = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(box), gl.STATIC_DRAW);
  const bind = (unit: number, picture: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, picture); };
  const pick = (pass: Pass, both: { main: Program; shadow: Program }) => { const p = pass === "shadow" ? both.shadow : both.main; p.use(); return p; };

  return {
    lit,
    model({ sides, count }: Baked): Model {
      const array = layout(gl, sides, STRIDE, [
        { size: 3, type: gl.SHORT, integer: true, at: 0 }, { size: 2, type: gl.UNSIGNED_SHORT, integer: true, at: 6 }, { size: 4, type: gl.UNSIGNED_BYTE, integer: true, at: 10 },
        { size: 4, type: gl.UNSIGNED_BYTE, normalized: true, at: 14 }, { size: 4, type: gl.UNSIGNED_BYTE, normalized: true, at: 18 }, { size: 4, type: gl.UNSIGNED_BYTE, normalized: true, at: 22 },
      ]);
      gl.bindVertexArray(array); for (let i = 0; i < 6; i++) gl.vertexAttribDivisor(i, 1); gl.bindVertexArray(null);
      return { array, count };
    },
    faces({ array, count }: Model, matrix: M4 = place([0, 0, 0]), { build = [1, 0, 1], tint = [1, 1, 1], alight = 1, cast = true }: FaceOptions = {}): Draw {
      return { cast, run: pass => {
        if (build[0] <= 0 || !count) return;
        const p = pick(pass, faces); gl.uniformMatrix4fv(p.at("model"), false, matrix); gl.uniform4f(p.at("build"), build[0], build[1], build[2], 0); gl.uniform3fv(p.at("tint"), tint);
        if (pass !== "shadow") gl.uniform1f(p.at("alight"), alight);
        gl.enable(gl.CULL_FACE); gl.bindVertexArray(array); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count); gl.disable(gl.CULL_FACE);
      } };
    },
    figure(bones: Float32Array, { blink = 0, hush = 0, flat = 0, rim = [0, 0, 0], cast = true }: Mood = {}): Draw {
      return { cast, run: pass => {
        const p = pick(pass, figure); gl.uniformMatrix4fv(p.at("bones"), false, bones);
        if (pass !== "shadow") { bind(0, skin); gl.uniform1i(p.at("skin"), 0); gl.uniform4f(p.at("mood"), blink, hush, flat, 0); gl.uniform3fv(p.at("rim"), rim); }
        gl.enable(gl.CULL_FACE); gl.bindVertexArray(person); gl.drawArrays(gl.TRIANGLES, 0, 216); gl.disable(gl.CULL_FACE);
      } };
    },
    batch(most: number) {
      const array = gl.createVertexArray()!, buffer = gl.createBuffer()!; gl.bindVertexArray(array); gl.bindBuffer(gl.ARRAY_BUFFER, corners);
      for (const [i, at] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, at); }
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, most * PER * 4, gl.DYNAMIC_DRAW);
      for (const [i, size, at] of [[2, 3, 0], [3, 3, 12], [4, 4, 24], [5, 4, 40], [6, 4, 56]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, PER * 4, at); gl.vertexAttribDivisor(i, 1); }
      gl.bindVertexArray(null); return new Batch(most, array, buffer);
    },
    cubes(batch: Batch, matrix: M4 = place([0, 0, 0]), { cast = true } = {}): Draw {
      return { cast, run: pass => {
        if (!batch.count) return;
        if (batch.fresh) { gl.bindBuffer(gl.ARRAY_BUFFER, batch.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.data, 0, batch.count * PER); batch.fresh = false; }
        const p = pick(pass, cubes); gl.uniformMatrix4fv(p.at("model"), false, matrix); gl.enable(gl.CULL_FACE); gl.bindVertexArray(batch.array); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, batch.count); gl.disable(gl.CULL_FACE);
      } };
    },
    /** An official drawing. `half` is half its height; it keeps its own proportions. */
    logo(image: Image, matrix: M4, { half, thick = half * 0.12, edge = [0.05, 0.05, 0.06], shown = 1, own = 0, shine = -1, cast = true }: { half: number; thick?: number; edge?: V3; shown?: number; own?: number; shine?: number; cast?: boolean }): Draw {
      return { cast, run: pass => {
        if (shown <= 0) return;
        const p = pick(pass, logo); bind(0, image.texture); gl.uniform1i(p.at("picture"), 0); gl.uniformMatrix4fv(p.at("model"), false, matrix); gl.uniform2f(p.at("half_"), half * image.width / image.height, half); gl.uniform1f(p.at("thick"), thick);
        if (pass !== "shadow") { gl.uniform3fv(p.at("edge"), edge); gl.uniform3f(p.at("look"), shown, own, shine); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
        gl.bindVertexArray(none); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, pass === "shadow" ? 1 : code.LAYERS); gl.disable(gl.BLEND);
      } };
    },
    sheet(matrix: M4, bright: V3, dark: V3, strength = 1): Draw {
      return { cast: false, run: () => { sheet.use(); gl.uniformMatrix4fv(sheet.at("model"), false, matrix); gl.uniform3fv(sheet.at("bright"), bright); gl.uniform3fv(sheet.at("dark"), dark); gl.uniform1f(sheet.at("strength"), strength); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 6); } };
    },
    /** field: middle x, height, middle z, half size. span: how much of the world the shore map covers. */
    water(shore: WebGLTexture, mirror: WebGLTexture | null, { field, span, deep, shallow, sheen }: { field: [number, number, number, number]; span: number; deep: V3; shallow: V3; sheen: V3 }): Draw {
      return { cast: false, run: pass => {
        if (pass !== "main") return;
        water.use(); bind(0, shore); gl.uniform1i(water.at("shore"), 0); if (mirror) bind(1, mirror); gl.uniform1i(water.at("mirror"), mirror ? 1 : 0); gl.uniform1f(water.at("mirrored"), mirror ? 1 : 0);
        gl.uniform4fv(water.at("field"), field); gl.uniform1f(water.at("span"), span); gl.uniform3fv(water.at("deep"), deep); gl.uniform3fv(water.at("shallow"), shallow); gl.uniform3fv(water.at("sheen"), sheen); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 6);
      } };
    },
    /** Eight numbers each: place, size, colour, strength. */
    lights(list: number[]): Model {
      const array = layout(gl, new Float32Array(list), 32, [{ size: 4, at: 0 }, { size: 4, at: 16 }]); gl.bindVertexArray(array); gl.vertexAttribDivisor(0, 1); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null); return { array, count: list.length / 8 };
    },
    glow({ array, count }: Model, camera: Camera, matrix: M4 = place([0, 0, 0]), power = 1): Draw {
      return { cast: false, late: true, run: () => {
        if (power <= 0.01 || !count) return;
        glow.use(); gl.uniformMatrix4fv(glow.at("model"), false, matrix); gl.uniform3fv(glow.at("right"), camera.right); gl.uniform3fv(glow.at("up"), camera.up); gl.uniform1f(glow.at("power"), power);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(array); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count); gl.depthMask(true); gl.disable(gl.BLEND);
      } };
    },
    panel(matrix: M4, half: [number, number], { before, after = before, change = 0, crop = [0, 0, 1, 1], bright = 1, wash = [0, 0, 0], washed = 0 }: { before: WebGLTexture; after?: WebGLTexture; change?: number; crop?: number[]; bright?: number; wash?: V3; washed?: number }): Draw {
      return { cast: false, run: () => {
        panel.use(); bind(0, before); bind(1, after); gl.uniform1i(panel.at("before"), 0); gl.uniform1i(panel.at("after"), 1); gl.uniformMatrix4fv(panel.at("model"), false, matrix); gl.uniform2fv(panel.at("half_"), half); gl.uniform4fv(panel.at("crop"), crop);
        gl.uniform4f(panel.at("tune"), change, bright, washed, 0); gl.uniform3fv(panel.at("wash"), wash); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 6);
      } };
    },
    async image(url: string, size?: [number, number]): Promise<Image> {
      const picture = new Image(); picture.src = url; await picture.decode();
      const width = size?.[0] ?? picture.naturalWidth, height = size?.[1] ?? picture.naturalHeight; if (!size) return { texture: texture(gl, picture), width, height };
      const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height; canvas.getContext("2d")!.drawImage(picture, 0, 0, width, height); return { texture: texture(gl, canvas), width, height };
    },
    paint(canvas: HTMLCanvasElement): Image { return { texture: texture(gl, canvas), width: canvas.width, height: canvas.height }; },
  };
}
export type Kit = ReturnType<typeof makeKit>;
