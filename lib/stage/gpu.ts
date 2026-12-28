import type { M4 } from "./math.ts";

export type Program = { use: () => void; at: (name: string) => WebGLUniformLocation | null; made: WebGLProgram };
const WORLD = 0;

export function program(gl: WebGL2RenderingContext, name: string, vertex: string, fragment: string): Program {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(made, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(shader)}`);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(made)}`);
  const world = gl.getUniformBlockIndex(made, "World");
  if (world !== gl.INVALID_INDEX) gl.uniformBlockBinding(made, world, WORLD);
  const found = new Map<string, WebGLUniformLocation | null>();
  return { made, use: () => gl.useProgram(made), at: key => { if (!found.has(key)) found.set(key, gl.getUniformLocation(made, key)); return found.get(key)!; } };
}

/** What every shader knows about the scene, in the order of the block in shaders.ts. */
export type World = {
  viewProj: M4; light: M4; eye: number[]; sun: number[]; sunTint: number[]; above: number[]; below: number[]; fog: number[]; clock: number[]; view: number[]; warm: number[];
};
export function worldBlock(gl: WebGL2RenderingContext) {
  const data = new Float32Array(68), buffer = gl.createBuffer();
  gl.bindBuffer(gl.UNIFORM_BUFFER, buffer); gl.bufferData(gl.UNIFORM_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, WORLD, buffer);
  return (w: World) => {
    data.set(w.viewProj, 0); data.set(w.light, 16);
    [w.eye, w.sun, w.sunTint, w.above, w.below, w.fog, w.clock, w.view, w.warm].forEach((v, i) => data.set(v, 32 + i * 4));
    gl.bindBuffer(gl.UNIFORM_BUFFER, buffer); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data);
  };
}

export type Target = { draw: WebGLFramebuffer; read: WebGLFramebuffer; picture: WebGLTexture; width: number; height: number; resize: (width: number, height: number) => void; resolve: (mipmaps?: boolean) => void; free: () => void };
/** A picture to draw into, with smooth edges. */
export function target(gl: WebGL2RenderingContext, samples: number, depth = true): Target {
  const draw = gl.createFramebuffer()!, read = gl.createFramebuffer()!, picture = gl.createTexture()!, color = gl.createRenderbuffer()!, deep = gl.createRenderbuffer()!;
  const count = Math.min(samples, gl.getParameter(gl.MAX_SAMPLES) as number);
  const made: Target = {
    draw, read, picture, width: 0, height: 0,
    resize(width, height) {
      if (made.width === width && made.height === height) return;
      made.width = width; made.height = height;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, read); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, draw);
      if (count > 0) { gl.bindRenderbuffer(gl.RENDERBUFFER, color); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, count, gl.RGBA8, width, height); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color); }
      else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      if (depth) { gl.bindRenderbuffer(gl.RENDERBUFFER, deep); if (count > 0) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, count, gl.DEPTH_COMPONENT24, width, height); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep); }
    },
    resolve(mipmaps = false) {
      if (count > 0) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, draw); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, read);
        gl.blitFramebuffer(0, 0, made.width, made.height, 0, 0, made.width, made.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, draw); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR);
      if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    },
    free() { gl.deleteFramebuffer(draw); gl.deleteFramebuffer(read); gl.deleteTexture(picture); gl.deleteRenderbuffer(color); gl.deleteRenderbuffer(deep); },
  };
  return made;
}

export type Shade = { frame: WebGLFramebuffer; picture: WebGLTexture; size: number };
/** The map the sun draws: how far its light gets. */
export function shade(gl: WebGL2RenderingContext, size: number): Shade {
  const frame = gl.createFramebuffer()!, picture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, picture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, picture, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { frame, picture, size };
}

export type Attribute = { size: number; type?: number; normalized?: boolean; integer?: boolean };
/** One buffer, several values per corner. */
export function layout(gl: WebGL2RenderingContext, data: AllowSharedBufferSource, stride: number, parts: (Attribute & { at: number })[], index?: Uint32Array, first = 0) {
  const array = gl.createVertexArray()!; gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  parts.forEach(({ size, type = gl.FLOAT, normalized = false, integer = false, at }, i) => {
    gl.enableVertexAttribArray(first + i);
    if (integer) gl.vertexAttribIPointer(first + i, size, type, stride, at); else gl.vertexAttribPointer(first + i, size, type, normalized, stride, at);
  });
  if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); }
  gl.bindVertexArray(null);
  return array;
}

export function texture(gl: WebGL2RenderingContext, source: TexImageSource, { pixelated = false, premultiplied = true } = {}) {
  const made = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, made); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiplied);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (!pixelated) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pixelated ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, pixelated ? gl.NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return made;
}
