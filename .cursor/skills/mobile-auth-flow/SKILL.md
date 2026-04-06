---
name: mobile-auth-flow
description: Authentication flow for the wallee-ai Expo app using Devise token-based auth on a Rails backend. Use when implementing login, sign-up, logout, session management, token storage, auth context, or protected API calls.
---

# Mobile Auth Flow

## Scope

This skill defines the app-specific authentication implementation for Expo + Devise token auth.

Use this skill when:
- implementing sign-in, sign-up, sign-out, or session restoration
- wiring `AuthProvider` and `useAuth()`
- handling Devise token storage and rotation
- connecting auth state to protected/public routing
- handling global unauthorized state in the client app

Do not use this skill for:
- general route structure and navigation conventions; see `expo-router-patterns`
- general file placement conventions; see `expo-project-conventions`
- API client request construction for non-auth endpoints; see `rails-api-client`
- query/cache strategy for non-auth server data; see `mobile-state-management`

## Stack

- **Backend**: Rails + Devise with token-based authentication
- **Token storage**: `expo-secure-store`
- **State**: React Context via `AuthProvider`
- **Routes**: `(public)/login`, `(public)/sign-up` -> `(protected)/`

## Token Strategy

Devise returns authentication headers on successful sign-in and sign-up. The app persists those headers and sends them on every authenticated request.

Required Devise headers:

| Header | Purpose |
|--------|---------|
| `access-token` | short-lived auth token |
| `client` | device/session identifier |
| `uid` | user identifier |

Project-specific expectations:
- persist all three values together
- treat partial token state as invalid
- always persist rotated `access-token` values from later responses

## Storage Boundary

Keep auth token persistence in `lib/auth/storage.ts`.

This layer owns:
- reading persisted tokens on app launch
- writing the token triple after sign-in or sign-up
- clearing tokens on sign-out or unauthorized session loss

Keep token persistence out of screens, route files, and generic data hooks.

## Auth Context

Auth state lives in `AuthProvider` as React Context, not in TanStack Query.

`AuthProvider` owns:
- `user`
- `session`
- `isLoading` during session restoration
- `signIn()`
- `signUp()`
- `signOut()`

`useAuth()` should throw if it is used outside `AuthProvider`.

## Session Restoration

On app launch:
1. read tokens from secure storage
2. if a complete token triple exists, validate it against Devise
3. if validation succeeds, hydrate `session` and `user`
4. if validation fails, clear tokens and treat the user as signed out
5. finish auth bootstrapping without blocking forever

While auth is unresolved, route guards should avoid rendering the wrong public or protected tree.

## Auth Actions

Expected behavior:
- `signIn()`: call the auth API, persist tokens, set `session`, set `user`
- `signUp()`: same flow as sign-in
- `signOut()`: attempt remote sign-out, but always clear local session state in `finally`

Local sign-out must complete even if the network request fails.

## Auth API Calls

Keep auth-specific requests in `lib/auth/api.ts`.

This module owns:
- sign-in
- sign-up
- sign-out
- session validation
- extraction of Devise auth headers from responses

Project-specific expectations:
- auth endpoints may use raw `fetch` because they run before or during session establishment
- auth responses should return both user data and the token triple
- sign-up payloads should stay Rails-compatible, including `password_confirmation`

## API Client Integration

Token injection and header rotation for normal authenticated API requests are handled by `lib/api/client.ts`. See `rails-api-client`.

The shared client should:
- read tokens from `lib/auth/storage.ts`
- attach `access-token`, `client`, and `uid`
- persist rotated auth headers from responses

Auth-specific endpoints remain in `lib/auth/api.ts`.

## Global Unauthorized Handling

When the app determines that the session is unauthorized:
- clear persisted tokens
- clear in-memory auth state
- redirect the user to `/(public)/login`

Do not leave stale authenticated UI visible after confirmed unauthorized state.

The exact error propagation can vary, but the auth layer owns the signed-out transition.

## File Organization

- `lib/auth/storage.ts`: SecureStore token helpers
- `lib/auth/api.ts`: sign-in, sign-up, sign-out, validate-session requests
- `lib/providers/AuthProvider.tsx`: auth context and `useAuth()`
- `lib/api/client.ts`: shared client that injects and rotates Devise headers

## Devise Endpoint Reference

| Action | Method | Rails Endpoint |
|--------|--------|---------------|
| Sign in | POST | `/auth/sign_in` |
| Sign up | POST | `/auth` |
| Sign out | DELETE | `/auth/sign_out` |
| Validate token | GET | `/auth/validate_token` |
| Reset password | POST | `/auth/password` |

These are the default `devise_token_auth` mount paths at `/auth`. Adjust if the backend mounts them elsewhere.

## Route Integration

Auth state integrates with routing in two places:
- root-level redirect logic that sends users to the correct public or protected flow
- protected layout guards that block direct entry to authenticated routes

Those route behaviors should follow `expo-router-patterns`, but `AuthProvider` remains the source of truth for session state.

## Provider Composition

`AuthProvider` wraps route content inside `QueryProvider` and above screens that consume auth state.

Typical provider order:
1. `QueryProvider`
2. `AuthProvider`
3. other app-level providers

## Review Checklist

Before finishing auth work, verify:
- tokens are stored only in `expo-secure-store`
- `access-token`, `client`, and `uid` are persisted together
- rotated Devise headers are persisted from responses
- session restoration validates stored tokens before trusting them
- sign-out clears local state even if the network request fails
- unauthorized state clears the session and returns the user to `/(public)/login`
- route guards use auth context rather than duplicating session logic elsewhere
- non-auth backend requests still go through `rails-api-client`
