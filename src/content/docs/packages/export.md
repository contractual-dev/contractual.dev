You've edited `components/Money.yaml` and want to try the change with Checkout's client generator before opening a pull request. Export a local copy of the contract, including any uncommitted edits. The export runs offline with the upcoming Contractual CLI.

## Choose a package name

If Payments already has a dedicated `package.json` in its contract directory, skip this step. Otherwise, run the following command from the producer repository root.

```sh
contractual package init payments-api --package-name @acme/payments-api --yes
```

This creates `.contractual/contracts/payments-api/package.json` using the contract's current version. It opts Payments into npm packaging. Other contracts in the repository can stay entirely in Git.

## Export the working files

Choose a new output directory whose parent exists.

```sh
contractual package export payments-api --output ../payments-preview
```

Read `entrypoint` in `../payments-preview/contractual.json` and open that path under the export directory with your client generator. For the Getting Started service this is `../payments-preview/services/payments/openapi.yaml`. The preview includes the current contents of `components/Money.yaml` and the `common/Currency.yaml` file it references.

| File | What to check |
| --- | --- |
| `package.json` | Scoped npm name and version |
| `contractual.json` | Entrypoint, file inventory, integrity information and workspace origin |
| `README.md` | How to open the contract and identify the local preview |

The export needs neither Node.js nor npm. It creates no approval and uploads nothing. If you edit the source again, export to a fresh directory to pick up the change.

## Fix a missing reference

Suppose `openapi.yaml` references `components/Money.yaml`, which references `../common/Currency.yaml`. If Currency is missing, the export diagnostic traces the path through Money.

Check that the referenced file exists relative to `Money.yaml` and that your package's `files` selection includes it. Correct the source or selection and run the export again. Editing only the preview would leave the next build with the same problem.
