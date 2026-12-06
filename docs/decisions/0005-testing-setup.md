# 0005. Testing setup: Vitest with jsdom, tests run against the real mock

- Status: Accepted
- Date: 2026-12-06

## Context

The behaviour that matters (lost responses, failed status reads, out-of-order
completions, refresh recovery) depends on time and on `sessionStorage`. The mock uses
`Date.now()`, `setTimeout` and `globalThis.sessionStorage`, so tests need controllable
time and a storage implementation. Automated tests are optional in the assignment, but
they are the only reliable way to check those scenarios.

## Options

1. **Vitest** with jsdom.
2. **Jest**.
3. **Node's built-in test runner.**
4. **Browser end-to-end tests** (Playwright or Cypress).
5. **No automated tests**, manual checking only.

## Decision

Use Vitest (option 1) with the `jsdom` environment and Vitest's fake timers. Tests use
the real mock through `src/mocks/index.ts`; the mock is never replaced by a hand-written
fake. Time advances with fake timers, so a 10-second scenario runs instantly.

Test files sit next to the code they cover (`*.test.ts`). React component tests, with
Testing Library, are added only when a component needs one.

## Rejected options

- **Jest**: needs separate transform and TypeScript configuration, since the project is
  built by Vite. Vitest reuses `vite.config.ts` and the same module resolution.
- **Node test runner**: no browser-like environment, so `sessionStorage` would need a
  hand-written stub, and its fake timers are less complete.
- **Playwright or Cypress**: they test the real browser but run in real time (up to 10
  seconds per scenario), need browser binaries, and are slow to write for the logic
  cases. Better kept for a final check than as the main safety net.
- **jsdom alternative, happy-dom**: lighter, but jsdom is the more complete and widely
  used implementation, and speed is irrelevant at this size.
- **No tests**: the scenarios are exactly what the assignment grades, and manual checks
  do not repeat themselves.

## Consequences

- New dev dependencies: `vitest` and `jsdom`.
- Each test creates a fresh service state (`reset()` and clearing `sessionStorage`),
  because the mock keeps its records in storage.
- Tests exercise our code against mock behaviour, so a change to our understanding of
  the mock shows up as a failing test, not as a surprise in the browser.
