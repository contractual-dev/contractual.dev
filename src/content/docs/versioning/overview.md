Once your schema changes and their changesets have merged, you can review the next versions together. Start in a clean checkout of the release branch with a configured Git remote named `origin`.

## First approval

Registering a contract creates a dedicated `initial-<name>.md` changeset. Its `initial` request preserves the reviewed starting version. For example, Payments starts at `2.4.0` even if other contracts need patch or major increments in the same proposal. Review the original source and references, version metadata and initial changelog together. Keep the registered files unchanged until approval. Later edits use ordinary patch, minor or major changesets.

## Preview the versions

```sh
contractual changeset plan
```

At Acme, three pending changesets affect two contracts.

| Contract | Changesets | Proposed version |
| --- | --- | --- |
| `payments-api` | Remove a legacy endpoint (major), add refunds (minor) | `2.4.0` → `3.0.0` |
| `order-created` | Correct the guide distributed with the event schema (patch) | `1.8.2` → `1.8.3` |

Payments gets one increment and both changelog entries. Inventory stays at `4.1.0`.

If you see a smaller request than the change requires, review the finding and [update the changeset](/versioning/writing-changesets/). Run the plan again. You can do this as often as you like without modifying files or contacting a registry.

## Prepare the proposal

If you use the [GitHub Action](/github-action/setup/), open the **Version Contracts** PR it prepares. The Action refreshes that PR as changes land.

For a manual [Git-only release](/recipes/git-only-contracts/), create a separate branch and apply the changesets there.

```sh
git switch -c version-contracts
contractual changeset apply
git status --short
```

Confirm the proposed versions when prompted. Contractual checks the current files again, updates each affected contract's version and changelog, synchronizes managed fields, and removes the changesets it used. It writes one proposal to `.contractual/release.json`.

Review new files as well as edits. If this is the first release, the changelog and release record may both be new. Commit the generated changes on your branch and open a pull request.

## Check what was approved

After [merging the reviewed proposal](/versioning/approving/), fetch the new history.

```sh
git fetch origin --tags
contractual release list
```

Find the release ID and inspect its members. Replace the example ID with yours.

```sh
contractual release inspect 412a909-kind-red-field
```

For [Git-only contracts](/recipes/git-only-contracts/), the approved files are ready to use. For npm packages, follow [Publishing Releases](/versioning/publishing/) to verify delivery before asking consumers to upgrade.
