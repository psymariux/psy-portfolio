import { joinFragment, screenVertex, skyFragment } from "./shaders.ts";
import { program, shade, target, texture, worldBlock } from "./gpu.ts";
import { clamp, look, multiply, orthographic, scale, transform, type V3 } from "./math.ts";
import { makeKit, type Kit, type Pass, type Picture } from "./kit.ts";

export type Box = { left: number; top: number; right: number; bottom: number };
/** What a scene knows about the moment it has to draw. */
export type Moment = {
  /** Below 0 while the chapter comes in, 0 to 1 while it is held, above 1 while it goes. */
  p: number; time: number; dt: number; /** Seconds since the page opened its eyes. */ since: number;
  width: number; height: number; /** The part of the height that is never covered by the browser's own bars. */ safe: number; aspect: number; tall: boolean; still: boolean;
  /** From -1 to 1, right and up. */ pointer: { x: number; y: number; px: number; py: number; on: number };
  /** The mirror picture of this frame, if the device can afford one. */ mirror: WebGLTexture | null;
  /** The last picture of the chapter before, for a chapter that asked to keep it. */ kept: WebGLTexture | null;
  /** The place of an element of the chapter, in pixels of the screen. */ box: (name: string) => Box | null;
  /** The same, measured now: for things that scroll with the page. */ live: (name: string) => Box | null;
  /** Moves an element of the page to a point of the picture. */ pin: (name: string, x: number, y: number, shown?: number) => void;
};
export type Scene = { frame: (m: Moment) => Picture; tap?: (m: Moment) => void; /** The best single picture, for people who prefer no motion. */ still?: number; /** Follows things that move with the page, so it is drawn even without motion. */ live?: boolean };
export type SceneMaker<Facts = unknown> = (kit: Kit, gl: WebGL2RenderingContext, facts: Facts) => Scene | Promise<Scene>;
export type Stage = { enter: (skip: boolean) => void; stop: () => void };
export type Chapter<Facts = unknown> = { id: string; make: SceneMaker<Facts>; /** cut: the picture runs on. keep: the last picture of the chapter before is handed over. Otherwise squares carry one chapter into the next, along this direction. */ join: "cut" | "keep" | [number, number] };

const SHADOW = 2048;
/** What a slow device gives away, step by step: sharpness, the reflections, more sharpness. */
const LEVELS: [sharpness: number, mirror: boolean][] = [[1, true], [0.78, true], [0.78, false], [0.62, false], [0.5, false]];

