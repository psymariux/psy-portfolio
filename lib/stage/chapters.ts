import { contact } from "./scenes/contact.ts";
import { dive } from "./scenes/dive.ts";
import { github, type City } from "./scenes/github.ts";
import { hero } from "./scenes/hero.ts";
import { lodatium } from "./scenes/kingdom.ts";
import { psystream } from "./scenes/psystream.ts";
import { psytify } from "./scenes/psytify.ts";
import type { Chapter } from "./stage.ts";

export type Facts = { city: City };
/** The chapters in the order of the page; every id is the id of a section. */
export const chapters: Chapter<Facts>[] = [
  { id: "top", make: hero, join: "cut" },
  { id: "about", make: dive, join: "cut" },
  { id: "lodatium", make: lodatium, join: [0.3, -0.9] },
  { id: "psystream", make: psystream, join: "keep" },
  { id: "psytify", make: psytify, join: [0.9, 0.35] },
  { id: "github", make: github, join: [-0.35, 0.9] },
  { id: "contact", make: contact, join: [0.5, -0.8] },
];
