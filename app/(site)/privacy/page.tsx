import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/site/Footer";
import { Face, Letter } from "@/components/site/Marks";
import { contactEmail, controllerName } from "@/config/portfolio";

export const metadata: Metadata = { title: "Privacy | PsyMariux", description: "What this site does with your data: no cookies, no trackers, and a letter that is only used to answer you." };

/** Everything here describes what the code really does. Change it together with the contact route or the hosting. */
export default function Privacy() {
  return <>
    <header className="bar still"><Link className="brand" href="/"><Face />PsyMariux</Link><nav aria-label="Main"><Link className="slot write" href="/#contact"><Letter /><span>Write to me</span></Link></nav></header>
    <main className="notice"><div className="sheet">
      <h1>Privacy</h1>
      <p className="short">This site sets no cookies and has no trackers, no ads and no statistics. That is why there is no banner. If you write to me, I use your letter to answer you, and for nothing else.</p>

      <h2>Who is responsible</h2>
      <p>{controllerName}, the developer this site is about. Write to <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.</p>

      <h2>When you visit</h2>
      <p>The site is hosted by Vercel Inc. (USA). To deliver the pages and protect them from abuse, Vercel processes technical data such as your IP address, your browser and the page you asked for. The legal basis is my legitimate interest in a site that works and is safe (GDPR, article 6(1)(f)). I do not combine these data with anything.</p>
      <p>Fonts, pictures and scripts come from this site. My GitHub figures are fetched by the server, so your browser contacts GitHub only if you follow a link.</p>

      <h2>When you write to me</h2>
      <ul>
        <li>What: your name, your email address, the topic and your message.</li>
        <li>Why: to read your letter and answer it. The legal basis is article 6(1)(b), steps taken at your request before a contract, when you write about work, and article 6(1)(f), my interest in answering the people who write to me, in every other case.</li>
        <li>Where it goes: Resend (USA) sends it as an email to my address, Cloudflare passes it on to my mailbox. Nobody else gets it.</li>
        <li>How long: I delete a letter when the conversation is over, and in any case after twelve months.</li>
        <li>Against spam the server keeps your IP address in memory for about one minute and never writes it down.</li>
      </ul>
      <p>You are free not to fill in the form. Without an email address I cannot answer.</p>

      <h2>Outside the European Union</h2>
      <p>Vercel, Resend and Cloudflare may process data in the United States. <a href="https://vercel.com/legal/privacy-notice">Vercel</a> and <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> state that they follow the EU-U.S. Data Privacy Framework; <a href="https://resend.com/legal/dpa">Resend</a> relies on the standard contractual clauses.</p>

      <h2>Your rights</h2>
      <p>You can ask me for access to your data, to correct or delete them, to limit or object to their use, and to receive a copy you can take elsewhere. I make no automated decisions and build no profiles. If you think something is wrong you can complain to your data protection authority; in Italy that is the <a href="https://www.garanteprivacy.it">Garante per la protezione dei dati personali</a>.</p>

      <p className="fine">Last changed on 28 December 2026.</p>
    </div></main>
    <Footer />
  </>;
}
