# Contractual website v2

An Astro website for Contractual using the Relay Deep Violet color system and Fraunces, Space Grotesk and JetBrains Mono font families. The homepage presents Contractual's schema contract lifecycle. Its documentation links lead to the existing Contractual site while the 24 reference documentation and blog pages remain available for design development.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:4321. Build and test the static deployment with `pnpm build` and `pnpm preview`.

## Project structure

- `src/layouts/SiteLayout.astro` renders the shared site shell.
- `src/pages/index.astro` renders the Contractual homepage from `src/data/contractual-home.json`.
- `src/pages/[...slug].astro` builds the reference documentation and blog routes listed in `src/data/site.json`.
- `src/markup/pages/` contains the licensed, rendered page content.
- `src/markup/fragments/` contains shared navigation, sidebar and footer fragments.
- `src/markup/contractual/` contains the Contractual homepage and branded navigation and footer.
- `src/scripts/interactions.ts` implements the interactive site behavior.
- `src/data/reference-search-index.json` preserves the reference’s MiniSearch index and title hierarchy.
- `public/assets/` contains the reference styles, fonts and illustrations.
- `public/assets/contractual-colors.css` defines the selected Deep Violet palette, theme roles, semantic states and chart colors. The interactive comparison is available at `/palette-preview.html`.
- `public/assets/contractual-docs.css` applies the Relay design system to the documentation shell, code examples, navigation, semantic callouts and search.
- `public/relay-deep-violet-light.svg` and `public/relay-deep-violet-dark.svg` contain the selected Relay logo.

The original content was captured from the live Changesets website at [commit `808bb6e`](https://github.com/changesets/changesets/tree/808bb6e477f7c5f0da7022d42d6b1a404d6f998a/docs). Its MIT license is retained in `LICENSE`; additional theme and font licenses are included under `licenses/`.

The reference markup can be regenerated with `python3 scripts/import-reference.py` while that revision is available at changesets.dev. The checked-in rendered content, styles, fonts and search index make the development site self-contained.
