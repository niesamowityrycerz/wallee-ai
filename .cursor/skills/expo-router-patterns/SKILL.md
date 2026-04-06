---
name: expo-router-patterns
description: Navigation and routing patterns for Expo Router in the wallee-ai app. Use when creating screens, layouts, navigation flows, deep links, modals, tabs, protected routes, or working with route parameters and typed routes.
---

# Expo Router Patterns

## Scope

This skill defines the app-specific routing and navigation patterns for Expo Router.

Use this skill when:
- creating or changing layouts, tabs, stacks, groups, modals, or deep links
- adding protected or public routes
- deciding how to pass params between screens
- implementing route guards or auth redirects
- working with typed routes and dynamic segments

Do not use this skill for:
- general file placement or naming outside routing; see `expo-project-conventions`
- auth token/session implementation details; see `mobile-auth-flow`
- server-state and cache behavior after navigation; see `mobile-state-management`

## Overview

wallee-ai uses Expo Router v6 with typed routes and file-based routing. Every file in `app/` becomes a route. The app URL scheme is `walleeai://`.

## Route File Structure

Use this route model:

- `app/_layout.tsx`: root stack and top-level providers
- `app/(public)/`: unauthenticated routes such as login and sign-up
- `app/(protected)/`: authenticated routes
- `app/(protected)/(tabs)/`: main authenticated tab navigator
- `app/(protected)/wallet/[id].tsx`: wallet detail routes
- `app/(protected)/transaction/[id].tsx`: transaction detail routes
- `app/modal.tsx`: global modal route

Route groups are structural only and do not affect the URL.

## Layout Patterns

### Root Layout

The root layout owns top-level providers and the root stack.

Use it to:
- mount global providers
- register public and protected route groups
- register top-level modal presentations
- run top-level auth redirect logic when needed

### Public Layout

Use a simple stack for unauthenticated routes.

### Protected Layout

The protected layout guards all authenticated child routes.

Use it to:
- block access when there is no session
- render nothing or a loading placeholder while auth state is unresolved
- host nested navigators such as `(tabs)`

Protected-route session logic should follow `mobile-auth-flow`.

### Tab Layout

`(tabs)` lives inside `(protected)` and defines the main authenticated tab navigator.

Common tabs include:
- `index.tsx`
- `wallets.tsx`
- `activity.tsx`
- `settings.tsx`

### Group Layouts

Use route groups `(groupName)` for logical grouping without affecting the URL.

- `(public)` — unauthenticated: login, sign-up
- `(protected)` — authenticated: all app content
- `(tabs)` — tab navigator inside `(protected)`

Each group can have its own `_layout.tsx` that defines the navigator type.

## Navigation

### Typed Navigation

With typed routes enabled:

- prefer typed `href` values
- use `Link` for declarative inline navigation
- use `router.push()` or `router.replace()` for imperative flows
- use `replace()` for redirects and auth transitions
- use `back()` only when a back stack is expected

### Route Parameters

Use `useLocalSearchParams` for:
- dynamic segments such as `[id]`
- search params such as filters, tabs, or sort state

Keep param typing explicit when values are required or optional.

### Passing Data Between Screens

Prefer passing stable identifiers via route params and fetching data in the destination screen.

Avoid passing serialized objects through navigation params. Let the destination screen load the resource, usually through `mobile-state-management` patterns.

## Modals

Declare modal presentation in a layout and navigate to modal routes normally.

Use:
- `app/modal.tsx` for global modal routes
- feature-specific modal routes inside `(protected)` when the modal belongs to authenticated app flow

Choose global versus feature-local modal placement based on reach:
- global modal if it can be opened from multiple unrelated areas
- feature-local modal if it belongs to one authenticated flow

## Protected Routes

Auth gating uses two complementary mechanisms:

1. **Root layout redirect** — handles initial routing based on session state
2. **`(protected)/_layout.tsx` guard** — prevents direct navigation to protected routes

This two-layer approach is intentional.

Use root redirect logic to:
- send signed-out users toward `(public)`
- send signed-in users away from public auth screens

Use `(protected)/_layout.tsx` to:
- independently guard protected navigation
- handle direct navigation or deep-link entry into protected routes

Keep the auth behavior aligned with `mobile-auth-flow`.

## Deep Linking

The app scheme is `walleeai://`.

Expo Router maps deep links to file routes automatically. Important examples:
- `walleeai:///` -> authenticated home flow
- `walleeai:///wallet/abc123` -> wallet detail route
- `walleeai:///login` -> public login route

When changing route structure, verify that deep links still land in the correct public or protected flow.

## Screen Options

Set per-screen navigation options close to the route screen when the configuration is screen-specific.

Keep screen options focused on title, header behavior, and presentation details rather than business logic.

## Error Handling

Use route-level error boundaries for route failures that should render a safe fallback UI instead of crashing navigation.

Error-boundary fallbacks should:
- explain the failure in a user-safe way
- offer a recovery path such as going back or returning home
- avoid leaking implementation detail unless it is a development-only view

## Conventions Checklist

- Every route group has a `_layout.tsx`
- Screen files are `kebab-case.tsx`
- Dynamic segments use `[param].tsx`
- Modals are declared in root layout with `presentation: 'modal'`
- Data is passed via route params (IDs only), not serialized objects
- Public routes live in `(public)/`, protected in `(protected)/`
- Auth redirect in root layout + guard in `(protected)/_layout.tsx`
- Deep links are tested on both platforms
