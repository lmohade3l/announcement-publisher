# Agent guide

Context and rules for AI coding assistants working in this repository.

## Project

A React + TypeScript workspace where a communications team publishes three
prepared announcements through a simulated, unreliable publishing service
(`src/mocks`). The core of the assignment is correct asynchronous state handling:
lost responses, failed status checks, delayed and out-of-order responses, and
recovery after a page refresh.

The original assignment brief is summarized in [`docs/requirements.md`](docs/requirements.md).

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run typecheck` | Type-check the whole project |
| `npm run lint` | Lint with oxlint |
| `npm run test` | Run tests once (Vitest); `npm run test:watch` for watch mode |
| `npm run check` | Lint, type-check and tests |
| `npm run build` | Production build |

Run `npm run check` before declaring any task done, and confirm `git status` shows
no changes under `src/mocks/`.

## Invariants

These rules come from the assignment. Breaking one is a bug, even if tests pass.

1. **Never modify `src/mocks/`.** Import only from `src/mocks/index.ts`. Never read the
   mock's own `sessionStorage` key; use `listOperations()` and `getStatus()` as the only
   sources of publication truth.
2. **Snapshots only move forward.** A snapshot with a lower `version` than the one
   already known for that operation is stale and must be ignored. A terminal result
   (`published` / `rejected`) is never replaced by `processing`. The design
   ([ADR 0004](docs/decisions/0004-state-management.md)) achieves this by displaying
   data from `listOperations()` only and never from the response of `publish`.
3. **A request error is not an outcome.** `RESPONSE_LOST` and `STATUS_UNAVAILABLE`
   mean "unconfirmed", never "rejected" or "failed". They must not erase a confirmed result.
4. **Retry reuses the operation ID.** Recovering a lost or unconfirmed attempt calls
   `publish` again with the same `operationId`. A new ID is only created for a
   deliberate new attempt after a confirmed rejection.
5. **State is keyed by announcement and operation, never by the current selection.**
   Responses can arrive after the user has selected another announcement.
6. **Refresh never silently starts a publication.** On load, state is rebuilt from the
   service; unresolved work is followed, not restarted.

## How we work

- **Decisions first.** Any non-trivial technical choice is proposed with its options,
  decided by the maintainer, and recorded as an ADR in [`docs/decisions/`](docs/decisions/)
  before implementation. Each ADR states why the rejected options were rejected.
- **Small steps.** Make one logical change at a time so it can be reviewed and
  committed on its own. Do not commit; the maintainer reviews and commits.
- **Tests describe behaviour.** Behaviour tied to a mock scenario gets a test.
- **Keep [`docs/requirements.md`](docs/requirements.md) current** when a requirement is
  implemented or tested.
- **Prefer plain code.** No new dependency without an ADR. Readability over cleverness:
  every line must be explainable by the maintainer.

## Conventions

- TypeScript strict mode; no `any`, no non-null assertions in application code.
- Conventional Commits: `feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`.
- Documentation and code comments in English.
