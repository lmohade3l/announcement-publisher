# 0007. Polling and retry policy

- Status: Accepted
- Date: 2026-12-06

## Context

The service does not push updates, and publication progress depends on elapsed time.
We need automatic updates while something is unresolved, and a way to survive the
temporary `STATUS_UNAVAILABLE` failures the mock produces (one list failure per
operation in `status-check-failure`, so several operations can fail several reads in a
row). TanStack Query retries 3 times by default, which can run out in that case.

## Options

1. Defaults: no polling, 3 retries, user refreshes manually.
2. Fixed-interval polling, retry limited to a few attempts.
3. Polling only while work is unresolved, unlimited retry with capped exponential
   backoff for `STATUS_UNAVAILABLE` only, plus a manual check button.

## Decision

Option 3.

- **Poll `listOperations()` every 1 s** while any operation is `processing`, a publish
  request is in flight, or the first read has not succeeded. Otherwise stop.
- **Start a list read right after a publish request starts**, so progress is visible
  while a slow publish response is still pending (`slow-response`).
- **Read the list again when a publish request settles**, success or error.
- **Retry a failed read** only when the error is `STATUS_UNAVAILABLE`, without a
  retry limit, waiting 1 s, 2 s, 4 s, then 5 s between attempts. Other errors are
  surfaced immediately because retrying will not fix them.
- A failing read keeps the last successful data; the view shows a "could not check
  status" flag next to it.
- The UI also has a manual "check status" action (the same list read).
- Publish requests are never retried automatically. A repeat is always a user action
  using the same operation ID.

## Rejected options

- **Defaults**: a few `STATUS_UNAVAILABLE` failures in a row would exhaust the retries,
  and users would have to guess when to refresh.
- **Fixed interval, limited retries**: polls forever when nothing is happening, and the
  retry limit has no good value because the number of consecutive failures depends on
  how many operations are pending.
- **Automatic republish on a lost response**: safe only because of the same-ID rule,
  but silently sending requests the user did not ask for conflicts with the refresh
  requirement; the user decides.

## Consequences

- 1 s is a choice for a local simulator. A real API would use a longer interval.
- Unlimited retry means a permanently failing service is retried every 5 s until it
  recovers; the flag keeps the user informed.
- Hidden tabs pause polling and retries (TanStack Query default); a read happens when
  the tab is visible again.
