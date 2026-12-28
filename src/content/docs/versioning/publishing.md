After a [Version Contracts PR](/versioning/approving/) merges, a consumer can still be waiting for its package. Acme wants Checkout to install `@acme/payments-api@3.0.0` and `@acme/order-created@1.8.3` from GitHub Packages.

## Before approval

Each published contract needs its own package manifest in the proposal. From the repository root, run the command for each contract that still needs one.

```sh
contractual package init payments-api --package-name @acme/payments-api --yes
contractual package init order-created --package-name @acme/order-created --yes
```

In each contract’s `package.json`, set `repository` to the producer's GitHub URL, such as `https://github.com/acme/commerce`. Use the repository owner's npm scope. Omit `publishConfig` and leave `private` unset. Check registry visibility separately. Contracts without a package manifest stay in Git.

For a tagless release from `main`, include this policy in `contractual.yaml`. Change the branch to your repository's default branch.

```yaml
release:
  branch: main
  tag: false
  github: false
```

Commit the policy, manifests and changesets before approving the release. Merge the signed proposal unchanged with a regular merge commit.

## Deliver the approved versions

The upcoming beta uses the [Publish action](https://github.com/contractual-dev/action/blob/34054e84b9072af97513bebc5d41758cc95f4c38/publish/README.md) for stable versions on GitHub Packages. The standalone `contractual release publish` command cannot upload to that provider.

On a default-branch push, check out `github.sha` with full history and no persisted credentials. Give only the publishing job `packages: write` alongside `contents: read` and `pull-requests: read`. Queue publishers per repository.

This step assumes the job has downloaded the trusted executable to `runner.temp`, restored execute permission and obtained the digest and source commit from a separate read-only build.

```yaml
- id: publish
  uses: contractual-dev/action/publish@34054e84b9072af97513bebc5d41758cc95f4c38
  with:
    cli: ${{ runner.temp }}/contractual
    cli-sha256: ${{ needs.build.outputs.digest }}
    core-sha: ${{ needs.build.outputs.core-sha }}
    github-token: ${{ github.token }}
```

If this is the first publication of a package, first confirm that the package is new and the job has access. Add `initial-package: '@acme/payments-api@3.0.0'` under `with` to grant creation for that one exact version. Omit the grant for later versions.

Inspect `receipts` for both packages. `status=verified` means Contractual retrieved and checked the approved contents. If either package is unresolved, follow [Recovering Releases](/versioning/recovery/).

## Add a GitHub Release

For a GitHub Release, approve `release.tag: true` and `release.github: true` in advance. Create a protected lightweight tag named after the release ID at the approved merge. Pass that name as `group-tag` to both Publish and [Finalize](https://github.com/contractual-dev/action/blob/34054e84b9072af97513bebc5d41758cc95f4c38/finalize/README.md). Publish checks the existing tag. Finalize can then create the GitHub Release and attach verified archives for authorized readers.
