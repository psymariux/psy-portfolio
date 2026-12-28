import { githubProfileUrl } from "@/config/portfolio";
import { Mark } from "./Marks";
import Splash from "./Splash";

export default function Hero() {
  return <section className="hero" id="top"><div className="view" data-view>
    <h1>PsyMariux<span className="visually-hidden">, software developer</span></h1>
    <div className="face-place" data-box="face" aria-hidden="true" />
    <Splash />
    <div className="pitch" data-box="pitch">
      <p className="big">If it lags,<br />I rewrite it.</p>
      <p className="lead">Rust developer. I build servers, native apps and the platforms they run on.</p>
      <p className="actions"><a className="button" href="#contact">Write to me</a><a className="button" data-quiet href={githubProfileUrl}><Mark name="github-mark-black" size={22} />GitHub</a></p>
    </div>
  </div></section>;
}
