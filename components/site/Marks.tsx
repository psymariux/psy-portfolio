import Image from "next/image";

/** The front of his head, pixel by pixel. A picture and not inline shapes: extensions that darken pages repaint those. */
export function Face({ className }: { className?: string }) { return <Image className={["face-mark", className].filter(Boolean).join(" ")} src="/brand/psymariux-face.svg" alt="" width={64} height={64} unoptimized />; }
/** The official marks, unchanged. */
export function Mark({ name, size = 28 }: { name: "lodatium-mark" | "psytify-mark" | "github-mark-white" | "github-mark-black"; size?: number }) { return <Image src={`/brand/${name}.svg`} alt="" width={size} height={size} unoptimized />; }
/** The mascot of PsyStream is its logo. */
export function Mascot() { return <Image className="mascot" src="/brand/psystream-small.webp" alt="" width={27} height={36} unoptimized />; }
export function Weeks() { return <svg viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true">{[[0, 9, .35], [3, 6, .6], [3, 9, .45], [6, 3, .8], [6, 6, .6], [6, 9, 1], [9, 0, 1], [9, 3, .8], [9, 6, 1], [9, 9, .6]].map(([x, y, o]) => <path key={`${x}${y}`} fill={y ? "#269dff" : "#f7c532"} opacity={o} d={`M${x + 1} ${y + 1}h2v2h-2z`} />)}</svg>; }
export function Letter() { return <svg viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 3h12v1H1zM1 4h1v6H1zM12 4h1v6h-1zM1 10h12v1H1zM2 5h1v1H2zM3 6h1v1H3zM4 7h2v1H4zM6 8h2v1H6zM8 7h2v1H8zM10 6h1v1h-1zM11 5h1v1h-1z" /></svg>; }
