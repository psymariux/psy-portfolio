import type { ReactNode } from "react";

/** The text of a project. It goes as soon as its chapter does, or it would slide over the name in the picture. */
function Plate({ beat, catchy, lead, made, links }: { beat: string; catchy: ReactNode; lead: string; made: string; links: ReactNode }) {
  return <div className="plate" data-beat={beat}><p className="catchy">{catchy}</p><p className="lead">{lead}</p><p className="made">{made}</p><p className="actions">{links}</p></div>;
}
const stations: [pin: string, name: string, made: string][] = [["website", "Website", "Astro, React"], ["api", "API", "Rust, Axum"], ["data", "Data", "PostgreSQL, Redis"], ["video", "Video", "FFmpeg on the GPU"], ["rooms", "Rooms", "Friends watch in sync"]];

export default function Projects({ release }: { release: { name: string; url: string } | null }) {
  return <>
    <section className="chapter lodatium" id="lodatium" aria-labelledby="lodatium-title"><div className="view" data-view>
      <h2 id="lodatium-title">Lodatium</h2><div className="title" data-box="title" aria-hidden="true" />
      <p className="console" data-beat="0.3 0.62"><b>INFO</b> Started server; took 56ms</p>
      <Plate beat="0.62 1.03" catchy="Up before you blink." lead="A Minecraft server that spreads one world over all your CPU cores and starts in 56 ms on my PC. Plugins live in their own sandbox and speak seven languages."
        made="Rust, Tokio, WebAssembly. Pre-release, started from the open-source Pumpkin project."
        links={<><a className="button" href="https://github.com/psymariux/Lodatium">Source code</a><a className="button" data-line href="https://psymariux.github.io/lodatium-book/">Plugin book</a></>} />
    </div></section>
    <section className="chapter psystream" id="psystream" aria-labelledby="psystream-title"><div className="view" data-view>
      <h2 id="psystream-title">PsyStream</h2><div className="title" data-box="title" aria-hidden="true" />
      <p className="subtitle" data-beat="0.04 0.155">You press play.</p>
      <p className="subtitle" data-beat="0.315 0.44">I built everything behind it.</p>
      <ul className="stations">{stations.map(([pin, name, made]) => <li key={pin} className="tag" data-pin={pin}><span><b>{name}</b> {made}</span></li>)}</ul>
      <Plate beat="0.9 1.03" catchy={<>70,000 lines of Rust.<br />One developer.</>} lead="A streaming platform I designed and built on my own: website, API, video pipeline and the servers underneath."
        made="The source is private. I’m happy to walk you through it."
        links={<a className="button" href="#contact">Ask me how it works</a>} />
    </div></section>
    <section className="chapter psytify" id="psytify" aria-labelledby="psytify-title"><div className="view" data-view>
      <h2 id="psytify-title">Psytify</h2><div className="title" data-box="title" aria-hidden="true" />
      <Plate beat="0.36 1.03" catchy="Not a browser wearing headphones." lead="A real music player for Linux, Windows and Android. On the desktop your albums are records on a table, your Spotify playlists come along, and up to eight friends share one queue."
        made="Rust and GPUI on the desktop, Kotlin and Jetpack Compose on Android."
        links={<>{release && <a className="button" href={release.url}>Download {release.name.replace(/^Psytify\s*/i, "")}</a>}<a className="button" data-line href="https://github.com/psymariux/Psytify">Source</a></>} />
    </div></section>
  </>;
}
