---
name: One character, five worlds
colors:
  azure: "#269dff"
  deep: "#0d4570"
  gold: "#f7c532"
  ink: "#0b0b0d"
  white: "#ffffff"
  headband: ["#2ca500", "#ffffff", "#cc2028"]
typography:
  display: { fontFamily: "Geist Mono Variable", fontWeight: 800, letterSpacing: "-0.05em" }
  body: { fontFamily: "Schibsted Grotesk Variable", fontWeight: 400, lineHeight: 1.5 }
rounded: { bar: "16px", button: "13px", panel: "22px" }
---

# Design

## Idea
A short film with one actor: the Minecraft skin of PsyMariux. The azure of the page turns out to be his face. The light goes on, the camera pulls back, the letters of his name fall at his feet, and he jumps off to visit what he has built. He is in every chapter, always doing something: he lifts the sun, watches the film, dances on the record, hops over his best days, reads the letter over your shoulder.

## Colour
The four colours of the skin and nothing else: azure, gold, ink, white. Green, white and red come from the headband and only sign things (progress bar, parachute, edge of the letter). Two chapters bring one colour of their own, taken from the project: violet for PsyStream, and Psytify turns the gold up until it fills the screen. Night is azure without light, never grey.

Panels, bar and labels are white paper with soft corners and ink text, never black boxes. The name is white (Psy) and gold (Mariux). Pages carry `darkreader-lock` and `only light`: a darkened page would turn his face inside out.

## Light
As in the photograph of the skin: one hard sun, sharp shadows, azure on azure. Light beyond full turns paler and never changes hue. Sky light and lamp light are worked out once for every face (`npm run stage`); the shadow of the sun is live.

## Type
Names are built in blocks on our own grid (`lib/stage/letters.ts`): capitals are eleven blocks high, and the dot of an i is the one coloured block. Sentences are Geist Mono 800, short enough to remember. Schibsted Grotesk for the rest. The name is written PsyMariux.

## Chapters
| Section | World | What he does | What stays |
| :-- | :-- | :-- | :-- |
| `top` | Azure studio | Leans on his name, follows the pointer, jumps when clicked | If it lags, I rewrite it. |
| `about` | Open sky into dusk | Falls between the letters, opens a parachute | I write it. I ship it. I keep it running. |
| `lodatium` | Harbour kingdom, night to day | Lifts the sun of the logo into its own name | Up before you blink. |
| `psystream` | Cinema, then the factory behind the screen | Sits in the audience, then walks through the machine | 70,000 lines of Rust. One developer. |
| `psytify` | A turntable as large as a square | Dances on the record next to the DJ | Not a browser wearing headphones. |
| `github` | Night city, one tower for each day | Hops over the tallest towers | Every tower is a day. |
| `contact` | Back in the studio | Leans over the letter and sends it off | Your turn. |

## Rules
- Nothing covers the name of a project. Titles have a layer of their own in front of the world, and the camera frames the world below them.
- When a text plate arrives, the world steps aside.
- Logos are the official artwork (`public/brand`), drawn as thick pieces. Light may pass over them, their shape never changes. GitHub's mark is the exception: white or black, flat, no effects, and it leads to the profile.
- Text is HTML and stays readable without the stage.

## Motion
- Scroll moves the camera, time moves the world. Every sentence has a beat (`data-beat="from to"`), a share of its section.
- Two worlds change place through squares: they grow, take the next picture, and divide again, in a wave with its own direction. PsyStream needs none, because its screen already shows the kingdom you just left.
- One lead at a time. What supports it overlaps the end of its move and never waits for it.
- The opening lasts about three seconds, and the page can be scrolled as soon as his face is there. The loader shows real steps and gives up after eight seconds.

## Engine
`lib/stage` is plain WebGL 2 without libraries: `stage.ts` runs the chapters, `kit.ts` draws, `voxels.ts` turns blocks into faces, `figure.ts` moves the skin, `scenes` holds one file for each chapter and `builds` the large models. `[data-view]` is a held screen, `[data-box]` a place the world aligns to, `[data-pin]` a label that follows a point of the world.

- Slow devices lose sharpness first, then the reflections in the water.
- With reduced motion every chapter is one still picture, and nothing is drawn until the page moves.
- Without WebGL or scripts the page keeps its colours, sentences and links.

## Avoid
Photographs and generated pictures. A colour that belongs neither to the skin nor to the project on screen. Long texts. Copying fraa2a.dev, which gave the idea of large mono type and a page that never stops moving.
