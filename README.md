# Contractual website v2

An Astro website for Contractual using the Relay Deep Violet color system and Fraunces, Space Grotesk and JetBrains Mono font families. The homepage presents Contractual's schema contract lifecycle. The introduction, all 13 guides and the GitHub Action reference cover the upcoming beta. The remaining API references, FAQ and reserved routes still show outlines. The copied Changesets pages remain in the source tree as a design reference and are not routed.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:4321. Build and test the static deployment with `pnpm build` and `pnpm preview`.

## Project structure

- `src/layouts/SiteLayout.astro` renders the shared site shell.
- `src/pages/index.astro` and `src/components/ContractualHome.astro` render the homepage. `src/components/LifecycleWalkthrough.astro` and `src/data/lifecycle.ts` show the four steps of the Acme example. Review, Approve, Publish and Upgrade work as section links without JavaScript. The enhanced demo simulates publishing and installing locally in the browser.
- `src/data/docs-outline.ts` defines the draft documentation navigation and section outlines.
- `src/pages/[...slug].astro` builds the Contractual documentation routes. Reviewed Markdown bodies in `src/content/docs/` render inside the draft outline shell; the remaining routes show their planned structure.
- `src/markup/pages/` and `src/markup/fragments/` retain the licensed reference content, which is not routed.
- `src/markup/contractual/` contains the branded navigation and footer.
- `src/scripts/interactions.ts` implements the interactive site behavior.
- `src/markdown/code-snippets.mjs` provides the Relay syntax theme and snippet toolbar. Use standard Markdown fences with a language, such as `sh`, `yaml`, `json`, or `go`, and an optional `title="contractual.yaml"` after the language to label a file example.
- `src/data/reference-search-index.json` preserves the reference’s MiniSearch index for provenance. The draft site does not load it.
- `public/assets/` contains the reference styles, fonts and illustrations.
- `public/assets/contractual-colors.css` defines the selected Deep Violet palette, theme roles, semantic states and chart colors. The interactive comparison is available at `/palette-preview.html`.
- `public/assets/contractual-docs.css` applies the Relay design system to the documentation shell, code examples, navigation, semantic callouts and search.
- `public/install.sh`, `public/distribution.tsv`, and `public/schema.json` retain the existing native distribution and configuration endpoints.
- `public/relay-deep-violet-light.svg` and `public/relay-deep-violet-dark.svg` contain the selected Relay logo.

The original content was captured from the live Changesets website at [commit `808bb6e`](https://github.com/changesets/changesets/tree/808bb6e477f7c5f0da7022d42d6b1a404d6f998a/docs). Its MIT license is retained in `LICENSE`; additional theme and font licenses are included under `licenses/`.

The reference markup can be regenerated with `python3 scripts/import-reference.py` while that revision is available at changesets.dev. The checked-in rendered content, styles, fonts and search index make the development site self-contained.

Analytics are absent in `pnpm dev` and load from the production build only when the browser is on `contractual.dev` or `www.contractual.dev`. Local previews and Netlify preview domains do not send analytics traffic.
