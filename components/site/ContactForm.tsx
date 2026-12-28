"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { contactEmail } from "@/config/portfolio";
import { letter } from "@/lib/contact";

type State = { kind: "idle" | "sending" | "sent" } | { kind: "offline"; mail: string } | { kind: "error"; message: string };
const topics = ["a job", "a server", "an app", "a website", "a strange idea"];

/** A letter with gaps to fill in. Sending it sets `data-sent` on the page; the stage does the rest. */
export default function ContactForm() {
  const [state, setState] = useState<State>({ kind: "idle" });
  /** The sheet keeps its size while the letter is away, so that the page does not jump. */
  const mark = (sent: boolean) => { const sheet = document.querySelector<HTMLElement>(".paper"); if (sheet) sheet.style.minHeight = sent ? `${sheet.offsetHeight}px` : ""; document.documentElement.toggleAttribute("data-sent", sent); };
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, { topic, message, ...rest } = Object.fromEntries(new FormData(form)) as Record<string, string>; const whole = { name: rest.name, email: rest.email, website: rest.website, message: `About ${topic}.\n\n${message}` }; setState({ kind: "sending" });
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(whole) });
      if (response.status === 503) { const { subject, text } = letter(whole); return setState({ kind: "offline", mail: `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` }); }
      const result = await response.json() as { success: boolean; message?: string };
      if (!result.success) throw new Error(result.message);
      form.reset(); mark(true); setState({ kind: "sent" });
    } catch (error) { setState({ kind: "error", message: error instanceof Error && error.message && !(error instanceof TypeError || error instanceof SyntaxError) ? error.message : "Your letter did not leave. Check your connection and try again." }); }
  }
  if (state.kind === "sent") return <div className="sent" role="status"><p className="big">It’s on its way.</p><p>I’ll answer by email.</p><button type="button" className="button" data-quiet onClick={() => { mark(false); setState({ kind: "idle" }); }}>Write another one</button></div>;
  return <form className="letter" onSubmit={send}>
    <p className="hello">Hi PsyMariux,</p>
    <p><label>my name is <input name="name" required maxLength={100} autoComplete="name" placeholder="your name" /></label></p>
    <fieldset><legend>and I’m writing to you about</legend>{topics.map((topic, i) => <label key={topic} className="chip"><input type="radio" name="topic" value={topic} defaultChecked={i === 0} /><span>{topic}</span></label>)}</fieldset>
    <p><label><span className="visually-hidden">Your message</span><textarea name="message" required minLength={10} maxLength={1700} rows={4} placeholder="Tell me what you want to build, or what lags." /></label></p>
    <p><label>Write back to <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" /></label></p>
    <label className="trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
    <div className="post"><button className="button" disabled={state.kind === "sending"}>{state.kind === "sending" ? "Sending…" : "Send the letter"}</button>
      <p className="fine">Your letter reaches me by email and I use it only to answer you. <Link href="/privacy">Privacy</Link></p></div>
    <p className="status" role="status" data-kind={state.kind}>{state.kind === "error" && state.message}{state.kind === "offline" && <>The letterbox is closed right now. <a href={state.mail}>Send this letter from your own mail</a>, it is already written.</>}</p>
  </form>;
}
