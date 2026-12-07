# Announcement Publisher

A workspace where a communications team publishes three prepared announcements
through an unreliable publishing service. The service is the simulator supplied with
the assignment (`src/mocks`, unchanged). The work is in handling it correctly: lost
responses, failed status checks, delayed and out-of-order responses, and refreshes.

## Getting started

Requires Node.js 20.19+ or 22.12+ (Vite 8).

```bash
npm install
npm run dev
```

Open the address Vite prints (by default http://localhost:5173).

## Checks

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, type-check and tests: run this before every commit |
| `npm run lint` | oxlint |
| `npm run typecheck` | `tsc -b` over the whole project |
| `npm run test` | Vitest, once (`npm run test:watch` for watch mode) |
| `npm run build` | Type-check and production build |

The mocks must stay byte-identical to the supplied ones. To verify, compare them with
the `mocks` folder of the assignment archive:

```bash
diff -r <assignment>/announcement-publishing-workspace/mocks src/mocks
```

No output means they are identical. `git log -- src/mocks` shows they were only ever
added, in the first commit.

## Trying the scenarios

The **Simulator** panel at the bottom of the page selects how the service behaves.
A scenario applies to publications started after it is selected. **Reset service**
clears all publications and returns to `success`; use it before trying a new scenario
on an announcement that is already published.

| Scenario | What to do | What you should see |
| --- | --- | --- |
| `success` | Publish | Sending… → Processing → Published after about 2.5 s |
| `explicit-rejection` | Publish | Rejected, with the reason. **Publish again** starts a new attempt with a new operation ID |
| `lost-response` | Publish | The publish response never arrives, but the status still goes Processing → Published: it is read from the service, and no second publication is created |
| `status-check-failure` | Publish, then refresh while it is processing | Processing → Published. The failed read is retried at once, so the "Could not check the status" notice may only flash. After the refresh the state comes back and nothing is published again |
| `overlapping` | Publish all three, switching between them | They finish in a different order than they started (New Feature Launch, Support Hours Update, Service Maintenance Notice). Each result stays on its own announcement |
| `slow-response` | Publish | Published appears before the slow publish response arrives (about 1.5 s versus 4.5 s) and stays when the stale response comes in |

A refresh at any moment rebuilds the page from the service and never starts a
publication by itself.

## How it works

The service is the only source of publication truth. The app reads `listOperations()`
and shows what it returns; it never shows the response of `publish`. With one source
there is nothing to merge, so a late or stale response cannot move the display
backwards.

The one thing the service cannot tell us is that we sent a request whose response was
lost. So before calling `publish`, the app saves the announcement and operation ID in
its own `sessionStorage` key. The attempt is forgotten once the service lists the
operation. An attempt the service does not list is shown as *unconfirmed*, with
**Repeat same attempt**, which sends the same operation ID again and therefore cannot
create a second publication.

While anything is unresolved, the list is read every second. A failed read
(`STATUS_UNAVAILABLE`) keeps the last known data, shows a notice, and is retried with
backoff (1 s, 2 s, 4 s, then every 5 s). Publish requests are never retried
automatically.

| File | Role |
| --- | --- |
| `src/services.ts` | Creates the one service, pending-attempt store and query client |
| `src/publication-queries.ts` | List query (polling, retry), publish mutation, forgetting confirmed attempts |
| `src/pending-attempts.ts` | Attempts we sent but the service has not confirmed, kept in `sessionStorage` |
| `src/publication-view.ts` | Pure function: what to show for one announcement |
| `src/hooks.ts` | Connects the above to React |
| `src/components/` | List, detail panel, status badge, simulator panel |

## Technical decisions

Each decision, with the options considered and why the others were rejected, is
recorded in [`docs/decisions`](docs/decisions/README.md):

| # | Decision |
| --- | --- |
| [0001](docs/decisions/0001-build-tooling.md) | Vite `react-ts` template; oxlint, because typescript-eslint does not support TypeScript 7 |
| [0002](docs/decisions/0002-mock-integration.md) | Mocks copied unchanged into `src/mocks` |
| [0003](docs/decisions/0003-disable-erasable-syntax-only.md) | `erasableSyntaxOnly` disabled so the supplied mocks compile |
| [0004](docs/decisions/0004-state-management.md) | The service is the source of truth; TanStack Query synchronises it |
| [0005](docs/decisions/0005-testing-setup.md) | Vitest with jsdom; tests run against the real mock with fake timers |
| [0006](docs/decisions/0006-displayed-status-rules.md) | One displayed status per announcement, derived with a fixed priority |
| [0007](docs/decisions/0007-polling-and-retry.md) | Poll while unresolved; retry only `STATUS_UNAVAILABLE`, without limit |
| [0008](docs/decisions/0008-scenario-controls.md) | Always-visible simulator panel |
| [0009](docs/decisions/0009-ui-layout-and-styling.md) | Master-detail layout, one plain CSS file |

Every requirement of the assignment, where it is implemented and how it is verified,
is listed in [`docs/requirements.md`](docs/requirements.md).

## Assumptions

- An announcement is published at most once. A new attempt is offered only after a
  confirmed rejection; while an attempt is processing or unconfirmed, only status
  checks and repeating the same attempt are offered.
- The frontend creates operation IDs with `crypto.randomUUID()`, which needs a secure
  context (`localhost` or HTTPS).
- Pending attempts live in `sessionStorage`, the same scope as the mock's own records:
  one browser tab.
- `listOperations()` returns every operation, so it is the only read used.
  `getStatus()` would add a second source to keep consistent with the first.
- A 1 s polling interval suits a local simulator; a real API would use a longer one.

## Limitations

- **The unconfirmed state is hard to reach with the supplied mock.** The mock records
  every publication, even when it loses the response, and the app reads the list right
  after a publish fails. So it finds the operation before anything is shown as
  unconfirmed. The state and its actions are covered by tests (`publication-view` and
  the refresh test), but you will rarely see them in the UI.
- Components have no automated tests. The data layer and every scenario are tested
  without React; the UI was checked by hand in the browser for each scenario.
- Status is not shared between tabs, because `sessionStorage` is per tab.
- A hidden tab pauses polling (TanStack Query default); it resumes when the tab is
  visible again.
- The simulator panel is a development aid, not a product feature.

## AI usage

I built this with Claude Code (Anthropic) as an assistant. The repository shows how:
[`AGENTS.md`](AGENTS.md) holds the project rules and invariants the assistant had to
follow, [`CLAUDE.md`](CLAUDE.md) points it there, and
[`.claude/settings.json`](.claude/settings.json) blocks it from editing `src/mocks`.

**What the assistant did:** proposed options for each decision, drafted the decision
records, wrote code and tests, and ran the checks and browser checks.

**What I did:** chose every option, questioned the proposals, and reviewed and
committed every change. The rule was that no choice is accepted without knowing why
the alternatives were rejected.

**Where its output was corrected:**

- It first added a CI workflow, a mock-checking script and records for them. They
  were more than this project needs, and I removed them; `diff -r` and `git log` do
  the job.
- Its first reason for oxlint over ESLint was weak. The real reason, that
  typescript-eslint does not support TypeScript 7, was verified and recorded instead.
- Its first state-management proposal merged `publish` responses with list data by
  version. My questions showed that two sources of truth were the problem, which led to
  the single-source design in ADR 0004.
- Its first explanation of why the pending-attempt store needs a subscription was
  wrong. We re-examined it and kept the store for a different, documented reason.
- Checking `overlapping` in the browser showed an announcement briefly appearing
  unpublished, with the Publish button available, which could have caused a duplicate
  publication. A test reproducing it was written first, then the fix.

