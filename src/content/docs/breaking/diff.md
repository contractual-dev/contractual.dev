In Acme’s existing repository, you've added `POST /refunds` to Payments. Before asking for review, check what changed on your branch and what Checkout would see if it upgraded today.

## Check your branch

Suppose you branched from `main` just after PR #467 removed `GET /legacy-payments`. Your local `main` still points to that commit.

```sh
contractual contract diff payments-api --since main
```

Contractual compares the files on `main` with your working files, including uncommitted edits. The new endpoint is compatible.

```text
Compatible true Suggested bump minor
non-breaking path-added "openapi.yaml#/paths/~1refunds" "New path added: /refunds"
```

If `main` has advanced, compare against the commit where the branches diverged.

```sh
contractual contract diff payments-api --since "$(git merge-base main HEAD)"
```

You can also pass a local tag, a full commit SHA, or a Contractual release ID to `--since`. The selected revision must contain the same contract name and schema type.

## Check the next release

Omit `--since` to compare your working files with the last approval for Payments. Acme approved `2.4.0` before #467 landed.

```sh
contractual contract diff payments-api
```

```text
Compatible false Suggested bump major
breaking path-removed "openapi.yaml#/paths/~1legacy-payments" "Path removed: /legacy-payments"
non-breaking path-added "openapi.yaml#/paths/~1refunds" "New path added: /refunds"
```

Checkout needs to migrate to `GET /payments` if it still calls the removed endpoint. In PR #482, describe refunds in your own changeset. The earlier major changeset covers the removal.

On GitHub, the PR check compares the merge base with the PR head. With `fail-on-breaking` enabled, #482 passes that check. The release comparison includes the proposed merge, so the earlier removal still requires a major version.

## Make a check fail on breaking changes

```sh
contractual contract breaking payments-api
```

| Result | `contract diff` | `contract breaking` |
| --- | --- | --- |
| Compatible | 0 | 0 |
| Breaking | 0 | 1 |
| Could not compare | 2 | 2 |

Both commands accept `--since` and `--format json`. If you want the check to cover only your branch, pass the same merge base you used above.

**No previous approval?** With complete history, a new contract reports `new`. Use `--since` to compare against a commit that already contains it. If the checkout is shallow, run `git fetch --unshallow` first. Contractual reads the history available locally.
