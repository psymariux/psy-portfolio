import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { mono, sans } from "@/components/site/fonts";
import { Face } from "@/components/site/Marks";
import "./(site)/site.css";

export const metadata: Metadata = { title: "Page not found | PsyMariux", other: { "darkreader-lock": "true" } };
export const viewport: Viewport = { themeColor: "#269dff", colorScheme: "only light" };
export default function GlobalNotFound() {
  return <html lang="en" className={`${sans.variable} ${mono.variable}`}><body><main className="lost"><Face /><h1 className="big">You fell out of the world.</h1><p><Link className="button" data-quiet href="/">Respawn at home</Link></p></main></body></html>;
}
