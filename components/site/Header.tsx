import { Face, Letter, Mark, Weeks } from "./Marks";

/** His name, and the chapters in a row like the tools at the bottom of the game. Motion.tsx marks the current one. */
export default function Header() {
  return <header className="bar">
    <span className="band" aria-hidden="true"><i /><i /><i /></span>
    <a className="brand" href="#top"><Face />PsyMariux</a>
    <nav aria-label="Main">
      <a className="slot" href="#lodatium"><Mark name="lodatium-mark" /><span>Lodatium</span></a>
      <a className="slot" href="#psystream"><Mark name="psystream-mark" /><span>PsyStream</span></a>
      <a className="slot" href="#psytify"><Mark name="psytify-mark" /><span>Psytify</span></a>
      <a className="slot" href="#github"><Weeks /><span>My year</span></a>
      <a className="slot write" href="#contact"><Letter /><span>Write to me</span></a>
    </nav>
  </header>;
}
