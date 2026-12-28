import { bones, mixPose, pose } from "../figure.ts";
import { add, arch, camera, clamp, ease, frame, glide, hex, keys, mix, mix3, place, random, scale, span, TAU, through, unit, type V3 } from "../math.ts";
import type { Light, Picture, Sky } from "../kit.ts";
import type { SceneMaker } from "../stage.ts";
import { unpack } from "../pack.ts";
import { blinker, WHITE } from "./hero.ts";
import { makeTitle } from "./title.ts";

const night = { zenith: hex("#040818"), horizon: hex("#1a2f6b"), ground: hex("#081029"), halo: hex("#3b57a8"), deep: hex("#071233"), shallow: hex("#16407a"), above: [0.15, 0.21, 0.42] as V3, below: [0.07, 0.1, 0.22] as V3, tint: [0.2, 0.29, 0.52] as V3 };
const dawn = { zenith: hex("#2f66e0"), horizon: hex("#ffc05c"), ground: hex("#e08a4a"), halo: hex("#fff3c0"), deep: hex("#2a4f9c"), shallow: hex("#7fb4d8"), above: [0.46, 0.5, 0.74] as V3, below: [0.44, 0.36, 0.4] as V3, tint: [1.15, 0.74, 0.32] as V3 };
const early = { zenith: hex("#16267e"), horizon: hex("#f58a78"), ground: hex("#7d4a86"), halo: hex("#ffd9a0"), deep: hex("#1b2c78"), shallow: hex("#7a7cc0"), above: [0.32, 0.34, 0.62] as V3, below: [0.3, 0.22, 0.34] as V3, tint: [1.05, 0.5, 0.3] as V3 };
const day = { zenith: hex("#1a8cf8"), horizon: hex("#a9deff"), ground: hex("#7cc4f5"), halo: hex("#ffffff"), deep: hex("#1470c4"), shallow: hex("#4fd0ea"), above: [0.72, 0.79, 0.9] as V3, below: [0.5, 0.57, 0.67] as V3, tint: [0.74, 0.66, 0.5] as V3 };
type Hour = typeof night;
const blendHour = (a: Hour, b: Hour, t: number): Hour => Object.fromEntries(Object.keys(a).map(k => [k, mix3(a[k as keyof Hour], b[k as keyof Hour], t)])) as Hour;

