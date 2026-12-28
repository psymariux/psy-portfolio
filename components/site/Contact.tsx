import ContactForm from "./ContactForm";
import { Face } from "./Marks";

export default function Contact() {
  return <section className="contact" id="contact" aria-labelledby="contact-title">
    <h2 id="contact-title"><span className="visually-hidden">Write to me</span><span className="turn" data-box="turn" aria-hidden="true">Your turn.</span></h2>
    <p className="invite">Every world starts with one block. Place it here: I read every letter myself, over your shoulder.</p>
    <div className="paper" data-box="paper" data-paper><div className="stamp" aria-hidden="true"><Face /></div><ContactForm /></div>
  </section>;
}
