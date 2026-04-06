# PATCH Update Transaction

Updates an existing transaction for the authenticated user. Only transactions with status `ready` can be edited. Send only the fields you want to change — all fields are optional.

## Endpoint

```
PATCH /api/v1/users/:user_id/transactions/:id
```

## Authentication

Uses **DeviseTokenAuth** token-based authentication. All four headers are required on every request.

| Header         | Description                      |
|----------------|----------------------------------|
| `access-token` | Token returned after sign-in     |
| `token-type`   | Always `Bearer`                  |
| `client`       | Client ID returned after sign-in |
| `uid`          | User's email address             |

## Path Parameters

| Parameter | Type    | Required | Description                  |
|-----------|---------|----------|------------------------------|
| `user_id` | integer | Yes      | ID of the authenticated user |
| `id`      | integer | Yes      | ID of the transaction        |

> `user_id` in the path must match the authenticated user's ID, otherwise the request is rejected with `403 Forbidden`.

## Request Body (JSON)

All fields are optional, but at least one must be provided.

| Field              | Type          | Description                                        |
|--------------------|---------------|----------------------------------------------------|
| `name`             | string        | Name/title of the transaction                      |
| `amount`           | float         | Total transaction amount                           |
| `currency`         | string        | One of: `pln`, `usd`, `eur`, `gbp`                |
| `transaction_date` | date          | Format: `YYYY-MM-DD`                               |
| `store_name`       | string / null | Name of the store; send `null` to clear            |
| `store_address`    | string / null | Address of the store; send `null` to clear         |
| `total_discount`   | float / null  | Total discount applied; send `null` to clear       |

### Example Request Body

```json
{
  "name": "Weekly groceries",
  "amount": 55.00,
  "store_address": "ul. Kwiatowa 1, Warsaw"
}
```

## Response

### 200 OK

```json
{
  "id": 42,
  "name": "Weekly groceries",
  "amount": 55.00,
  "currency": "pln",
  "transaction_date": "2026-04-01",
  "store_name": "Biedronka",
  "store_address": "ul. Kwiatowa 1, Warsaw",
  "total_discount": 0.0,
  "status": "ready",
  "created_at": "2026-04-01T10:00:00.000Z",
  "updated_at": "2026-04-04T12:30:00.000Z"
}
```

#### Field Reference

| Field              | Type          | Description                                   |
|--------------------|---------------|-----------------------------------------------|
| `id`               | integer       | Transaction ID                                |
| `name`             | string / null | Transaction name                              |
| `amount`           | float / null  | Total transaction amount                      |
| `currency`         | string / null | Currency code                                 |
| `transaction_date` | date / null   | Date of the transaction (`YYYY-MM-DD`)        |
| `store_name`       | string / null | Name of the store                             |
| `store_address`    | string / null | Address of the store                          |
| `total_discount`   | float / null  | Total discount applied                        |
| `status`           | string        | Always `ready` for editable transactions      |
| `created_at`       | datetime      | ISO 8601 creation timestamp                   |
| `updated_at`       | datetime      | ISO 8601 last-updated timestamp               |

### 403 Forbidden

Returned when `user_id` in the path does not match the authenticated user.

```json
{ "error": "Forbidden" }
```

### 404 Not Found

Returned when no transaction with the given `id` exists for the user.

```json
{ "error": "Transaction not found" }
```

### 422 Unprocessable Entity

Returned when input validation fails or the transaction status is not `ready`.

```json
{
  "errors": {
    "currency": ["must be one of: pln, usd, eur, gbp"]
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

```json
{
  "errors": {
    "": ["at least one field must be provided"]
  }
}
```
