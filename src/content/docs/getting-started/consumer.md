Checkout needs a client for the Payments API. The Payments team has already published its OpenAPI contract to GitHub Packages. You can use that contract with npm and your existing client generator, without cloning the Payments repository or installing Contractual.

## Connect npm to GitHub Packages

Ask the producer for the scoped package name and version. We'll use the fictional `@acme/payments-api@2.4.0`. Substitute your organization's scope, package and version throughout.

Add these lines to your user npm configuration (`~/.npmrc`), replacing `@acme` with the package scope.

```ini
@acme:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Set `NODE_AUTH_TOKEN` in your environment to a credential with read access to the package. Keep the variable reference in the file.

## Install an exact version

From the directory containing Checkout's `package.json`, run the following command.

```sh
npm install --save-exact @acme/payments-api@2.4.0
```

Commit the updated `package.json` and `package-lock.json` together. Other developers and CI can reproduce the installation with `npm ci`.

## Find the schema

Read the `entrypoint` field in the installed `contractual.json` to find the file your tools should open.

```sh
node -p "require('./node_modules/@acme/payments-api/contractual.json').entrypoint"
```

For the Payments example registered in place, the result is `services/payments/openapi.yaml`. Give your OpenAPI generator this path.

```text
node_modules/@acme/payments-api/services/payments/openapi.yaml
```

The entrypoint references `components/Money.yaml`, which in turn references `../common/Currency.yaml`. Both files ship with the package. Pointing the generator at the installed entrypoint keeps those references working offline.

When the Payments team publishes a new version, Checkout keeps using `2.4.0` until you update the dependency.
