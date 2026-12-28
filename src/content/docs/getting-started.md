Checkout shows a **View receipt** link as soon as a payment succeeds. The Payments team wants to generate receipts in the background. Can the API start omitting `receiptUrl` while the receipt is being generated?

In this local exercise, you'll change one line of OpenAPI, check what breaks, and preview the next version. You won't need a GitHub account or a running API.

## Start with your own repository

Run the upcoming beta from your repository root.

```sh
contractual project init
```

Select the OpenAPI documents and JSON Schemas to track. The CLI shows local references, suggests a name for each selection and asks for a starting version. Choose whether to prepare an npm package and optionally name the service that provides the contract. Review the planned files before confirming. Cancelling leaves your repository unchanged.

The original schemas stay where your application reads them. `contractual.yaml` records their paths. Each contract gets version metadata and an initial changeset. Use `contractual contract add` when a second service joins. If an entrypoint has an unusual name, pass its repository-relative path with `--path`.

On a team, commit the proposed metadata and sources together. The [review workflow](/github-action/setup/) identifies the new contracts. The first Version Contracts proposal keeps the starting versions you chose. Its merge establishes the first approved baseline.

## Try the full flow locally

You'll need [the upcoming CLI](/getting-started/installation/), Git configured for commits, and a shell such as Bash or Zsh. If you only want to use a published schema, start with [Getting Started as a Consumer](/getting-started/consumer/).

Run these commands in an empty directory. The version planner uses the Git remote to identify the project. Here, both the remote and the working copy live on your machine. Git will warn that you cloned an empty repository. That’s expected.

```sh
git init --bare -b main payments.git
git clone payments.git payments
cd payments
mkdir -p services/payments
```

Save this document as `services/payments/openapi.yaml`. It belongs to the service.

```yaml
openapi: 3.1.0
info: {title: Payments, version: 2.4.0}
paths:
  /payments:
    post:
      responses:
        '201':
          description: Payment created
          content:
            application/json:
              schema:
                type: object
                required: [id, receiptUrl]
                properties:
                  id: {type: integer}
                  receiptUrl: {type: string, format: uri}
```

The `201` response guarantees that every successful payment includes both `id` and `receiptUrl`.

## Register Payments

```sh
contractual project init
```

Select `1` for `services/payments/openapi.yaml`. Accept `payments-api` and the document version `2.4.0`. Decline npm, leave the optional provider blank, then confirm the plan.

```sh
contractual project status
```

```text
Contracts
  payments-api v2.4.0 (services/payments/openapi.yaml)
```

### For CI and coding agents

Use this sequence **instead of** the interactive registration. The first command lists candidates. The second previews an exact selection. Only the last writes files.

```sh
contractual project init --dry-run --format json
contractual project init --name payments-api --path services/payments/openapi.yaml --initial-version 2.4.0 --dry-run --format json
contractual project init --name payments-api --path services/payments/openapi.yaml --initial-version 2.4.0 --yes
```

## Approve the starting version

Review `contractual.yaml`, `.contractual/contracts/payments-api/version.json` and `.contractual/changesets/initial-payments-api.md`. The initial changeset requests registration at the chosen version. There is no previous version to compare.

```sh
git add services/payments/openapi.yaml contractual.yaml .contractual
git commit -m "Register the Payments API"
git push -u origin main
git remote set-head origin main
git switch -c initial-payments
contractual changeset plan
```

The plan prints `payments-api initial 2.4.0`. In this local exercise, create and merge the proposal yourself.

```sh
contractual changeset apply --yes
git add .contractual
git commit -m "Propose Payments 2.4.0"
git switch main
git merge --no-ff initial-payments -m "Approve Payments 2.4.0"
git push origin main
contractual release list
git switch -c async-receipts
```

## Make the receipt optional

In `services/payments/openapi.yaml`, remove `receiptUrl` from the list of required fields. Keep its definition under `properties`.

```diff
-                required: [id, receiptUrl]
+                required: [id]
```

Check the document, then compare it with the approved version.

```sh
contractual contract lint payments-api
contractual contract diff payments-api
```

Look for these two lines in the output.

```text
payments-api 0 errors, 0 warnings
Compatible false Suggested bump major
```

**The schema is valid, but Checkout can now receive `{"id": 42}`.** It needs to check for a URL before showing the receipt link.

The comparison reads the original file and its references at the approved commit. Use `--since main` to compare with a specific branch instead.

To make the same finding fail a CI check, run the following command.

```sh
contractual contract breaking payments-api
```

It exits with code `1` for this change. Restore the original `required` list and it passes. Keep the edit for the next step.

## Preview the release

If the change is intentional, add a **changeset**. It records the version increment you want and tells consumers how to adapt.

```sh
contractual changeset add --contract payments-api --bump major \
  --message "POST /payments may omit receiptUrl while the receipt is being generated. Show the link only when present."
contractual changeset plan
```

```text
payments-api 2.4.0 -> 3.0.0
```

The comparison suggested a major change. The plan uses the major increment you requested. Once you have an approved release, the planner also checks that the requested increment covers every change since that approval.

The plan leaves `version.json` at `2.4.0`. Nothing has been approved or published. Commit the new Markdown file alongside the schema edit.

```sh
git add .contractual services/payments/openapi.yaml
git commit -m "Make the receipt link optional"
```

Next, try [writing a changeset](/versioning/writing-changesets/) or [preparing a release entirely in Git](/recipes/git-only-contracts/).
