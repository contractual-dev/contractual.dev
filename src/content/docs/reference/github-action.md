The upcoming beta provides four actions for a Contractual workspace on GitHub.com. Give each job the permissions it needs. [Automating](/github-action/setup/) includes a pull request workflow pinned to the candidate revisions.

## Choose an action

| Action | Trigger | Permissions |
| --- | --- | --- |
| [review](https://github.com/contractual-dev/action/blob/34054e84b9072af97513bebc5d41758cc95f4c38/review/action.yml) | `pull_request` | Contents read. Add pull requests write to feedback for comments. |
| [proposal](https://github.com/contractual-dev/action/blob/34054e84b9072af97513bebc5d41758cc95f4c38/proposal/action.yml) | Default-branch push or manual run. Verification also accepts a proposal PR. | Contents and pull requests read for planning or verification. Both write for proposing. |
| [publish](https://github.com/contractual-dev/action/blob/34054e84b9072af97513bebc5d41758cc95f4c38/publish/action.yml) | Approved merge, approved tag creation or explicit recovery | Contents and pull requests read. Packages write for uploads, read for verification. |
| [finalize](https://github.com/contractual-dev/action/blob/34054e84b9072af97513bebc5d41758cc95f4c38/finalize/action.yml) | After a single approval's publication report is available | Read packages, contents and pull requests. Add contents write for GitHub Releases and pull requests write for comments. |

## Supply the CLI

Pin each Action to a reviewed commit. Jobs that run the native CLI take three inputs.

| Input | Value |
| --- | --- |
| `cli` | Absolute path to the executable under `runner.temp`, outside the checkout |
| `cli-sha256` | SHA-256 of that executable from the trusted build job |
| `core-sha` | Full commit the build used for the CLI source |

Use Linux runners and fetch the producer's full history with `persist-credentials: false`. Keep producer code out of jobs with write access.

## Read the results

**Review.** `phase: analyze` checks the PR head with its base and proposed merge available locally. Pass `report`, `report-sha256`, `artifact-url` and `core-sha` to `phase: feedback`. Use the same `fail-on-breaking` value in both phases. It defaults to `true`.

- `has-changes` identifies a contract change in the PR.
- `has-pr-breaking` identifies a break introduced by the PR.
- `has-breaking` identifies a break since the last approval.
- An unset verdict means the comparison was unavailable. Review never creates a changeset.

**Proposal.** Set `phase` explicitly. The default, `propose`, can write a branch and PR. `plan` previews the changes. `verify` checks the exact proposed files. For a separate verification job on the same default-branch run, pass the writer's `pr-number` and `proposal-sha`. Skip verification if there is no proposal number.

**Publish.** `status=verified` confirms the approved packages could be read back. `published=true` records at least one new, acknowledged and verified upload. `receipts` contains each package outcome. Save `report-path` even on failure when available.

**Finalize.** GitHub updates are off by default. Pass the current attempt's report and its independent digest, the approval identity and a read-only `packages-token`. Enable `release`, `attachments` or `comments` explicitly. Attachments require a release. Confirm `same-audience` before exposing package data to repository readers. Inspect `release-url`, `attachments-verified` and `feedback` separately.

## GitHub Release titles

The finalizer keeps the approved group tag. For one contract the release title uses the contract ID and version, such as `payments-api@2.4.0`. For a group, the title uses the UTC approval date and the Version Contracts PR number, such as **Contracts · 2026-04-22 (#18)**. Each contract's notes retain the approved changeset summaries, source links and verified delivery status. Retries preserve existing nonempty titles and notes outside the generated block.
