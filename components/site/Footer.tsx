import Link from "next/link";
import { contactEmail, githubProfileUrl } from "@/config/portfolio";
import { Mark } from "./Marks";

export default function Footer() {
  return <footer className="foot">
    <p className="foot-links"><a href={githubProfileUrl}><Mark name="github-mark-white" size={22} />GitHub</a><Link href="/privacy">Privacy</Link><a href={`mailto:${contactEmail}`}>{contactEmail}</a></p>
    <p>No cookies and no trackers on this page.</p>
    <p className="fine">Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft. GitHub and its logo are trademarks of GitHub, Inc. The worlds on this site are drawn in code, block by block.</p>
  </footer>;
}
