# Product

<!-- impeccable:product-schema 1 -->

## Platform
web

## Stack
Next.js App Router, TypeScript, plain CSS and a small WebGL 2 engine without libraries.

## Users
People who may hire PsyMariux or commission work: recruiters, team leads, clients. They arrive with little time, on a phone as often as on a desktop.

## Product Purpose
The professional portfolio of PsyMariux. It shows three real projects (Lodatium, PsyStream, Psytify), says what PsyMariux can build, and leads to one action: writing a message.

## Capabilities and Constraints
- Only facts that can be checked in the code, the documentation or the public GitHub profile. Never invent metrics, employers, clients or testimonials.
- The logos are the official ones of the three projects. The city of contributions is drawn from live data.
- The character is the Minecraft skin PsyMariux really uses. No Mojang textures or logos: every world is drawn in code, and the footer carries the disclaimer Mojang asks for.
- GitHub's mark stays white or black, unchanged and without effects, and only links to the profile.
- Lodatium started from Pumpkin and is pre-release, and the page says so.
- PsyStream's source is private: the page describes how it is built and carries no link and no captured content.
- GitHub data refreshes every 30 minutes, with a committed snapshot as fallback.
- The contact form sends an email to info@psymariux.dev through Resend and needs `RESEND_API_KEY`. Without it the page opens the finished letter in the visitor's own mail program.
- The page sets no cookies, stores nothing in the browser and loads nothing from others, so it needs no consent banner. `/privacy` describes what the code really does: change it together with the contact route or the hosting. Name and address are in `config/portfolio.ts`.

## Brand Commitments
The name is PsyMariux; the GitHub handle is psymariux. Site copy is English, first person, plain. Few words, the colours of his skin, strong movement. The reference is fraa2a.dev, for its spirit and not to be copied. Rejected before: a page of abstract 3D blocks, studio photographs, rendered models, a plain text page that was too dull, and orange as the only accent.

## Accessibility & Inclusion
Text contrast is at least 4.5:1, or 3:1 for large text. Everything is readable without JavaScript and without motion.
