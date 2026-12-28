"use client";

import { useEffect, useState } from "react";

const lines = ["Also try scrolling!", "Zero Electron!", "Memory safe!", "Rust inside!", "56 ms to start!", "Seven languages, one server!", "Click me again!"];

/** The yellow line of the title screen. It changes whenever he jumps. */
export default function Splash() {
  const [line, setLine] = useState(0);
  useEffect(() => { const next = () => setLine(l => (l + 1) % lines.length); addEventListener("splash", next); return () => removeEventListener("splash", next); }, []);
  return <p className="splash" data-pin="splash" aria-hidden="true"><span key={line}>{lines[line]}</span></p>;
}
