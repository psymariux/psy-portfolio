<div align="center">

# PsyMariux

My portfolio: my Minecraft skin jumps off my name, visits the three projects I built and ends up reading your letter.

[GitHub profile](https://github.com/psymariux) · [Lodatium](https://github.com/psymariux/Lodatium) · [Psytify](https://github.com/psymariux/Psytify)

<img src="app/(site)/opengraph-image.png" alt="The opening of the site: a blue Minecraft character with a green, white and red headband leans on the name PsyMariux, built in white blocks." width="900" />

</div>

One page and seven scenes in plain WebGL 2, without a 3D library. The worlds are built block by block in code, and their light is worked out ahead of time. The city at the end is my real year on GitHub, one tower for each day, refreshed every 30 minutes.

## Run it

```bash
npm ci
npm run dev
```

No configuration is needed. `.env.example` lists the optional variables: a GitHub token for higher API limits and a [Resend](https://resend.com) key that sends the letters of the contact form by email. Without that key the page hands the finished letter to the visitor's own mail program.

| Command | What it does |
| :-- | :-- |
| `npm run build` | Production build |
| `npm run lint` | ESLint and TypeScript |
| `npm test` | Data and stage tests |
| `npm run stage` | Build the large models again after a change in `lib/stage/builds` |
| `npm run github:snapshot` | Refresh the data used when GitHub cannot be reached |

The address that receives the letters and the name shown on the privacy page are in `config/portfolio.ts`.

## Where things are

| Path | Contents |
| :-- | :-- |
| `app/(site)`, `components/site` | The site and its privacy page |
| `lib/stage` | The engine, the scenes and the models |
| `public/stage` | The packed models, written by `npm run stage` |
| `public/brand` | My skin and the official logos |
| `lib/year.ts`, `lib/contributions.ts` | The contribution graph and its statistics |

Design rules are in [DESIGN.md](DESIGN.md).

## License

[AGPL-3.0](LICENSE). It does not cover Minecraft artwork and textures, which belong to Mojang and Microsoft, or the GitHub mark, which belongs to GitHub. This is not an official Minecraft product, and it is not approved by or associated with Mojang or Microsoft. Schibsted Grotesk and Geist Mono are under the SIL Open Font License.
