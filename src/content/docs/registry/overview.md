Use the registry commands to inspect a published contract or compare two versions without installing either one. Replace the Acme examples with a package you can read. You need the upcoming Contractual CLI and read access to the package. You can run these commands outside a Contractual project.

## Inspect a known package

For GitHub Packages, configure the package scope and credential in your user `~/.npmrc`. Set `NODE_AUTH_TOKEN` in your environment.

```ini
@acme:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

The CLI reads your user configuration and ignores repository-level `.npmrc` files. To use another user configuration, set `npm_config_userconfig` to its absolute path.

```sh
contractual registry inspect @acme/payments-api@2.4.0 --format json
```

Look for `version`, `type` and `entrypoint`. The CLI checks the archive against the registry's integrity record, verifies the package identity and contents, and checks that schema references resolve within the package.

A report can have both `verified: true` and `source.verified: false`. The downloaded contract passed verification. The producer supplied the Git commit, and the CLI has not independently checked it.

## Select a version

| What you want | Command |
| --- | --- |
| The highest stable 2.x version from 2.4.0 onward | `contractual registry inspect '@acme/payments-api@^2.4.0'` |
| A prerelease of 3.0.0, starting at beta.1 | `contractual registry inspect '@acme/payments-api@>=3.0.0-beta.1 <3.0.0'` |
| The version Checkout resolved | `contractual registry inspect @acme/payments-api --locked` |

Use full versions in ranges. To include prereleases, specify a prerelease on the same major, minor and patch. Mutable tags such as `latest` are unsupported.

Run `--locked` from the directory containing `package.json` and a version 2 or 3 `package-lock.json`. The package must be a direct dependency. Contractual checks the version, archive URL and integrity against the lockfile.

## Compare two versions

```sh
contractual registry diff @acme/payments-api --from 2.4.0 --to 3.0.0 --format json
```

Use exact versions in upgrade order. Read `compatible`, `suggestedBump` and `findings` together. A comparison can succeed and report breaking changes. If either version is unavailable or analysis cannot finish, the command fails without a compatibility verdict.

## Discover packages

```sh
contractual registry list --format json
```

Listing uses a default `registry` configured in your user npm settings. On supported registries the CLI checks up to 20 search results and reports partial coverage.

GitHub Packages does not support inventory through this command. With only a scoped registry configured, use `registry inspect` directly. If a known package cannot be read, check the scope, version and package permissions before concluding that it is missing.