export const lodatium: SceneMaker = async (kit, gl) => {
  const [pack, rays, face] = await Promise.all([unpack<{ smoke: V3[]; span: number }>(kit, "/stage/kingdom.bin"), kit.image("/brand/lodatium-rays.svg", [768, 768]), kit.image("/brand/lodatium-face.svg", [768, 768])]);
  const { land, sails, ship, boat } = pack.models, shore = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, shore); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, pack.span, pack.span, 0, gl.RED, gl.UNSIGNED_BYTE, pack.map); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const halos = kit.lights(land.lamps.filter(l => l.size).flatMap(l => [...l.at, 1.3 + (l.size ?? 0) * 0.9, 1, 0.66, 0.28, 0.5])), title = makeTitle(kit, "Lodatium", { paint: "#ffffff", mark: "#f7c532", leave: "o" }), loose = kit.batch(700), joints = new Float32Array(96), blink = blinker(9), dice = random(4);
  const clouds = Array.from({ length: 13 }, (_, i) => ({ x: (dice() - 0.5) * 330, y: 44 + dice() * 34, z: -70 - dice() * 120, w: 16 + dice() * 26, d: 8 + dice() * 12, s: 0.5 + dice(), i }));
  const gulls = Array.from({ length: 7 }, () => ({ r: 34 + dice() * 26, y: 34 + dice() * 22, s: 0.09 + dice() * 0.07, a: dice() * TAU }));

  return {
    still: 0.7,
    frame(m): Picture {
      const p = m.p, time = m.time, rise = span(p, 0.15, 0.56), light01 = clamp(rise * 2), h = rise < 0.25 ? blendHour(night, early, rise * 4) : rise < 0.55 ? blendHour(early, dawn, (rise - 0.25) / 0.3) : blendHour(dawn, day, ease((rise - 0.55) / 0.45)), dark = 1 - glide(p, 0.2, 0.42);
      const aside = m.tall ? 0 : glide(p, 0.56, 0.74), area: [number, number, number, number] = m.tall ? [0, 0.21 * m.safe, 1, 0.74 * m.safe] : [0.03 - aside * 0.05, 0.312 * m.safe, 0.97 - aside * (0.19 + Math.max(0, 1.6 - m.aspect) * 0.4), 0.985 * m.safe];
      const wide = frame({ target: [0, 21, 6], yaw: keys(p, [-1, -0.9], [0, -0.42], [0.5, -0.16], [1, 0.3]) + m.pointer.x * 0.06 * m.pointer.on, pitch: keys(p, [-1, 0.9], [0, 0.17], [0.45, 0.1], [1, 0.2]), box: m.tall ? [66, 84] : [112, 76], area, fov: 0.5 }, m.aspect);
      const cam = camera(wide, m.aspect, 0.02, 9), formed = glide(p, -0.75, 0.02);

      // The moon lights the night; then the sun he lifts from the sea takes over.
      const moon = 1 - glide(p, 0.12, 0.24), sun = glide(p, 0.24, 0.4), a = mix(-2.5, -0.75, ease(span(p, 0.24, 0.75))), up = mix(0.1, 0.92, ease(span(p, 0.24, 0.8))), toSun = sun > 0 ? unit([Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)]) : unit([0.45, 0.6, 0.5]);
      const light: Light = { sun: toSun, strength: sun > 0 ? sun : moon, tint: sun > 0 ? h.tint : night.tint, above: h.above, below: h.below, fog: h.horizon, density: 0.0019, night: dark, lamps: dark * (0.94 + 0.06 * Math.sin(time * 7)), centre: [0, 18, 0], reach: 62 };

      // The giant beside his kingdom.
      const k = m.tall ? 1.55 : 1.3, giant: V3 = m.tall ? [-15, -14, -40] : [-29, -12, -33], lift = glide(p, 0.17, 0.33), throwing = arch(p, 0.33, 0.44);
      const bent = pose({ bow: 1.0, right: [-1.5, 0, 0.12], left: [-1.5, 0, -0.12], head: [-0.5, 0, 0] }), holding = pose({ right: [-2.95, 0, 0.16], left: [-2.95, 0, -0.16], head: [-0.25, 0, 0] }), rest = pose({ right: [-0.1, 0, -0.1], left: [-2.6 - Math.sin(time * 6) * 0.22, 0, 0.3 + Math.sin(time * 6) * 0.25], head: [0, Math.sin(time * 0.5) * 0.2, 0.05] });
      const now = p < 0.36 ? mixPose(bent, holding, lift) : mixPose(holding, rest, glide(p, 0.44, 0.54)); bones(place(add(giant, [0, throwing * 5 - (1 - glide(p, -0.2, 0.05)) * 30, 0]), [0, 0.42, 0], k), now, joints);

      const name = title(m, glide(p, -0.18, 0.1), 0, { tint: mix3([0.2, 0.26, 0.44], [0.62, 0.6, 0.55], light01), above: mix3([0.4, 0.5, 0.82], [0.86, 0.9, 0.96], light01), below: mix3([0.16, 0.22, 0.44], [0.4, 0.5, 0.66], light01) });
      const draws = [kit.faces(land, place([0, 0, 0]), { build: [formed, 26, 1.4], alight: mix(0.14, 1, dark) })], hands: V3 = add(giant, [0, mix(5, 41, lift) * k, mix(12, 5, lift) * k]);
      const size0 = 9.5, hole = name.hole, far = 150, ray = hole ? through(cam, hole.x, hole.y, m.width, m.height) : ([0, 1, 0] as V3), deep = far * (ray[0] * cam.forward[0] + ray[1] * cam.forward[1] + ray[2] * cam.forward[2]);
      const home = add(cam.eye, scale(ray, far)), size1 = hole ? hole.size * 0.66 / m.height * 2 * Math.tan(cam.fov / 2) * deep : 8, fly = ease(span(p, 0.36, 0.52)), where = mix3(hands, home, fly); where[1] += arch(p, 0.36, 0.52) * 9;
      const size = mix(size0, size1, fly), turn: V3 = [-cam.pitch * fly, mix(0.42, cam.yaw, fly), 0];
      draws.push(kit.logo(rays, place(where, [turn[0], turn[1], time * 0.12]), { half: size, own: 0.92, cast: false, edge: hex("#e08a1c") }), kit.logo(face, place(add(where, scale([Math.sin(turn[1]), 0, Math.cos(turn[1])], size * 0.13)), turn), { half: size, own: 0.92, cast: false, edge: hex("#e08a1c"), shine: (time * 0.35) % 3 - 0.4 }));
      draws.push(kit.figure(joints, { blink: blink(time), rim: mix3([0.05, 0.09, 0.2], [0.5, 0.3, 0.1], arch(p, 0.2, 0.6)) }));
      draws.push(kit.faces(sails, place([37.5, 14.7, 10.4], [0, 0, time * 0.55]), { build: [formed, 0, 1] }), kit.faces(ship, place([-29, Math.sin(time * 0.9) * 0.25, 43], [Math.sin(time * 0.7) * 0.03, 0.35, Math.sin(time * 0.8) * 0.02]), { build: [formed, 10, 1], alight: mix(0.2, 1, dark) }));
      for (const [x, z, y] of [[7, 41, 0.4], [-6, 40, 2.1], [22, 30, 1.2], [-34, 27, 0.7]]) draws.push(kit.faces(boat, place([x, 0.15 + Math.sin(time * 1.3 + x) * 0.12, z], [0, y, Math.sin(time + z) * 0.05]), { build: [formed, 0, 1] }));

      loose.clear(); const pale = mix3([0.2, 0.26, 0.46], mix3([1, 0.86, 0.78], WHITE, clamp(rise * 2 - 1)), light01);
      for (const c of clouds) { const x = ((c.x + time * c.s * 1.3 + 200) % 400) - 200; loose.add([x, c.y, c.z], [c.w, 3, c.d], pale, 0.7); loose.add([x + c.w * 0.18, c.y + 2.4, c.z], [c.w * 0.5, 2.6, c.d * 0.7], pale, 0.7); }
      pack.smoke.forEach((s, i) => { for (let j = 0; j < 4; j++) { const t = (time * 0.16 + j / 4 + i * 0.37) % 1, q = (0.4 + t * 1.1) * formed; loose.add([s[0] + t * t * 4, s[1] + t * 7, s[2]], [q, q, q], mix3(pale, [0.75, 0.78, 0.84], 0.4), 0.3, [0, t * 2, 0]); } });
      if (dark < 0.5) for (const g of gulls) { const q = g.a + time * g.s, x = Math.sin(q) * g.r, z = Math.cos(q) * g.r, flap = Math.sin(time * 9 + g.a * 5) * 0.5; for (const s of [-1, 1]) loose.add([x + Math.sin(q + Math.PI / 2) * 0 + s * 0.7 * Math.cos(-q), g.y + Math.abs(flap) * 0.4, z + s * 0.7 * Math.sin(q) * -1], [1.5, 0.16, 0.5], WHITE, 0.4, [0, q, s * flap]); }
      draws.push(kit.cubes(loose, place([0, 0, 0]), { cast: false }));

      const sky: Sky = { zenith: h.zenith, horizon: h.horizon, ground: h.ground, halo: h.halo, blaze: unit(add(where, scale(cam.eye, -1))), power: sun * mix(0.9, 0.35, clamp(rise * 2 - 1)), stars: dark };
      draws.push(kit.water(shore, m.mirror, { field: [0, 0, 0, 520], span: pack.span, deep: h.deep, shallow: h.shallow, sheen: mix3(h.horizon, h.zenith, 0.35) }), kit.glow(halos, cam, place([0, 0, 0]), dark * formed));
      return { camera: cam, light, sky, draws, mirror: 0, front: name.front };
    },
  };
};
