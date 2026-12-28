import { STRIDE, type Lamp } from "./voxels.ts";
import type { Kit, Model } from "./kit.ts";

export type Pack<Extra = object> = { models: Record<string, Model & { lamps: Lamp[] }>; map: Uint8Array } & Extra;
/** Opens a model file made by scripts/stage.ts. */
export async function unpack<Extra>(kit: Kit, url: string): Promise<Pack<Extra>> {
  const response = await fetch(url); if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
  const whole = new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), size = new DataView(whole.buffer).getUint32(0, true);
  const { models: list, map, ...extra } = JSON.parse(new TextDecoder().decode(whole.subarray(4, 4 + size))) as { models: { id: string; count: number; lamps: number[][] }[]; map: number } & Extra;
  let at = 4 + size; const models: Pack["models"] = {};
  for (const { id, count, lamps } of list) {
    const sides = new Uint8Array(count * STRIDE); for (let c = 0; c < STRIDE; c++) for (let i = 0; i < count; i++) sides[i * STRIDE + c] = whole[at + c * count + i];
    at += count * STRIDE; const found = lamps.map(([x, y, z, reach, wide]): Lamp => ({ at: [x, y, z], reach, size: wide })); models[id] = { ...kit.model({ sides, count, lamps: found }), lamps: found };
  }
  return { ...(extra as Extra), models, map: whole.slice(at, at + map) };
}
