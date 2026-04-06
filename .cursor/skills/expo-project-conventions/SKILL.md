---
name: expo-project-conventions
description: Enforces the wallee-ai Expo mobile app conventions for project structure, routing, file placement, naming imports, forms, validation file organization, and TypeScript module patterns. Use when creating, editing, refactoring, or scaffolding screens, layouts, components, hooks, utilities, schemas, providers, constants, or feature folders in the Expo app.
---

# Expo Project Conventions

## Scope

This skill defines the wallee-ai Expo app's structural conventions and file-placement decisions.

Use this skill when:
- creating or moving screens, layouts, components, hooks, providers, schemas, constants, or utilities
- deciding where new code should live
- choosing file names and module boundaries
- wiring forms, validation, i18n files, or shared UI into the existing project structure

Do not use this skill for:
- auth/session behavior; see `mobile-auth-flow`
- query/cache behavior; see `mobile-state-management`
- HTTP client details; see `rails-api-client`
- route-behavior details such as guards, tabs, deep links, or modal flows; see `expo-router-patterns`

## Project Overview

- **App**: wallee-ai — Expo SDK 54, React 19, React Native 0.81
- **Targets**: iOS and Android only (no web support)
- **Architecture**: New Architecture enabled, React Compiler enabled
- **Routing**: Expo Router with typed routes
- **Auth**: Devise token-based auth (access-token/client/uid headers)
- **Validation**: Zod (schemas) + react-hook-form + @hookform/resolvers
- **i18n**: expo-localization + i18next + react-i18next
- **Backend**: Ruby on Rails API + Devise (separate repo/service)
- **Database**: PostgreSQL (managed by Rails)

## Directory Structure

Use this as the default placement model:

- `app/`: Expo Router route files and layouts only
- `components/ui/`: reusable primitive UI components
- `components/[feature]/`: reusable feature-scoped components
- `lib/api/`: HTTP client, API errors, response helpers, query keys
- `lib/auth/`: token storage and auth-specific request logic
- `lib/i18n/`: i18n initialization and translation setup
- `lib/schemas/`: Zod schemas for forms and external input boundaries
- `lib/providers/`: app-level React providers
- `lib/utils/`: pure utility functions
- `hooks/`: reusable custom hooks
- `constants/`: static configuration and shared constants
- `types/`: shared cross-feature types only
- `locales/`: translation JSON files by language and namespace
- `assets/`: static assets such as images and fonts
- `scripts/`: dev and build scripts

Prefer the nearest existing folder that matches the concern before creating a new location.

## File Naming

| Type | Convention |
|------|-----------|
| Screens | `kebab-case.tsx` |
| Components | `PascalCase.tsx` |
| Hooks | `camelCase.ts` starting with `use` |
| Utilities | `camelCase.ts` |
| Types | `camelCase.ts` |
| Constants | `camelCase.ts` |
| API files | `camelCase.ts` |
| Context providers | `PascalCase.tsx` |
| Translation files | `camelCase.json` |

## Route Conventions

- Route files live only in app/
- Public routes live under app/(public)/
- Protected routes live under app/(protected)/
- Main authenticated tab routes live under app/(protected)/(tabs)/
- Use index.tsx for collection/list roots
- Use [id].tsx for detail routes
- Use kebab-case.tsx for route file names
- Keep route files thin; they compose hooks, providers, and UI rather than infrastructure
- Put global overlays or top-level modal routes in dedicated modal route files

For route behavior, guard logic, typed routes, modal patterns, and navigation structure, defer to `expo-router-patterns`.

## Imports

Always use the `@/` path alias for cross-folder imports.

Avoid relative imports that go up more than one level.

## Component Pattern

- Screens use default exports because Expo Router requires them
- Shared components use named exports
- Keep reusable business logic in hooks or helpers, not inline in route files

## TypeScript Conventions

- Use strict TypeScript
- Do not use any
- Prefer unknown when a value is truly uncertain
- Use type for component props
- Suffix prop types with Props
- Co-locate types with the module by default
- Move types into types/ only when shared across multiple features/files
- Use as const for static config objects
- Avoid duplicating types that can be derived from schemas or API contracts

## Barrel Exports

Avoid barrel files (`index.ts` re-exports) in most directories.

Exception: `components/ui/index.ts` may barrel-export UI primitives for convenience.

## Forms & Validation

Use:
- `zod` for schema definition
- `react-hook-form` for form state
- `@hookform/resolvers` to connect them

Project pattern:
- define the Zod schema first
- derive the TypeScript type with `z.infer`
- store schemas in `lib/schemas/`, generally one file per domain
- keep schemas out of screen/component files

Use Zod for forms and external data boundaries, not for internal props or static constants.

## Internationalization (i18n)

Uses:
- `expo-localization` for device locale detection
- `i18next` as the translation engine
- `react-i18next` for React bindings

Project pattern:
- initialize i18n in `lib/i18n/`
- import `@/lib/i18n` once in root `app/_layout.tsx`
- store translations in `locales/[lang]/[namespace].json`
- start with `common.json`, then split by feature namespace as files grow
- keep translation keys English-based and hierarchical
- add keys to English first, then other languages

For dynamic values, use interpolation rather than string concatenation.

## Environment & Config

- Use `expo-constants` for runtime config
- Never hardcode API URLs — use environment-based configuration
- Keep secrets out of the client; auth tokens go in `expo-secure-store`

## Platform-Specific Code

- Target iOS and Android only
- Use Platform.OS checks sparingly
- Prefer platform-specific file extensions when divergence is significant
- For minor differences, use Platform.select()
- Do not add web-specific code or polyfills

