## PATCH Position (line item)

Updates a single position (line item) on a `ready` transaction. Send only the fields you want to change — all are optional, but at least one must be provided. Uses the same [Authentication](#authentication) headers as the transaction update above.

### Endpoint

```
PATCH /api/v1/users/:user_id/transactions/:transaction_id/positions/:id
PUT   /api/v1/users/:user_id/transactions/:transaction_id/positions/:id
```

`PATCH` and `PUT` behave the same for this resource.

### Path Parameters

| Parameter          | Type    | Required | Description                    |
|--------------------|---------|----------|--------------------------------|
| `user_id`          | integer | Yes      | ID of the authenticated user   |
| `transaction_id`   | integer | Yes      | ID of the transaction          |
| `id`               | integer | Yes      | ID of the position             |

> The position must belong to the given transaction, and the transaction must belong to the authenticated user.

### Request Body (JSON)

| Field              | Type          | Description                                                |
|--------------------|---------------|------------------------------------------------------------|
| `name`             | string        | Position name                                              |
| `quantity`         | float         | Quantity; must be greater than 0 if provided               |
| `unit_price`       | float         | Price per unit                                             |
| `total_discount`   | float / null  | Discount for this position; `null` clears the discount   |
| `category`         | string        | One of the predefined categories (same as GET transaction) |

`total_price` is **not** accepted in the body. It is computed and stored as `quantity × unit_price − total_discount` whenever the position is saved.

### Transaction totals (side effects)

After a successful update, the API may refresh header-level totals on the parent transaction:

- **`transaction.total_price` in the response** (see below) is the same value as the transaction’s stored **`amount`**. It is recalculated as the **sum of every position’s `total_price`** when you change **`quantity`**, **`unit_price`**, or **`total_discount`** on this position (because those inputs affect the line total).
- **`transaction.total_discount` in the response** matches the transaction’s stored **`total_discount`**. It is recalculated as the **sum of every position’s `total_discount`** when you change **`total_discount`** on this position.

If you only change fields that do not affect those rules (e.g. `name` or `category` alone), the parent transaction’s `amount` and `total_discount` are left unchanged.

### 200 OK

The body includes the updated position fields at the root, plus a **`transaction`** object with the current header totals after the update. The `transaction.total_price` and `transaction.total_discount` fields are always numbers (never `null`).

```json
{
  "id": 1,
  "name": "Whole Milk",
  "quantity": 2.0,
  "unit_price": 1.49,
  "total_price": 2.48,
  "total_discount": 0.5,
  "category": "dairy",
  "created_at": "2026-04-01T10:00:00.000Z",
  "updated_at": "2026-04-04T12:45:00.000Z",
  "transaction": {
    "total_price": 45.9,
    "total_discount": 2.5
  }
}
```

#### Field Reference (position response — root)

| Field             | Type            | Description                                                |
|-------------------|-----------------|------------------------------------------------------------|
| `id`              | integer         | Position ID                                                |
| `name`            | string          | Position name                                              |
| `quantity`        | float           | Quantity                                                   |
| `unit_price`      | float           | Price per unit                                             |
| `total_price`     | float           | Line total: `quantity × unit_price − total_discount`       |
| `total_discount`  | float / null    | Discount applied to this position                          |
| `category`        | string          | Category code                                              |
| `created_at`      | ISO 8601 string | Creation timestamp                                         |
| `updated_at`      | ISO 8601 string | Last update timestamp                                      |
| `transaction`     | object          | Snapshot of parent transaction totals (see below)          |

#### Field Reference (`transaction` object)

| Field             | Type            | Description                                                |
|-------------------|-----------------|------------------------------------------------------------|
| `total_price`     | float           | Same as the transaction **`amount`**: overall total after line items; always present (never `null`) |
| `total_discount`  | float           | Same as the transaction **`total_discount`**: sum of line discounts when synced; always present (never `null`) |

### 403 Forbidden

Same as transaction update: `user_id` must match the authenticated user.

### 404 Not Found

Returned when the transaction or position does not exist for the user.

```json
{ "error": "Transaction not found" }
```

```json
{ "error": "Position not found" }
```

### 422 Unprocessable Entity

Returned when validation fails (e.g. empty body, invalid category) or the transaction status is not `ready`.

```json
{
  "errors": {
    "": ["at least one field must be provided"]
  }
}
```

```json
{
  "errors": {
    "status": ["transaction must have status 'ready' to be edited"]
  }
}
```