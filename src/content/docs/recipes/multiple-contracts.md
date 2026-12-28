The same repository can own an OpenAPI document for Payments and a JSON Schema for the Order Created event. Each keeps its own source path, version and changelog.

## Add a JSON Schema

Start in a workspace that already contains `payments-api`. From the repository root, create a directory for the event.

```sh
mkdir -p schemas
```

Save this file as `schemas/order.schema.json`.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "Order Created",
  "description": "Sent after the order has been saved.",
  "type": "object",
  "required": ["orderId"],
  "properties": { "orderId": { "type": "string" } }
}
```

Register the event and list the contracts.

```sh
contractual contract add --name order-created --path schemas/order.schema.json --initial-version 1.8.2 --yes
contractual contract lint order-created
contractual contract list
```

If Payments is at `2.4.0` and neither contract has a package manifest, you'll see the following.

```text
order-created 1.8.2 Git-only
payments-api 2.4.0 Git-only
```

Commit the registration and approve the initial version before proposing a new increment for this contract.

## Declare who uses each contract

Add these services to the root `contractual.yaml`. If the file already has a `services` list, extend it.

```yaml
services:
  - name: payments
    provides: [payments-api]
  - name: orders
    provides: [order-created]
  - name: checkout
    consumes: [payments-api, order-created]
```

Run `contractual project status`. You should see Checkout listed as a consumer of both contracts. The declaration helps reviewers identify whom to contact. You'll still need to check which endpoints or fields Checkout actually uses.

## Review the versions together

Suppose two changes are ready for release. Payments removes a legacy endpoint, and Orders corrects a guide shipped with its schema. Record a major changeset for Payments and a patch for Orders.

```sh
contractual changeset plan
```

```text
order-created 1.8.2 -> 1.8.3
payments-api 2.4.0 -> 3.0.0
```

The team can approve both versions in one pull request. If the Payments request is insufficient, correct it before applying the proposal. Contractual leaves the Orders version alone until the whole proposal passes.

To distribute just one of the contracts, [set up a package](/packages/export/) in that contract’s directory. The other can stay in Git.
