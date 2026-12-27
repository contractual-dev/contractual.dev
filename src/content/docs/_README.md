# Documentation authoring

This directory will hold the next-beta guide bodies. The route list, page titles, descriptions, and sidebar order live in `src/data/docs-outline.ts`.

Create one Markdown file for a route when its guidance has been checked against the implementation. For example, `/getting-started/` uses `getting-started.md`, and `/versioning/approving/` uses `versioning/approving.md`. Start the file at `##`: the page layout supplies its title. Only files whose IDs match a route in the outline are rendered; this editorial note is not a page.

Follow Changesets' short, task-led flow: define the needed term, show a small complete example, explain the result, then link to the next task. Contractual examples must distinguish a local preview, an approved Git commit, and a published package. Do not present planned commands, fields, or provider behavior as shipped guidance.

The outline's `nextSteps` links express the producer and consumer reading paths. Keep those links aligned with each page body; the sidebar's linear order is navigation, not the only reader journey.

Until the beta content is verified and the site is ready for cutover, documentation pages remain excluded from search-engine indexing.
