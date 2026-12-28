Checkout shows a **View receipt** link as soon as a payment succeeds. The Payments team wants to generate receipts in the background. Can the API start omitting `receiptUrl` while the receipt is being generated?

In this local exercise, you'll change one line of OpenAPI, check what breaks, and preview the next version. You won't need a GitHub account or a running API.

## Create a project

You'll need [the upcoming CLI](/getting-started/installation/), Git configured for commits, and a shell such as Bash or Zsh. If you only want to use a published schema, start with [Getting Started as a Consumer](/getting-started/consumer/).

Run these commands in an empty directory. The version planner uses the Git remote to identify the project. Here, both the remote and the working copy live on your machine. Git will warn that you cloned an empty repository. That’s expected.

```sh
git init --bare -b main payments.git
git clone payments.git payments
cd payments
mkdir -p .contractual/contracts/payments-api
```

Save the following contract as `.contractual/contracts/payments-api/openapi.yaml`.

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

## Register the contract

```sh
contractual project init --name payments-api --initial-version 2.4.0 --yes
contractual project status
```

```text
Contracts
  payments-api v2.4.0 (openapi.yaml)
```

Contractual records the version in `version.json` alongside your OpenAPI document. Commit both files before you edit the response.

```sh
git add .contractual
git commit -m "Add the Payments API contract"
git push -u origin main
git switch -c async-receipts
```

## Make the receipt optional

Remove `receiptUrl` from the list of required fields. Keep its definition under `properties`.

```diff
-                required: [id, receiptUrl]
+                required: [id]
```

Check the document, then compare it with the version on `main`.

```sh
contractual contract lint payments-api
contractual contract diff payments-api --since main
```

Look for these two lines in the output.

```text
payments-api 0 errors, 0 warnings
Compatible false Suggested bump major
```

**The schema is valid, but Checkout can now receive `{"id": 42}`.** It needs to check for a URL before showing the receipt link.

Why `--since main`? This project has no approved release yet. The flag tells Contractual to compare your edit with the first commit. Without it, Contractual reports the contract as new.

To make the same finding fail a CI check, run the following command.

```sh
contractual contract breaking payments-api --since main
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
git add .contractual
git commit -m "Make the receipt link optional"
```

Next, try [writing a changeset](/versioning/writing-changesets/) or [preparing a release entirely in Git](/recipes/git-only-contracts/).
