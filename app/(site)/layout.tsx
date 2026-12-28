import type { Metadata, Viewport } from "next";
import { mono, sans } from "@/components/site/fonts";
import "./site.css";

const description = "Rust developer. I build servers, native apps and web platforms: Lodatium, PsyStream and Psytify.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.psymariux.dev"),
  title: "PsyMariux, Rust developer",
  description,
  // The colours are the ones of his skin: Dark Reader would turn his face inside out.
  other: { "darkreader-lock": "true" },
  openGraph: { title: "PsyMariux, Rust developer", description, type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#269dff", colorScheme: "only light", viewportFit: "cover" };

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning><body>{children}</body></html>;
}
