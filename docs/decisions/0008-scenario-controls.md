# 0008. Scenario controls: an always-visible simulator panel

- Status: Accepted
- Date: 2026-12-06

## Context

The mock service behaves according to one selected scenario (`success` by default).
Failures only appear when another scenario is selected with `setScenario()`, which is
a method of the service instance our code creates. Someone who opens the app in a
browser cannot reach it, so without a control they would only ever see `success`.

The assignment calls `setScenario`, `getScenario` and `reset` development utilities and
allows development-only scenario controls, but does not require them.

## Options

1. No UI: expose the service on `window` and describe console commands in the README.
2. A panel shown only in development (`import.meta.env.DEV`).
3. A panel that is always visible, labelled "Simulator".

## Decision

Option 3: a small panel with a scenario `<select>` and a "Reset service" button.

- It only calls `setScenario()` and `reset()`. It never reads or shows publication
  data, so it is not a source of truth.
- It says that a scenario applies to new operations only.
- **Reset also clears our own pending attempts** and re-reads the list. Otherwise
  attempts from before the reset would stay "unconfirmed" forever.

## Rejected options

- **Console only**: it works, but whoever runs the app must read the README to find
  names and the exact call. A visible control needs no explanation.
- **Development only**: `npm run build` followed by `npm run preview` would have no
  control, and the environment check is one more thing to explain and test.

## Consequences

- The panel is not part of the product. It sits in its own component so it can be
  removed without touching the rest.
- The selected scenario is read once with `getScenario()` and kept in component state,
  because the service has no notification when it changes.
