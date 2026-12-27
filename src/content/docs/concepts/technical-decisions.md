Contractual makes a number of decisions about how contracts are compared, versioned, and distributed. Some of these decisions can lead to results that initially seem surprising. This page explains why they work the way they do.

> This page describes the upcoming beta of Contractual.

## Why are contracts versioned independently?

A repository can contain multiple APIs, event schemas, and other contracts, each with its own consumers and rate of change.

Consider a repository containing three contracts.

| Contract | Change | Version |
| --- | --- | --- |
| Payments API | Removed an endpoint | `2.4.0` → `3.0.0` |
| Order Created | Updated documentation | `1.8.2` → `1.8.3` |
| Inventory API | None | `4.1.0` |

If all three contracts shared a version, consumers of Inventory would see a major release despite nothing changing in their contract.

Contractual assigns each contract its own semantic version, changelog, and release history. Multiple contracts can still be released together.

This also means that deploying a new version of an application does not necessarily require releasing a new version of its contracts.

## Why does Contractual compare contracts twice?

There are two questions developers typically have when reviewing a contract change.

- Does this pull request introduce a breaking change?
- Does the next release contain a breaking change?

These questions can have different answers.

Suppose the last approved version of the Payments API is `2.4.0`. Since then, two pull requests have been opened.

| Pull request | Change | Status |
| --- | --- | --- |
| #467 | Remove `GET /legacy-payments` | Merged |
| #482 | Add `POST /refunds` | Under review |

The developer working on #482 has introduced a compatible change. However, anyone upgrading from `2.4.0` will also encounter the removed endpoint.

Contractual performs two comparisons to account for this.

| Comparison | From | To |
| --- | --- | --- |
| Pull request | PR merge base | PR head |
| Release | Last approved contract | Proposed merge result |

The first determines whether the pull request introduces a breaking change. The second determines the minimum version increment required for the upcoming release.

### What happens if I remove something that hasn't been released yet?

Consider the opposite situation.

A developer adds an endpoint and merges it into `main`. Before the next release, another developer removes it.

The second pull request introduces a breaking change relative to `main`. However, consumers of the last approved contract have never seen that endpoint.

With `fail-on-breaking` enabled, the pull request fails the compatibility check, even though the release comparison finds no structural change from removing that endpoint.

This distinction allows teams to enforce compatibility during development while calculating release versions against what they previously approved.

## Why do I need changesets if Contractual can detect breaking changes?

Contractual can determine that an endpoint was removed. It cannot determine why it was removed, which endpoint replaces it, or how consumers should migrate.

A changeset captures that information alongside the proposed version increment.

For example, a changeset for the Payments API might contain the following explanation.

> Removes the deprecated `GET /legacy-payments` endpoint. Consumers should migrate to `GET /payments`, which supports pagination and filtering.

Compatibility analysis establishes the minimum required version increment. Changesets communicate the author's intent and provide the content for the changelog.

If a change requires a major release but the author requests a minor release, Contractual reports the discrepancy. The author must resolve it before the release can proceed.

Similarly, requesting a major release does not override a failing compatibility check.

### What if there's already a changeset requesting a major release?

An existing major changeset may satisfy the version requirement for subsequent changes. Those changes still need an explanation.

You can add another changeset or amend an existing one to describe the additional work.

Contractual checks both whether the requested version increment is sufficient and whether the changes introduced by the pull request are documented.

## How are multiple changesets combined?

A contract receives a single version increment per release, determined by the highest requested increment among its pending changesets.

Given a contract at `2.4.0`, the following combinations produce different releases.

| Pending changesets | Next version |
| --- | --- |
| Patch, patch | `2.4.1` |
| Patch, minor | `2.5.0` |
| Minor, minor | `2.5.0` |
| Major, minor, patch | `3.0.0` |

All changeset descriptions are included in the changelog.

This allows developers to describe their changes independently without coordinating version numbers or predicting which other pull requests will be included in the release.

The resulting increment must still satisfy the minimum required by the release comparison.

## Why does compatibility depend on how a schema is used?

Consider the following change to a schema in an OpenAPI 3.1 document.

```diff
- type: integer
+ type: [integer, string]
```

Whether this is a breaking change depends on who produces the value and who consumes it.

For a request, the server now accepts additional values. Existing clients can continue sending integers.

For a response, the server can now return a string to clients that previously expected an integer.

| Schema change | Request | Response |
| --- | --- | --- |
| Accept more possible values | Compatible | Breaking |
| Accept fewer possible values | Breaking | Compatible |

This becomes particularly important when a schema is shared between multiple operations through `$ref`.

Changing a shared component can be compatible in one operation and breaking in another. Contractual evaluates the change in the context of each usage.

It also follows local references when comparing contracts. Editing a nested schema can change the behavior of an API even when its main `openapi.yaml` file remains untouched.

## Why are releases approved in Git?

The latest commit on `main` may contain several changes that have yet to be released.

Using that commit as the release baseline would cause Contractual to lose track of those changes as soon as they were merged.

Instead, Contractual prepares a **Version Contracts** pull request containing the proposed versions, changelogs, and release metadata.

Until that proposal is reviewed and merged, the previous approval remains the comparison baseline.

For example, if Payments `3.0.0` is awaiting approval, subsequent changes are still evaluated against `2.4.0`. Once the release is approved, future comparisons use `3.0.0`.

Keeping approvals in Git gives teams a reviewable history of exactly which contract files were approved for each version. It also allows teams to manage contracts without operating a separate registry.

## Why are approval and publication separate?

Publishing to an external registry can fail for reasons unrelated to the contract itself.

Suppose Acme approves two contracts in the same release.

- `@acme/payments-api@3.0.0`
- `@acme/order-created@1.8.3`

The Payments package is published successfully, but the request to publish Orders times out.

Did the registry receive the second package before the connection failed?

Contractual checks the registry before attempting publication again.

| Registry state | Behavior |
| --- | --- |
| The approved version exists and its contents match | Skip publication |
| The approved version is confirmed to be absent | Publish and verify |
| The version exists with different contents | Stop and report a conflict |
| The registry state cannot be determined | Stop and report the failure |

Retries use the original approved release, even if additional changes have since been merged into `main`.

This allows publication to recover without creating new versions, repeating the approval process, or accidentally publishing unrelated changes.

For teams that manage their contracts entirely in Git, publication is optional.

## Why use existing package managers?

Consuming a contract introduces many of the same requirements as consuming a software dependency.

Developers need to select versions, reproduce installations, review updates, and control when an application adopts a new release.

Package managers already provide these capabilities.

For example, a developer on the Checkout team can install a specific version of the Payments contract using npm.

```sh
npm install --save-exact @acme/payments-api@3.0.0
```

The installed package preserves the original contract files and their relative references. Developers can use those files with their existing code generators, validators, and testing tools.

npm manages dependency resolution, installation, and lockfiles. Contractual manages the lifecycle of the contract being distributed.

Consumers can adopt published contracts without installing the Contractual CLI or cloning the producer's repository.

### Does installing a contract version guarantee compatibility with a running service?

No.

Installing Payments `2.4.0` gives Checkout a reproducible copy of the schema for that version. It does not guarantee that the running Payments service still implements it.

Likewise, publishing Payments `3.0.0` does not automatically upgrade Checkout.

Teams still need to coordinate deployments, migrations, and the removal of deprecated functionality. Contractual gives them a record of what changed, when it was approved, and which consumers may be affected.
