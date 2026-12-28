const lines: [text: string, beat: string, side: string][] = [["I write it.", "0.04 0.25", "left"], ["I ship it.", "0.3 0.47", "right"], ["I keep it running.", "0.52 0.68", "left"], ["And I’m open to work.", "0.78 1.3", "middle"]];

/** Four sentences on the way down. */
export default function About() {
  return <section className="chapter about" id="about" aria-label="About me"><div className="view" data-view>
    {lines.map(([text, beat, side]) => <p key={text} className="shout" data-beat={beat} data-side={side}>{text}</p>)}
  </div></section>;
}
