A changeset is a Markdown file that travels with a contract change. The version request tells Contractual how to version the change. The body becomes part of the contract’s changelog.

## Write for someone upgrading

Suppose Payments will now create receipts in the background. A useful changeset tells the Checkout developer which response changed and how to handle it.

```sh
contractual changeset add --contract payments-api --bump major \
  --message "POST /payments may omit receiptUrl while the receipt is being generated. Show the link only when present."
```

Open the generated file in `.contractual/changesets/`. You can edit it before committing. Keep the contract name and requested increment in the header.

```markdown
---
"payments-api": major
---
POST /payments may omit receiptUrl while the receipt is being generated. Show the link only when present.
```

A developer reading this entry knows exactly where to look in Checkout. “Make receiptUrl optional” alone leaves them to work out when that happens.

## Choose the increment

| Request | Example |
| --- | --- |
| `patch` | Correct an example in a guide shipped with the contract. |
| `minor` | Add `POST /refunds` while preserving existing operations. |
| `major` | Allow a previously required response field to be absent. |

Run `contractual changeset plan` to preview the result. For a contract with an approved version, the highest pending request must cover the minimum increment required by the changes since approval. A request for a major version won't override a failing compatibility check.

## What if there's already a changeset?

Suppose an earlier PR removed an endpoint and requested a major release. Your new refunds endpoint still needs a changelog entry. Add a minor changeset or amend an existing entry in your PR to describe the new endpoint. Both changes can ship together in one major release.

For changes affecting more than one contract, record the impact on each. Separate files are useful when consumers need different migration instructions.

## When can I leave it out?

A change to application code or to a file excluded from the contract package may leave the contract untouched. A documentation file shipped in that package can warrant a patch even when the schema is identical.

If you revert an unreleased change, remove its pending entry or edit out the reverted part. Keep unrelated entries. Run the plan again before committing.
