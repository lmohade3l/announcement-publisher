# 0001. Build tooling: Vite with the `react-ts` template defaults

- Status: Accepted
- Date: 2026-12-06

## Context

The assignment requires React and TypeScript but does not prescribe a build tool.
The application is a client-only single-page app: there is no backend, no routing
requirement, and no deployment requirement. The supplied mock creates its client
with `globalThis.sessionStorage`, so it only works in a browser.

## Options

1. **Vite** with the official `react-ts` template.
2. **Next.js**.
3. **Create React App**.
4. **Hand-configured webpack or Rollup**.

## Decision

Use Vite, scaffolded with `npm create vite@latest -- --template react-ts`, and keep
the template's defaults: React 19, TypeScript 7 (strict mode is the default), and
oxlint as the linter.

Vite needs almost no configuration for a client-only React app, starts instantly in
development, and its output is a static bundle that runs anywhere.

## Rejected options

- **Next.js**: server rendering, file-based routing and server components solve
  problems this app does not have. The mock depends on `sessionStorage`, so it would
  have to be kept out of server-rendered code, adding complexity for no benefit.
- **Create React App**: officially deprecated and no longer maintained.
- **Hand-configured webpack or Rollup**: more configuration to write and explain,
  with no capability this project needs that Vite lacks.
- **ESLint instead of the template's oxlint**: ESLint is more widely known, but it
  lints TypeScript through `typescript-eslint`, whose latest release (8.74) supports
  only TypeScript `>=4.8.4 <6.1.0`. This project uses TypeScript 7, so ESLint would
  mean either running an unsupported combination or downgrading the compiler to suit
  the linter. oxlint ships with the template and works with TypeScript 7.

## Consequences

- `npm run dev` serves the app; `npm run build` type-checks and produces `dist/`.
- If server-side features were ever needed, a migration to a framework would be required.
