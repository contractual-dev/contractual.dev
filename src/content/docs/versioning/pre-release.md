Use a prerelease to let consumers try an upcoming contract version while you continue preparing stable releases. The prerelease setting applies to the entire workspace in a checkout. Keep stable work in a separate checkout.

## Start a beta

In this example, Acme keeps the stable history on `main` and develops the next release on `beta`. In the beta checkout, set `release.branch` to `beta` in `contractual.yaml`. Commit that policy on `beta` only.

```sh
contractual pre enter beta
contractual pre status
```

Contractual saves the channel and starting versions in `.contractual/pre.json`. If you already have pending changesets, the warning names the affected contracts. The changesets are still there. Commit the state file on the beta branch so others can reproduce the channel.

## Check the proposed versions

Suppose Payments has a major request and Order Created has a patch request.

```sh
contractual changeset plan
```

```text
order-created 1.8.2 -> 1.8.3-beta.0
payments-api 2.4.0 -> 3.0.0-beta.0
```

When the plan looks right, run `contractual changeset apply` on your proposal branch and review the generated files. In the separate stable checkout, `contractual pre status` should still print `Stable`.

## Return to stable versions

Run these commands in the beta checkout after preparing the prerelease.

```sh
contractual pre exit
contractual pre status --format json
contractual changeset plan
```

A status of `"exiting": true` means the next application will finish the transition. With no further changes, the plan promotes `3.0.0-beta.0` to `3.0.0` and `1.8.3-beta.0` to `1.8.3`.

```sh
contractual changeset apply
contractual pre status
```

Confirm the plan and look for `Stable`. Review the proposal and the removal of `.contractual/pre.json` together.

These commands prepare files in Git. They don't upload packages or change npm distribution tags. The GitHub Packages publishing action in this beta handles stable versions. To try a prerelease locally, [export the package](/packages/export/).
