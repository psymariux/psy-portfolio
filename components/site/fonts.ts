import localFont from "next/font/local";

export const sans = localFont({ src: "../../node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2", weight: "400 900", variable: "--font-sans", display: "swap" });
export const mono = localFont({ src: "../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2", weight: "100 900", variable: "--font-mono", display: "swap", adjustFontFallback: false, fallback: ["monospace"] });
