The **Version Contracts** pull request is where you decide which contract versions consumers can rely on. Here's how to review one that the GitHub Action prepared.

## Review the proposed files

Open **Files changed** and check each contract in `.contractual/release.json` against the pull request.

| Check | What to look for |
| --- | --- |
| Versions | Payments moves from `2.4.0` to `3.0.0`. Order Created moves from `1.8.2` to `1.8.3`. The contract's `version.json` and any managed version fields agree. |
| Migration notes | The Payments changelog tells Checkout to switch from `GET /legacy-payments` to `GET /payments`. It also describes `POST /refunds`. |
| Files | Each entrypoint, referenced schema, and distributed guide belongs in this release. Check the files behind any unexpected path. |
| Packages | Each npm package belongs to the intended owner. Git-only contracts have no npm package. |

If a migration note is wrong, correct the changeset on the source branch and let the Action refresh the proposal. Review the updated diff before merging.

## Merge the verified proposal

For automated publication, choose **Create a merge commit**. The publisher checks that the merge joins the current default branch to the signed proposal commit. Keep the generated title, description, and branch intact.

Squashing, rebasing, or resolving conflicts by editing the generated branch breaks that verification. If the base moves, refresh the proposal and rerun verification. Approving a workflow run only lets its checks execute.

## Find the approval commit

```sh
git fetch origin --tags
contractual release list
```

Each release ID combines the first seven characters of the approval commit with the three words from the proposal. Copy the ID from your list to inspect the approved files and versions.

```sh
contractual release inspect 412a909-kind-red-field --format json
```

Keep the full `approvalSha` and `releaseId` together for a [publication retry](/versioning/recovery/). If your policy requires a group tag, verify that the tag has exactly this release ID and points at that commit. The Publish action expects the tag to exist before it starts.
