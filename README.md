# Contractual website v2

An Astro implementation of the Changesets documentation website as the visual baseline for the new Contractual site. It retains the reference site's original 25 pages, branding, typography, theme and navigation.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:4321. Build and test the static deployment with `pnpm build` and `pnpm preview`.

## Project structure

- `src/layouts/SiteLayout.astro` renders the shared site shell.
- `src/pages/[...slug].astro` builds the routes listed in `src/data/site.json`.
- `src/markup/pages/` contains the licensed, rendered page content.
- `src/markup/fragments/` contains shared navigation, sidebar and footer fragments.
- `src/scripts/interactions.ts` implements the interactive site behavior.
- `src/data/reference-search-index.json` preserves the reference’s MiniSearch index and title hierarchy.
- `public/assets/` contains the reference styles, fonts and illustrations.

The original content was captured from the live Changesets website at [commit `808bb6e`](https://github.com/changesets/changesets/tree/808bb6e477f7c5f0da7022d42d6b1a404d6f998a/docs). Its MIT license is retained in `LICENSE`; additional theme and font licenses are included under `licenses/`.

The reference markup can be regenerated with `python3 scripts/import-reference.py` while that revision is available at changesets.dev. The checked-in rendered content, styles, fonts and search index make the development site self-contained.
