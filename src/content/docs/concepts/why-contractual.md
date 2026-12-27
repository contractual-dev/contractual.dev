## What can your consumers rely on?

A frontend application depends on the responses of a backend API. A microservice depends on the structure of an event another service publishes. A third-party integration depends on the request and response formats of a public API.

These are **contracts**. Teams often describe them with OpenAPI or JSON Schema. As more services, teams, and repositories depend on a contract, it gets harder to tell which changes existing consumers can handle.

**Contractual is an open-source schema lifecycle manager** that helps developers and coding agents review changes to contracts, version them independently, and communicate releases to consumers.

## A valid schema can still break consumers

Acme's Payments API returns a payment identifier. Its OpenAPI 3.1 response schema guarantees that `id` is an integer.

```yaml
type: object
required: [id]
properties:
  id:
    type: integer
```

Checkout reads that response with a parser that expects an integer. A developer introduces support for string identifiers.

```diff
 properties:
   id:
-    type: integer
+    type: [integer, string]
```

The updated OpenAPI document is valid. Payments can pass all its tests. But now the API can send a response that Checkout's parser rejects.

```diff
- { "id": 42 }
+ { "id": "42" }
```

The old contract guaranteed that every identifier would be an integer. The new one allows both types.

The same edit has a different effect depending on who reads the data.

| Change | Effect on existing clients |
| --- | --- |
| Accept integers or strings in a request | **Compatible.** Clients can keep sending integers. |
| Return integers or strings in a response | **Breaking.** Clients may receive a string they cannot parse. |

Contractual compares revisions of the schema to identify changes to those guarantees. To check how a particular client behaves, run its parser against the new response.

## Contracts have their own lifecycle

A single repository can contain several contracts that evolve independently. Consider one release of Acme's commerce platform.

| Contract | Change | Version |
| --- | --- | --- |
| Payments API (OpenAPI) | Breaking change | `2.4.0` → `3.0.0` |
| Order Created event (JSON Schema) | Docs fix | `1.8.2` → `1.8.3` |
| Inventory API (OpenAPI) | Unchanged | `4.1.0` |

Contractual manages semantic versions and changelogs for each contract. The Checkout team can see that Payments needs a migration review even if the application ships several times a day.

## Breaking changes are sometimes intentional

Removing a deprecated endpoint or redesigning an API may require a breaking change. Reviewers need to know why the team wants to make it, how consumers should migrate, and which version should communicate the change.

A **changeset** records the affected contracts, the intended version increments, and a human-readable explanation alongside the implementation. Reviewers can assess that intent together with Contractual's compatibility findings. Recording an intentional break does not waive a failed compatibility check.

## Contracts are dependencies

When an application depends on a library, its package manager lets the team select a version, inspect updates, and reproduce the same installation across environments.

The **next beta** extends that workflow to contracts. In Acme's example, the Checkout team can install a specific version of the Payments schema after the producer publishes it to GitHub Packages. The package name below is illustrative.

```sh
npm install --save-exact @acme/payments-api@3.0.0
```

The package includes the original schema and its local references. Checkout can use them to generate a client, validate responses, or build test fixtures without cloning the Payments repository or installing Contractual. Teams can also keep their versioned contracts entirely in Git.

## Contracts in the age of coding agents

A coding agent can update an API, regenerate its types, and adapt its tests in one pull request. The consumers may live in repositories the agent has never seen.

A versioned contract gives the developer and the agent a shared record of what consumers could rely on before the edit. They can run the same deterministic compatibility check and use its findings to decide what to test. In Checkout's case, the next test can be as small as passing `{"id": "42"}` to the existing parser.

[See how Contractual takes a change from pull request to package.](/concepts/release-flow/)
