"use client";

import { useEffect, useRef } from "react";
import type { Facts } from "@/lib/stage/chapters";
import type { Stage as Engine } from "@/lib/stage/stage";

/** His face, row by row: one letter per pixel of the skin. */
const face = ["gggwwrrr", "aaaaaaaa", "akpaapka", "aaaaaaaa", "aaakkaaa", "aaakkaaa", "aaaaaaaa", "aaaaaaaa"].join("");
const order = [...face].map((_, i) => i).sort((a, b) => ((a * 37 + 11) % 64) - ((b * 37 + 11) % 64));

/** The stage behind the text, and the face that fills in while it loads. Without WebGL the text stands on its own. */
export default function Stage({ facts }: { facts: Facts }) {
  const canvas = useRef<HTMLCanvasElement>(null), map = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement, cells = [...map.current?.children ?? []] as HTMLElement[];
    let engine: Engine | null = null, gone = false, frame = 0, real = 0, shown = 0, settled = false, before = performance.now();
    // The face shows what has really arrived, only never faster than the eye can follow.
    const paint = (now: number) => {
      const dt = Math.min(0.05, (now - before) / 1000); before = now; shown = Math.min(settled ? 1 : real * 0.97, shown + dt / 0.9);
      const ready = Math.floor(shown * 64 + 0.001); order.forEach((cell, i) => { if (i < ready) cells[cell]?.setAttribute("data-on", ""); });
      if (shown < 1) { frame = requestAnimationFrame(paint); return; }
      setTimeout(() => { if (gone) return; root.classList.remove("loading"); if (engine) engine.enter(scrollY > 40 || location.hash.length > 1); else root.classList.add("arrived"); }, 260);
    };
    root.classList.add("loading"); frame = requestAnimationFrame(paint);
    void Promise.all([import("@/lib/stage/stage"), import("@/lib/stage/chapters")]).then(async ([{ startStage }, { chapters }]) => {
      real = 0.3; if (gone || !canvas.current) return;
      engine = await startStage({ canvas: canvas.current, chapters, facts, skin: "/brand/psymariux-skin.png", step: share => { real = 0.3 + share * 0.7; } });
      if (gone) engine?.stop();
    }).catch(error => console.warn("The stage could not be built.", error)).finally(() => { settled = true; });
    return () => { gone = true; cancelAnimationFrame(frame); engine?.stop(); root.classList.remove("loading"); };
  }, [facts]);
  return <>
    <canvas ref={canvas} className="stage-canvas" aria-hidden="true" />
    <div className="loader" role="status" aria-label="Loading"><div className="face" ref={map} aria-hidden="true">{[...face].map((pixel, i) => <i key={i} data-paint={pixel} />)}</div></div>
  </>;
}
