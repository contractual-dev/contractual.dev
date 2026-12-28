## From pull request to package

You add a refunds endpoint to the Payments API at Acme, a fictional commerce platform. Your pull request is compatible with existing clients. Why does Contractual propose a major release?

Follow the change from the original OpenAPI files through review, approval, and publication to a developer on the Checkout team.

> **Next beta preview.** This example uses Git approvals and optional npm publication. The [CLI v0.2.0-beta.0 walkthrough](https://github.com/contractual-dev/contractual/blob/v0.2.0-beta.0/README.md) uses saved snapshots and GitHub Release attachments.

## 1. Define your contracts

Acme maintains a Payments API, an Order Created event, and an Inventory API. Each schema stays with its service. Registration records where to find it.

Payments stores its sources under `services/payments/` and version metadata under `.contractual/contracts/payments-api/`.

| File | Purpose |
| --- | --- |
| `services/payments/openapi.yaml` | The OpenAPI entrypoint |
| `services/payments/components/Money.yaml` | A schema referenced by the entrypoint |
| `services/payments/common/Currency.yaml` | A nested schema referenced by Money |
| `version.json` | The contract's semantic version |
| `package.json` | Optional configuration for npm publication |

The directory name identifies the contract. Its `version.json` determines its version.

Acme also declares which services provide and consume the contract.

```yaml title="contractual.yaml"
contracts:
  payments-api:
    source: services/payments/openapi.yaml
services:
  - name: payments
    provides:
      - payments-api
  - name: checkout
    consumes:
      - payments-api
```

Contractual can now identify Checkout as a declared consumer during review. The declaration alone cannot tell you which endpoints Checkout calls.

## 2. Make a change

The last approved version of Payments is `2.4.0`. In pull request #482, you add a new endpoint to the OpenAPI document.

```diff title="openapi.yaml"
 paths:
+  /refunds:
+    post:
+      summary: Create a refund
+      responses:
+        '201':
+          description: Refund created
```

## 3. Review the change

Contractual compares the contract twice. Each comparison answers a different question.

### What does this pull request introduce?

Contractual compares the PR's merge base with its latest commit. The new `POST /refunds` endpoint leaves existing operations intact.

**This PR is compatible.**

### What will the next release include?

Contractual compares the proposed merge result with the last approved version of each contract. An earlier PR, #467, removed a deprecated endpoint after the team approved Payments `2.4.0`. That change has already merged into the main branch.

| Change since Payments 2.4.0 | Classification |
| --- | --- |
| Added `POST /refunds` in #482 | Compatible |
| Removed `GET /legacy-payments` in #467 | Breaking |

**The next release is breaking.** A client upgrading from `2.4.0` will encounter both changes, even though the refunds PR only added an endpoint.

## 4. Record the release intent

A **changeset** is a Markdown file that explains a change and requests a semantic version increment for each affected contract. The earlier PR already recorded the removal.

> **payments-api · major**
>
> Removes `GET /legacy-payments`. Consumers should migrate to `GET /payments` before upgrading.

Your PR still needs to explain the new endpoint. Add a changeset for refunds.

> **payments-api · minor**
>
> Adds `POST /refunds` to support refund creation. Existing payment operations remain unchanged by this addition.

Contractual checks the highest pending increment for Payments against the minimum required by all changes since approval. The earlier major request covers the removal. Adding the refunds changeset completes the explanation while the breaking finding stays visible.

## 5. Approve a release

After the refunds PR merges, Contractual updates the **Version Contracts** pull request with proposed versions, changelogs, and the files to review. A local preview shows what would change without advancing the approved versions.

A **release** groups the contract versions the team reviews together. Acme's proposal includes two contracts.

| Contract | Version | Reason |
| --- | --- | --- |
| Payments API | `2.4.0` → `3.0.0` | Removed a deprecated endpoint and added refunds |
| Order Created event | `1.8.2` → `1.8.3` | Corrected the published JSON Schema documentation |

Inventory stays at `4.1.0`.

Merging the reviewed Version Contracts PR into the main branch establishes the **approval** in Git. That commit records the exact files and versions for the release. Each included contract now has a new baseline for future comparisons.

**Approval and publication are separate operations.** For contracts managed entirely in Git, the release workflow ends here.

## 6. Publish the approved contracts

Acme opts both contracts into npm publication. A separate workflow publishes the approved packages to GitHub Packages and reads them back to verify that the contents match the approval.

- `@acme/payments-api@3.0.0`
- `@acme/order-created@1.8.3`

Suppose Payments succeeds but the registry request for Orders times out. The workflow reports a partial delivery. On retry, Contractual checks the same approved versions, skips the verified Payments package, and checks whether Orders arrived. If Orders already matches, no new upload is needed. If the registry confirms it is missing, Contractual can upload the approved package.

## 7. Consume a contract

Now you're on the Checkout team. Review the migration notes and replace any calls to `GET /legacy-payments` with `GET /payments`.

With npm configured for Acme's GitHub Packages registry and read access to the package, install the exact Payments version.

```sh
npm install --save-exact @acme/payments-api@3.0.0
```

Open `node_modules/@acme/payments-api/openapi.yaml`. The package preserves the original relative paths to `components/Money.yaml` and `common/Currency.yaml`, so both references resolve offline.

Checkout can generate a client for `POST /refunds`, validate responses, or give a coding agent the exact schema for this integration. npm handles installation, updates, and lockfiles. The consumer needs neither a producer checkout nor the Contractual CLI.

When Payments changes again, Contractual compares the next release with the approved `3.0.0` contract.
