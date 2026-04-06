---
name: rails-api-client
description: HTTP API client for communicating with the Rails backend in the wallee-ai Expo app. Use when making API calls, defining endpoints, handling API errors, parsing Rails responses, configuring base URL, or creating typed request/response helpers.
---

# Rails API Client

## Scope

This skill defines the app-specific HTTP client conventions for talking to the Rails backend.

Use this skill when:
- adding or changing backend requests
- shaping typed request and response helpers
- handling Rails response conventions
- adding params, pagination, or request payloads
- integrating auth headers into the shared client

Do not use this skill for:
- login, logout, token storage, or session restoration; see `mobile-auth-flow`
- query hooks, caching, invalidation, or optimistic updates; see `mobile-state-management`
- general project structure or file placement outside API concerns; see `expo-project-conventions`

## Architecture

- `lib/api/client.ts`: core shared HTTP client
- `lib/api/types.ts`: shared response shapes such as pagination envelopes
- `lib/api/queryKeys.ts`: query key factories consumed by query hooks

The shared client is the single gateway to the Rails backend for normal backend requests.

## Base URL Configuration

Keep the API base URL in runtime config, typically via `expo-constants`.

Project expectations:
- backend endpoints are versioned under `/api/v1`
- app code should never hardcode the API base URL inline
- requests should be written against relative paths and resolved through the shared config

## Client Responsibilities

The shared client should:
- build URLs from the configured base URL plus a relative path
- expose typed methods such as `get`, `post`, `put`, `patch`, and `delete`
- serialize JSON request bodies when present
- build query strings from a `params` object
- attach auth headers from `mobile-auth-flow` storage when a session exists
- persist rotated Devise auth headers from responses
- parse JSON responses
- handle `204 No Content` responses cleanly
- throw a consistent error shape for non-OK responses

## Request Shape

The client request options should support:
- `body`
- `params`
- custom headers when needed
- the normal fetch options that make sense for the shared client

For JSON requests:
- send `Accept: application/json`
- send `Content-Type: application/json` unless the request format requires something else

## Auth Header Integration

For authenticated requests, the shared client reads tokens from `lib/auth/storage.ts` and attaches:
- `access-token`
- `client`
- `uid`

If Devise rotates auth headers, the client should persist the updated values through the auth storage layer.

Auth-specific requests such as sign-in, sign-up, sign-out, and token validation stay in `lib/auth/api.ts`.

## Rails Response Conventions

| Pattern | Rails Side | Client Type |
|---------|-----------|-------------|
| Single resource | `render json: @wallet` | `apiClient.get<Wallet>(...)` |
| Collection | `render json: @wallets` | `apiClient.get<Wallet[]>(...)` |
| Paginated | custom envelope with `meta` | `apiClient.get<PaginatedResponse<Wallet>>(...)` |
| Create/Update | `render json: @wallet, status: :created` | `apiClient.post<Wallet>(...)` |
| Delete | `head :no_content` | `apiClient.delete(...)` returning `void` |

Model responses explicitly:
- single resources as typed entities
- collections as typed arrays
- paginated responses as typed envelopes
- delete responses as `void`

## Query Params and Payloads

Pass filters and pagination via a `params` object rather than manual string concatenation.

Rails expectations:
- use `snake_case` for query params
- use Rails-compatible key names in backend-facing request bodies
- omit undefined params rather than sending placeholders

## Error Handling

The client should convert failed responses into a consistent error shape.

Recommended behavior:
- parse JSON error bodies when available
- surface Rails errors predictably
- preserve HTTP status information
- let `mobile-auth-flow` own the sign-out transition for unauthorized sessions

## File Organization

- `lib/api/client.ts`: shared request helper and exported client methods
- `lib/api/types.ts`: pagination and shared API response types
- `lib/api/queryKeys.ts`: query key factories used by `mobile-state-management`

Keep resource-specific hooks out of `lib/api/`; they belong in `hooks/`.

## Cross-Skill Boundaries

- `mobile-auth-flow` owns auth storage, auth endpoints, token restoration, and unauthorized redirects
- `mobile-state-management` owns query hooks, invalidation, optimistic updates, and cache usage
- `expo-project-conventions` owns general file placement and naming

## Review Checklist

Before finishing API client work, verify:
- backend requests go through `apiClient` unless the request is auth-specific
- response types are explicit
- params and backend payloads use Rails-compatible `snake_case`
- `204 No Content` responses are handled intentionally
- auth header rotation still flows through `mobile-auth-flow`
- hooks consuming the client still follow `mobile-state-management`