export async function startStage<Facts>({ canvas, chapters, facts, skin, step }: { canvas: HTMLCanvasElement; chapters: Chapter<Facts>[]; /** What the scenes have to know about the world outside. */ facts: Facts; skin: string; step: (share: number) => void }): Promise<Stage | null> {
  const wants: WebGLContextAttributes = { alpha: false, antialias: false, powerPreference: "high-performance" }, fast = canvas.getContext("webgl2", { ...wants, failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null, gl = fast ?? canvas.getContext("webgl2", wants) as WebGL2RenderingContext | null;
  if (!gl) return null;
  // Where the processor would have to paint every picture, a chapter is one still picture, as it is for people who prefer no motion.
  const card = String(gl.getParameter(gl.RENDERER)), named = /webkit/i.test(card) ? String(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)) : card, painted = !fast || /swiftshader|llvmpipe|softpipe|basic render/i.test(named);
  let still = painted || matchMedia("(prefers-reduced-motion: reduce)").matches, level = painted ? 1 : 0;
  const root = document.documentElement, coarse = matchMedia("(pointer: coarse)").matches;
  const picture = new Image(); picture.src = skin; await picture.decode(); step(0.2);
  const kit = makeKit(gl, texture(gl, picture, { pixelated: true, premultiplied: false })), tell = worldBlock(gl), shadow = shade(gl, coarse ? 1536 : SHADOW), sky = program(gl, "sky", screenVertex, skyFragment), join = program(gl, "join", screenVertex, joinFragment), empty = gl.createVertexArray();
  let one = target(gl, 4), kept = target(gl, 4), holding = false; const two = target(gl, 4), mirror = target(gl, 0);
  step(0.4);

  const sections = chapters.map(chapter => ({ ...chapter, element: document.getElementById(chapter.id)!, scene: null as Scene | null, top: 0, height: 1, boxes: new Map<string, Box>(), beats: [] as { element: HTMLElement; from: number; to: number }[], pins: new Map<string, HTMLElement>() }));
  // The first two chapters open the page; the others arrive while people look at them.
  for (const section of sections.slice(0, 2)) { section.scene = await section.make(kit, gl, facts); step(section === sections[0] ? 0.8 : 1); }
  let gone = false;
  const rest = (async () => { for (const section of sections.slice(2)) { await new Promise(done => setTimeout(done, 30)); if (gone) return; try { section.scene = await section.make(kit, gl, facts); } catch (error) { console.warn(`The chapter ${section.id} could not be built.`, error); } } })();

  let width = 1, height = 1, small = 1, view = 1, ratio = 1, best = 1, mirrors = true;
  const measure = () => {
    width = root.clientWidth; height = canvas.clientHeight || innerHeight; small = Math.min(height, innerHeight); view = innerHeight;
    best = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (width * height)));
    for (const s of sections) {
      const area = s.element.getBoundingClientRect(), held = s.element.querySelector<HTMLElement>("[data-view]")?.getBoundingClientRect() ?? area; s.top = area.top + scrollY; s.height = area.height; s.boxes.clear(); s.pins.clear();
      s.element.querySelectorAll<HTMLElement>("[data-box]").forEach(e => { const b = e.getBoundingClientRect(); s.boxes.set(e.dataset.box!, { left: b.left, right: b.right, top: b.top - held.top, bottom: b.bottom - held.top }); });
      s.element.querySelectorAll<HTMLElement>("[data-pin]").forEach(e => s.pins.set(e.dataset.pin!, e));
      s.beats = [...s.element.querySelectorAll<HTMLElement>("[data-beat]")].map(element => { const [from, to = 1] = element.dataset.beat!.split(" ").map(Number); return { element, from, to }; });
    }
  };
  // Measured once more when the fonts are in, and whenever the page changes its size.
  measure(); const watch = new ResizeObserver(measure); watch.observe(document.body); watch.observe(root);

  const pointer = { x: 0, y: 0, px: -1e4, py: -1e4, on: 0 }, wish = { px: innerWidth / 2, py: innerHeight / 2, on: 0 };
  const move = (event: PointerEvent) => { if (event.pointerType === "touch") return; wish.px = event.clientX; wish.py = event.clientY; wish.on = 1; };
  const leave = () => { wish.on = 0; };
  let last: { scene: Scene; moment: Moment } | null = null;
  const tap = (event: MouseEvent) => { if (event.target instanceof Element && event.target.closest("a, button, input, textarea, label, select")) return; pointer.px = event.clientX; pointer.py = event.clientY; if (last?.scene.tap) last.scene.tap({ ...last.moment, pointer: { ...pointer } }); };
  addEventListener("pointermove", move, { passive: true }); root.addEventListener("pointerleave", leave); addEventListener("click", tap);

  const lightMatrix = ({ light: { sun, centre, reach } }: Picture) => {
    const m = multiply(orthographic(reach, 0.1, reach * 5), look([centre[0] + sun[0] * reach * 2.4, centre[1] + sun[1] * reach * 2.4, centre[2] + sun[2] * reach * 2.4], centre, Math.abs(sun[1]) > 0.97 ? [0, 0, 1] : [0, 1, 0]));
    // The map moves in whole shadow pixels, or edges would crawl.
    const cell = 2 / shadow.size, [x, y] = transform(m, [0, 0, 0]); m[12] += Math.round(x / cell) * cell - x; m[13] += Math.round(y / cell) * cell - y; return m;
  };
  const describe = (p: Picture, light: Float32Array, w: number, h: number, time: number, water: number | null) => {
    const { camera, light: l } = p; let matrix = camera.matrix, eye = camera.eye;
    if (water !== null) { matrix = multiply(matrix, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * water, 0, 1])); eye = [eye[0], 2 * water - eye[1], eye[2]]; }
    tell({ viewProj: matrix, light, eye: [...eye, water ?? 0], sun: [...l.sun, l.strength], sunTint: [...l.tint, l.lamps], above: [...l.above, 2 * l.reach / shadow.size], below: [...l.below, 0], fog: [...l.fog, l.density], clock: [time, l.night, l.flat ?? 0, water === null ? 0 : 1], view: [w, h, ratio, 0], warm: [...(l.warm ?? [1.25, 0.8, 0.4]), 0] });
  };
  const run = (p: Picture, pass: Pass) => { for (const d of p.draws) if (!d.late && (pass !== "shadow" || d.cast)) d.run(pass); if (pass === "main") for (const d of p.draws) if (d.late) d.run(pass); };
  const paintSky = ({ sky: s, camera: c }: Picture, flip: boolean) => {
    if (!s) return;
    const up = (v: V3): V3 => flip ? [v[0], -v[1], v[2]] : v, tan = Math.tan(c.fov / 2), forward: V3 = [c.forward[0] - c.right[0] * c.shift[0] * tan * c.aspect - c.up[0] * c.shift[1] * tan, c.forward[1] - c.right[1] * c.shift[0] * tan * c.aspect - c.up[1] * c.shift[1] * tan, c.forward[2] - c.right[2] * c.shift[0] * tan * c.aspect - c.up[2] * c.shift[1] * tan];
    sky.use(); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.uniform3fv(sky.at("zenith"), s.zenith); gl.uniform3fv(sky.at("horizon"), s.horizon); gl.uniform3fv(sky.at("ground"), s.ground); gl.uniform3fv(sky.at("halo"), s.halo); gl.uniform4f(sky.at("blaze"), ...s.blaze, s.power); gl.uniform1f(sky.at("stars"), s.stars);
    gl.uniform3fv(sky.at("right"), up(scale(c.right, tan * c.aspect))); gl.uniform3fv(sky.at("up"), up(scale(c.up, tan))); gl.uniform3fv(sky.at("forward"), up(forward)); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  };
  const cast = (p: Picture, time: number) => {
    const light = lightMatrix(p); describe(p, light, 1, 1, time, null);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.frame); gl.viewport(0, 0, shadow.size, shadow.size); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2);
    if (p.light.strength > 0.01) run(p, "shadow");
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, shadow.picture); return light;
  };
  const paint = (p: Picture, on: typeof one, time: number, w: number, h: number, mipmaps: boolean) => {
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); const light = cast(p, time);
    if (p.mirror !== undefined && mirrors) {
      mirror.resize(Math.max(1, Math.round(on.width / 2)), Math.max(1, Math.round(on.height / 2))); gl.bindFramebuffer(gl.FRAMEBUFFER, mirror.draw); gl.viewport(0, 0, mirror.width, mirror.height); gl.clearColor(...p.light.fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      describe(p, light, w, h, time, p.mirror); paintSky(p, true); gl.frontFace(gl.CW); run(p, "mirror"); gl.frontFace(gl.CCW);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, on.draw); gl.viewport(0, 0, on.width, on.height); gl.clearColor(...p.light.fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    describe(p, light, w, h, time, null); paintSky(p, false); run(p, "main");
    if (p.front) { const l = cast(p.front, time); gl.bindFramebuffer(gl.FRAMEBUFFER, on.draw); gl.viewport(0, 0, on.width, on.height); gl.clear(gl.DEPTH_BUFFER_BIT); describe(p.front, l, w, h, time, null); run(p.front, "main"); }
    on.resolve(mipmaps);
  };

  let drawn = "", frame = 0, before = performance.now(), time = 0, since = -1, scroll = scrollY, slow = 0, pace = 16, then = 0, limit = 24, fine = 0, patience = 2500, climbed = false, hopeless = 0, shown = -1, was: (typeof sections)[number] | undefined;
  /** From here on one picture for each chapter. The page gets shorter, so people are taken back to the chapter they were in. */
  const calm = () => { still = true; since = 99; root.classList.add("calm"); measure(); scrollTo({ top: sections[Math.max(0, shown)].top, behavior: "instant" }); };
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop); const gap = now - before, dt = Math.min(0.05, gap / 1000); before = now; if (!still) time += dt; if (since >= 0) since += still ? 99 : dt;
    if (!still && since >= 0 && gap < 1500) {
      const weight = Math.min(gap, 150); slow += (Number(gap > limit) - slow) * (1 - Math.exp(-weight / 900)); pace += (Math.min(gap, 200) - pace) * (1 - Math.exp(-weight / 200));
      if (slow > 0.5) {
        // Thirty pictures a second that a smaller picture does not change: the device saves its battery, and nothing has to be given away.
        if (level && pace < 37 && Math.abs(pace - then) < 2.5) { level--; limit = 42; }
        else if (level < LEVELS.length - 1) level = pace > 45 ? LEVELS.length - 1 : level + 1;
        if (climbed) { climbed = false; patience *= 2; }
        slow = 0; then = pace;
      }
      // Fast again, so something else had kept the device busy: one step back up, and more patience if that was wrong.
      fine = slow < 0.05 ? fine + gap : 0; if (level && fine > patience) { level--; fine = 0; climbed = true; }
      // Five seconds below fifteen pictures a second with everything given away: motion is not for this device.
      hopeless = level === LEVELS.length - 1 && pace > 66 ? hopeless + gap : 0; if (hopeless > 5000) calm();
    }
    ratio = best * LEVELS[level][0]; mirrors = LEVELS[level][1];
    const wanted = scrollY; scroll = still || Math.abs(wanted - scroll) > view * 2.5 ? wanted : scroll + (wanted - scroll) * (1 - Math.exp(-dt * 9)); if (Math.abs(wanted - scroll) < 0.3) scroll = wanted;
    const soft = 1 - Math.exp(-dt * 7); pointer.px += (wish.px - pointer.px) * (pointer.px < -9e3 ? 1 : soft); pointer.py += (wish.py - pointer.py) * (pointer.py < -9e3 ? 1 : soft); pointer.on += (wish.on - pointer.on) * soft; pointer.x = clamp(pointer.px / width * 2 - 1, -1, 1); pointer.y = clamp(1 - pointer.py / height * 2, -1, 1);

    let current = 0; sections.forEach((s, i) => { if (scroll > s.top - view + 1) current = i; });
    const into = current ? clamp((scroll - sections[current].top + view) / view) : 1;
    const progress = (i: number) => { const s = sections[i], next = sections[i + 1], start = clamp((scroll - s.top + view) / view), end = next ? clamp((scroll - next.top + view) / view) : 0; return i && start < 1 ? start - 1 : clamp((scroll - s.top) / Math.max(1, s.height - view)) + end; };
    const aspect = width / height, moment = (i: number): Moment => ({ p: still ? sections[i].scene?.still ?? 0.5 : progress(i), time, dt, since: Math.max(0, since), width, height, safe: small / height, aspect, tall: aspect < 0.8, still, pointer, mirror: mirrors ? mirror.picture : null, kept: holding ? kept.picture : null, box: name => sections[i].boxes.get(name) ?? null, live: name => { const b = sections[i].element.querySelector(`[data-box="${name}"]`)?.getBoundingClientRect(); return b ? { left: b.left, right: b.right, top: b.top, bottom: b.bottom } : null; }, pin: (name, x, y, on = 1) => { const e = sections[i].pins.get(name); if (!e) return; e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; e.style.opacity = on < 0.05 ? "0" : String(on); } });

    for (const i of [current - 1, current]) if (sections[i]) { const q = progress(i); for (const b of sections[i].beats) { const at = still ? sections[i].scene?.still ?? 0.5 : q, on = at >= b.from && at < b.to; if (on !== b.element.hasAttribute("data-on")) b.element.toggleAttribute("data-on", on); } }
    if (current !== shown) { shown = current; root.dataset.chapter = sections[current].id; }

    const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const old = sections[current - 1], fresh = sections[current], crossing = into < 1 && old; let t = 0, first = fresh, second: typeof fresh | null = null;
    if (crossing) { if (typeof fresh.join === "string") first = into < 0.5 ? old : fresh; else { t = still ? Number(into > 0.5) : clamp((into - 0.12) / 0.76); if (t <= 0) first = old; else if (t < 1) { first = old; second = fresh; } } }
    // Without motion there is nothing to draw until the page moves.
    if (still) { const key = [first.id, w, h, sections.filter(s => s.scene).length, since > 90, first.scene?.live ? scroll : 0].join(); if (key === drawn) return; drawn = key; }
    if (fresh.join === "keep" && first === fresh && was === old) { [one, kept] = [kept, one]; holding = true; } else if (fresh.join !== "keep" && !(sections[current + 1]?.join === "keep")) holding = false; was = first;
    const draw = (s: typeof fresh, on: typeof one, mips: boolean) => { if (!s.scene) return false; const m = moment(sections.indexOf(s)); on.resize(w, h); paint(s.scene.frame(m), on, time, width, height, mips); last = { scene: s.scene, moment: m }; return true; };
    const ready = draw(first, one, !!second), both = second && draw(second, two, true);
    if (!ready) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); join.use();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, one.picture); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, both ? two.picture : one.picture); gl.uniform1i(join.at("before"), 0); gl.uniform1i(join.at("after"), 1);
    gl.uniform3f(join.at("step_"), both ? t : 0, Math.max(40, Math.min(96, Math.round(Math.max(width, height) / 18 / 8) * 8)), 0); gl.uniform2fv(join.at("way"), typeof fresh.join === "string" ? [0, 1] : fresh.join); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const lost = (event: Event) => { event.preventDefault(); stop(); };
  canvas.addEventListener("webglcontextlost", lost);
  const stop = () => { gone = true; cancelAnimationFrame(frame); watch.disconnect(); removeEventListener("pointermove", move); root.removeEventListener("pointerleave", leave); removeEventListener("click", tap); canvas.removeEventListener("webglcontextlost", lost); root.classList.remove("stage", "calm", "arrived"); };
  root.classList.add("stage"); root.classList.toggle("calm", still); measure();
  // The page has just become longer: a link to a chapter has to find its place again.
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }); frame = requestAnimationFrame(loop); void rest;
  return { stop, enter: skip => { since = skip || still ? 99 : 0; if (skip || still) root.classList.add("arrived"); else setTimeout(() => root.classList.add("arrived"), 2300); } };
}
