# Architecture Decision Records

Each file records one technical decision: the context, the options considered, the
choice, and why the other options were rejected. Records are numbered in the order
the decisions were made and are not rewritten afterwards; a later decision that
changes an earlier one gets its own record and marks the earlier one as superseded.

Every record uses the same sections: Context, Options, Decision, Rejected options,
Consequences.

| # | Decision | Status |
| --- | --- | --- |
| [0001](0001-build-tooling.md) | Build tooling: Vite with the `react-ts` template defaults | Accepted |
| [0002](0002-mock-integration.md) | Mock integration: copy unchanged into `src/mocks` | Accepted |
| [0003](0003-disable-erasable-syntax-only.md) | Disable `erasableSyntaxOnly` so the supplied mocks compile | Accepted |
| [0004](0004-state-management.md) | State management: the service is the source of truth, TanStack Query synchronises it | Accepted |
| [0005](0005-testing-setup.md) | Testing setup: Vitest with jsdom, tests run against the real mock | Accepted |
| [0006](0006-displayed-status-rules.md) | Displayed status: one view per announcement, derived with a fixed priority | Accepted |
| [0007](0007-polling-and-retry.md) | Polling and retry policy | Accepted |
| [0008](0008-scenario-controls.md) | Scenario controls: an always-visible simulator panel | Accepted |
| [0009](0009-ui-layout-and-styling.md) | UI layout, wording and styling | Accepted |
