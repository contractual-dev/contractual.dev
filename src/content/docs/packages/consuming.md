The Payments team has published `3.0.0`. Checkout still uses `2.4.0`. You can review the upgrade, try it locally and decide when to update your dependency.

## Review an upgrade

If you have the upcoming CLI and [registry access](/registry/overview/), run this from Checkout’s npm project to inspect the version in your lockfile. You can also check the lockfile directly if you only use npm.

```sh
contractual registry inspect @acme/payments-api --locked
```

If that resolves to `2.4.0`, compare it with the proposed upgrade.

```sh
contractual registry diff @acme/payments-api --from 2.4.0 --to 3.0.0
```

In Acme's example, Payments removed `GET /legacy-payments`. Check whether Checkout calls that endpoint. If it does, move those calls to `GET /payments` and test the replacement before the old endpoint goes away.

## Update the dependency

```sh
npm install --save-exact @acme/payments-api@3.0.0
```

Regenerate the client, run Checkout's tests and review the dependency and lockfile changes alongside the code. Pinning a schema version keeps the files reproducible. The Payments team controls which operations the live API serves.

## Download a single version

To inspect the files without adding a dependency, run these commands in an empty directory with package read access.

```sh
npm pack --ignore-scripts @acme/payments-api@3.0.0
tar -xzf acme-payments-api-3.0.0.tgz
```

Look up `entrypoint` in `package/contractual.json`. In this example the file is `package/services/payments/openapi.yaml`. Keep the extracted directory together so relative references resolve.

## Try an unpublished edit

From Payments, [export the working files](/packages/export/) to a new directory beside both checkouts. In Checkout, install the exported package locally.

```sh
npm install --offline --ignore-scripts --install-links --no-save ../payments-preview
```

Use the installed `contractual.json` to locate the entrypoint and its components. The export captures the source at export time. Export again to try later edits. Run `npm ci` in Checkout to restore the locked dependencies.

## Declare a consumer

To record this relationship in Checkout's repository, add the service to `contractual.yaml`.

```yaml
services:
  - name: checkout
    consumes:
      - "@acme/payments-api"
```

Run `contractual project status` to check the declaration offline. The scoped name identifies an external package. A bare `payments-api` refers to a contract defined in this repository.

The declaration records which service uses the contract. npm still selects and installs the version.
