---
name: mobile-state-management
description: Patterns for server state with TanStack Query and local state with React Context in the wallee-ai Expo app. Use when fetching data from the Rails API, managing cache, creating context providers, handling loading/error states, or implementing optimistic updates.
---

# Mobile State Management

## Scope

This skill defines the mobile app's implementation patterns for state management.

Use this skill when:
- building or updating TanStack Query hooks
- deciding between Query, Context, and local component state
- adding cache invalidation, optimistic updates, or pagination
- introducing provider-based app state
- handling loading, error, empty, and refresh states in mobile screens

Do not use this skill for:
- auth token storage, session restoration, or logout behavior; see `mobile-auth-flow`
- request construction or Rails response typing; see `rails-api-client`
- naming and file-placement conventions; see `expo-project-conventions`

## State Model

| State Type | Use |
|-----------|-----|
| **Server state** | Rails-backed data, remote resources, cached async data |
| **Shared local app state** | Preferences and shared non-server state |
| **Ephemeral UI state** | Screen-local toggles, form input, modal visibility |

Choose tools as follows:
- TanStack Query for all Rails-backed state
- React Context for shared non-server state
- `useState` or `useReducer` for screen-local state

## Project-Specific Patterns

### Query Provider

- Create one shared `QueryClient` in `lib/providers/QueryProvider.tsx`
- Wrap the app root with `QueryProvider`
- `AuthProvider` lives inside `QueryProvider`
- Do not create per-screen or per-feature `QueryClient` instances

### Mobile Lifecycle

This app is mobile-first. Do not rely on web-oriented assumptions.

- Keep `refetchOnWindowFocus` disabled
- Reconnect/refocus behavior should be wired through React Native `AppState`
- If query freshness on app resume matters, integrate `focusManager` in `QueryProvider`

### Query Keys

- Store key factories in `lib/api/queryKeys.ts`
- Use stable, serializable values only
- Include filters or params in the key when they change the response
- Keep key naming consistent: `all`, `lists`, `list`, `details`, `detail`

### Query Hooks

- Put reusable query and mutation hooks in `hooks/`
- Query hooks call `apiClient` from `rails-api-client`
- Do not use raw `fetch` in query hooks
- Use `enabled` for dependent queries so hooks do not execute with missing params

### Screen Consumption

Query-driven screens should explicitly handle:
- initial loading
- error state with retry
- empty state
- success state
- pull-to-refresh or refetch state where relevant

Keep route files thin. Screens should compose hooks and UI, not implement caching infrastructure.

## Cache Update Strategy

Default behavior:
- if a mutation returns the updated resource, write it into the relevant detail cache
- invalidate affected list queries after create, update, or delete
- use optimistic updates only when immediate feedback matters and rollback is straightforward

Guidelines:
- prefer targeted invalidation over broad invalidation
- cancel affected queries before optimistic updates
- store previous cache state when rollback is needed
- after optimistic mutation settlement, re-sync the affected keys

## Pagination

- Use `useInfiniteQuery` for paginated Rails endpoints
- Pass pagination through `apiClient` params rather than hand-building query strings
- Keep the page cursor or page number in the query function, not in Context

## React Context

Use Context for shared non-server state only.

Good Context use cases:
- locale or currency preferences
- shared UI state that crosses route boundaries
- app-level settings that are not sourced from Rails

Do not use Context for:
- Rails collections or resources
- screen-specific mutation status
- auth secrets or session tokens

## Persistence

If shared local state must survive app restarts:
- persist non-sensitive values at the storage boundary
- use AsyncStorage for non-secret preferences
- use SecureStore only for secrets handled by `mobile-auth-flow`

If the state does not need to survive restarts, keep it in memory.

## Provider Composition

Default provider order:
1. `QueryProvider`
2. `AuthProvider`
3. other app-level providers such as settings or theme

Place providers in `lib/providers/` and follow `expo-project-conventions` for exact placement.

## Cross-Skill Boundaries

- For global 401 behavior, token rotation, and session restoration, defer to `mobile-auth-flow`
- For `apiClient`, request params, and Rails response shapes, defer to `rails-api-client`
- For file placement, imports, and route structure, defer to `expo-project-conventions`

## Anti-Patterns

- storing server state in Context
- duplicating the same backend resource in Query and Context
- skipping `enabled` on dependent queries
- broad `invalidateQueries()` calls without a targeted key
- raw `fetch` inside reusable query hooks
- provider state for concerns that are only local to one screen

## Review Checklist

Before finishing state-management work, verify:
- server state uses TanStack Query rather than Context
- query keys are centralized and stable
- hooks live outside screens
- mutation cache updates target the correct detail and list keys
- loading, error, empty, and refresh states are covered
- persisted state uses the correct storage boundary
- auth concerns were delegated to `mobile-auth-flow`
- API concerns were delegated to `rails-api-client`
