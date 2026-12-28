Acme approved Payments and Order Created together. The registry confirmed Payments, then the request for Orders timed out. The registry may have stored Orders before the connection closed.

**Retry the same approval.** You don't need a new changeset or another version bump.

## Find the approval

Open the failed publishing job's summary and save the release ID, full approval SHA and package receipts. You can also look up the approval in a producer checkout with full release-branch history.

```sh
contractual release list
```

Set `RELEASE_ID` to the ID from your list and inspect the approved versions. Replace the example below.

```sh
RELEASE_ID=412a909-kind-red-field
contractual release inspect "$RELEASE_ID"
```

The approval identifies what the team agreed to publish. The receipts show what the registry confirmed.

## Retry one release

Rerun the original publication workflow. If you've since repaired the workflow, dispatch it from the trusted default branch. Check out the original approved merge and pass its full `approval-sha` and matching `release-id` to Publish. Include `group-tag` for a tagged approval.

| What the registry reports | Next action |
| --- | --- |
| Payments and Orders both match | Finish without uploading anything. |
| Payments matches, Orders is confirmed absent | Upload the approved Orders package and read it back. |
| The package is inaccessible or its status is unclear | Check access and availability before retrying. A missing package can indicate a permission problem. |
| A version exists with different contents | Stop and investigate the conflict. Never overwrite the existing version. |

A successful retry can report `publish-status=complete`, `published=false` and `published-packages=[]` together. All packages were verified and no new upload was necessary.

## Check without writing

For a read-only verification, pin `approval-sha`, set `verify-only: 'true'` and use `packages: read`. Omit `initial-package`. For a tagless approval, the current default branch must still point to the same release record with no intervening approval.

## Recover multiple missed approvals

Use a [dedicated manual workflow](https://github.com/contractual-dev/action/blob/34054e84b9072af97513bebc5d41758cc95f4c38/publish/README.md#recover-all-pending-approvals) with `all-pending` explicitly selected in both the dispatch and the Action. Omit individual release selectors and first-publication grants. This mode checks each approval independently and can fill missing versions of known packages.

For GitHub Releases, attachments or PR comments, rerun Publish and Finalize together for the specific approval. Finalize needs that attempt's report and digest.
