# 0009. UI layout, wording and styling

- Status: Accepted
- Date: 2026-12-06

## Context

The screen must show three announcements with their publication state, let the user
publish several in a row, and offer the right recovery action for each state
([ADR 0006](0006-displayed-status-rules.md)). The state of every announcement stays
visible while another one is selected.

## Options

Layout:

1. Master-detail: list on one side, the selected announcement on the other.
2. One card per announcement with everything inline, no selection.

Styling:

1. One plain CSS file.
2. CSS Modules (built into Vite).
3. Tailwind CSS.

## Decision

Master-detail with one plain CSS file.

- The list shows every announcement with a status badge, so results for announcements
  that are not selected remain visible.
- The detail panel shows the full text, the status, and the actions for that status:

| View | Text | Actions |
| --- | --- | --- |
| loading | Loading status… | none |
| not started | Not published yet | Publish |
| sending | Sending request… | none |
| processing | Processing… (updates automatically) | Check status |
| published | Published, with time and publication ID | none |
| rejected | Rejected, with the reason | Publish again (new operation ID) |
| unconfirmed | We could not confirm that the request arrived | Check status, Repeat same attempt (same operation ID) |

- A failed status check adds a separate notice with a "Check now" button. It never
  replaces a confirmed state.
- Status changes are announced with `role="status"`.
- The selected announcement is local UI state; every action carries its own
  announcement and operation ID.

## Rejected options

- **Inline cards without selection**: it does not exercise "switch announcements while
  another one is still publishing", which the assignment asks for.
- **CSS Modules**: scoping solves collisions we do not have in six components.
- **Tailwind**: a new dependency (it would need its own record) and long class lists
  that obscure the markup we have to explain.

## Consequences

- Class names must be chosen carefully because styles are global. Each component uses
  a prefix (`list`, `detail`, `badge`, `simulator`).
- Wording lives in two small components (`StatusBadge` for the short label,
  `AnnouncementDetail` for the message), so a change of text is a small edit.
