# 0003. Disable `erasableSyntaxOnly` so the supplied mocks compile

- Status: Accepted
- Date: 2026-12-06

## Context

The Vite `react-ts` template enables the TypeScript option `erasableSyntaxOnly`.
It forbids TypeScript syntax that cannot be removed by simply erasing types, such as
enums, namespaces and constructor parameter properties.

The supplied mock declares `AnnouncementMockError` with parameter properties
(`constructor(readonly code: AnnouncementErrorCode, ...)`), so with the option enabled
`tsc` reports four `TS1294` errors and the build fails. The mocks must stay unchanged
(see [0002](0002-mock-integration.md)).

## Options

1. Remove `erasableSyntaxOnly` from `tsconfig.app.json`.
2. Rewrite the mock without parameter properties.
3. Exclude `src/mocks` from type-checking.

## Decision

Remove `erasableSyntaxOnly` from `tsconfig.app.json` (option 1).

The option exists for environments that run TypeScript by stripping types without
compiling, such as Node's built-in type stripping. This app is always compiled by
Vite, which handles parameter properties correctly, so the option protects nothing here.

## Rejected options

- **Rewrite the mock**: the assignment requires the mocks to be used unchanged.
- **Exclude the mocks from type-checking**: the application imports the mocks, so
  `tsc` checks them anyway through those imports; excluding them would also lose type
  safety at the most important boundary in the app.

## Consequences

- Application code could now use enums or parameter properties without a compiler
  error. By convention we still avoid them, preferring union types and plain fields.
