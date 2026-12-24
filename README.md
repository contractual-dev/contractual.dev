# contractual.dev

The website and documentation for [Contractual](https://github.com/contractual-dev/contractual), an open-source schema lifecycle manager for OpenAPI and JSON Schema.

## Run locally

Use Node.js 22.12 or newer and pnpm 8.15.9. The static build renders Mermaid diagrams with Chromium.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm dev
```

Open [localhost on port 5200](http://localhost:5200/). Run `pnpm build` and `pnpm preview` to check the production output. Validate the distribution manifest parser with `node --test tests/distribution.test.mjs`.

## Where to edit

- `src/components/Landing.astro` and `src/pages/index.astro` contain the homepage and social metadata.
- `src/components/LifecycleSimulator.astro` contains the interactive example.
- `src/content/docs/` contains the guides. Navigation lives in `astro.config.mjs`.
- `public/schema.json` is the editor schema for `contractual.yaml`. Verify accepted fields against the native CLI configuration schema.

## Before merging a documentation release

1. Verify `public/distribution.tsv` describes only verified, published native CLI releases. Its stable and beta entries select the highest promoted release in their respective channels. Release rows are append-only, and CI rejects changes to existing commit and checksum identities. Keep historical release rows for explicit version pins.
2. Run the [Orders quickstart](src/content/docs/getting-started/quickstart.mdx) and [event recipe](src/content/docs/recipes/json-schema-events.mdx) in fresh directories with the documented CLI version.
3. Confirm the Action repository and exact tag resolve. Exercise both workflows in a test repository, including the release after merging the version PR.
4. Check that the [roadmap](https://github.com/contractual-dev/contractual/blob/next/ROADMAP.md) is reachable. Keep planned features out of runnable examples.
5. Build the site and review desktop and narrow layouts, internal links, code samples and the generated search index.

Open changes against `master`. Keep release claims tied to published artifacts and their limitations.
