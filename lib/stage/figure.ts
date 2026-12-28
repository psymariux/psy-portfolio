import { skinFaces } from "../skin-uv.ts";
import { mix, multiply, place, type M4, type V3 } from "./math.ts";

/** PsyMariux himself: the six boxes of a Minecraft skin, one unit per skin pixel, feet on y = 0, looking towards +z. */
const boxes: { at: V3; size: V3; from: [number, number]; pivot: V3 }[] = [
  { at: [-4, 24, -4], size: [8, 8, 8], from: [0, 0], pivot: [0, 24, 0] },
  { at: [-4, 12, -2], size: [8, 12, 4], from: [16, 16], pivot: [0, 12, 0] },
  { at: [-8, 12, -2], size: [4, 12, 4], from: [40, 16], pivot: [-5.5, 22, 0] },
  { at: [4, 12, -2], size: [4, 12, 4], from: [32, 48], pivot: [5.5, 22, 0] },
  { at: [-4, 0, -2], size: [4, 12, 4], from: [0, 16], pivot: [-2, 12, 0] },
  { at: [0, 0, -2], size: [4, 12, 4], from: [16, 48], pivot: [2, 12, 0] },
];
export const HEAD = 0, BODY = 1, RIGHT = 2, LEFT = 3, RIGHT_LEG = 4, LEFT_LEG = 5;

/** Nine numbers per corner: place, normal, skin pixel, bone. */
export function skinMesh() {
  const out: number[] = [];
  boxes.forEach(({ at: [x, y, z], size: [w, h, d], from, pivot }, bone) => {
    const X = x + w, Y = y + h, Z = z + d, areas = skinFaces(from[0], from[1], w, h, d);
    // Corners as the texture shows them: top left, top right, bottom right, bottom left.
    const faces: [V3, V3[]][] = [
      [[1, 0, 0], [[X, Y, Z], [X, Y, z], [X, y, z], [X, y, Z]]], [[-1, 0, 0], [[x, Y, z], [x, Y, Z], [x, y, Z], [x, y, z]]],
      [[0, 1, 0], [[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]]], [[0, -1, 0], [[x, y, Z], [X, y, Z], [X, y, z], [x, y, z]]],
      [[0, 0, 1], [[x, Y, Z], [X, Y, Z], [X, y, Z], [x, y, Z]]], [[0, 0, -1], [[X, Y, z], [x, Y, z], [x, y, z], [X, y, z]]],
    ];
    faces.forEach(([normal, corners], i) => {
      const [u, v, wide, high] = areas[i], pixel = [[u, v], [u + wide, v], [u + wide, v + high], [u, v + high]];
      for (const k of [0, 3, 2, 0, 2, 1]) out.push(corners[k][0] - pivot[0], corners[k][1] - pivot[1], corners[k][2] - pivot[2], ...normal, pixel[k][0], pixel[k][1], bone);
    });
  });
  return new Float32Array(out);
}

/** Angles in radians: [forward, turn, sideways]. Raising an arm to the front is negative. */
export type Pose = { body: V3; head: V3; right: V3; left: V3; rightLeg: V3; leftLeg: V3; /** Bend of the trunk at the hips. */ bow: number };
export const stand: Pose = { body: [0, 0, 0], head: [0, 0, 0], right: [0, 0, -0.06], left: [0, 0, 0.06], rightLeg: [0, 0, 0], leftLeg: [0, 0, 0], bow: 0 };
export const pose = (some: Partial<Pose>): Pose => ({ ...stand, ...some });
export function mixPose(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a; if (t >= 1) return b;
  const v = (x: V3, y: V3): V3 => [mix(x[0], y[0], t), mix(x[1], y[1], t), mix(x[2], y[2], t)];
  return { body: v(a.body, b.body), head: v(a.head, b.head), right: v(a.right, b.right), left: v(a.left, b.left), rightLeg: v(a.rightLeg, b.rightLeg), leftLeg: v(a.leftLeg, b.leftLeg), bow: mix(a.bow, b.bow, t) };
}

/** `root` carries the whole figure; it turns around its hips. Returns six matrices in one list. */
export function bones(root: M4, p: Pose, out = new Float32Array(96)) {
  const hips = multiply(root, place([0, 12, 0], p.body)), trunk = multiply(hips, place([0, 0, 0], [p.bow, 0, 0]));
  const put = (bone: number, base: M4, turn: V3) => { const [x, y, z] = boxes[bone].pivot; out.set(multiply(base, place([x, y - 12, z], turn)), bone * 16); };
  put(HEAD, trunk, p.head); put(BODY, trunk, [0, 0, 0]); put(RIGHT, trunk, p.right); put(LEFT, trunk, p.left); put(RIGHT_LEG, hips, p.rightLeg); put(LEFT_LEG, hips, p.leftLeg);
  return out;
}
export const bone = (all: Float32Array, i: number) => all.subarray(i * 16, i * 16 + 16);
