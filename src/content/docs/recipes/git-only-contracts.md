Continue the local exercise from [Getting Started](/getting-started/). You have a pending major changeset on `async-receipts`. You'll approve Payments `3.0.0` and see it become the baseline for your next comparison.

This exercise uses the local `payments.git` remote. In a shared repository, use your team's normal pull request review process for both merges.

## Choose a release policy

Leave `package.json` out of `.contractual/contracts/payments-api/`. The application's own package manifest can stay at the repository root.

Add the following section to the existing `contractual.yaml`. Keep the `contracts` mapping that points to the original service document. This keeps release approvals on `main` and disables both tags and GitHub Releases.

```yaml
release:
  branch: main
  tag: false
  github: false
```

Commit the policy on the same branch as the schema edit and changeset.

```sh
git add contractual.yaml
git commit -m "Prepare the receipt change for a Git-only release"
git switch main
git merge --ff-only async-receipts
git push -u origin main
git remote set-head origin main
```

The last command tells your working copy which remote branch to follow for approvals.

## Prepare the release

```sh
git switch -c version-payments
contractual changeset plan
contractual changeset apply
git status --short
```

Confirm the proposed increment when prompted. Check that `version.json` now says `3.0.0`, that the new changelog explains the missing receipt link, and that `.contractual/release.json` lists Payments. The changeset has been consumed.

At this point the proposal is still on a branch. A teammate reading approvals from `main` won't see the new version yet.

## Approve the proposal

After reviewing the files, commit them together and merge the proposal into the local release branch.

```sh
git add .contractual
git commit -m "Version Payments 3.0.0"
git switch main
git merge --no-ff version-payments -m "Approve Payments 3.0.0"
git push origin main
contractual release list
contractual contract diff payments-api
```

The release history now includes the initial approval and the major release. The comparison now prints `Compatible true Suggested bump none` without `--since main`. Contractual can find the approval for Payments in Git.

To read the approved file from another checkout, use the full approval SHA from `contractual release list` in place of `APPROVAL_SHA`.

```sh
git show APPROVAL_SHA:services/payments/openapi.yaml
```

If the entrypoint has relative references, read the entrypoint and every referenced file at that revision. Mixing an approved entrypoint with newer components can change the schema Checkout sees.
