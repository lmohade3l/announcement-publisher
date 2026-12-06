# 0004. State management: the service is the source of truth, TanStack Query synchronises it

- Status: Accepted
- Date: 2026-12-06

## Context

The service is unreliable by design: responses are lost, delayed or reordered, and
status reads can fail. Requests must survive selection changes, errors must never erase
a confirmed result, and everything must be rebuilt after a refresh.

`listOperations()` returns every operation with its status and survives refreshes, so
the service is the source of truth for outcomes. The one thing it cannot tell us is that
an attempt was sent but its response was lost. Only the frontend knows the `operationId`
it generated, and it needs that ID to retry without creating a duplicate publication.

## Options

1. `useReducer` + Context, with async logic in hooks.
2. A store outside React, read with `useSyncExternalStore`.
3. Zustand.
4. TanStack Query for server data, plus minimal local state.

## Decision

Use TanStack Query (option 4), with `listOperations()` as the only source of
publication data.

- **Displayed status** is derived from the list, the pending attempts and the
  query/mutation state. It is never stored.
- **`publish` responses are not displayed.** When `publish` settles, success or error,
  the list is read again. One data source means nothing to merge, so a late stale
  response cannot move the display backwards.
- **A failed read keeps the last successful data**, so an error never erases a result.
- **Pending attempts** (`announcementId` + `operationId`) are written to our own
  `sessionStorage` key **before** calling `publish`, and removed once the service lists
  the operation. After a refresh, an attempt the service does not list is shown as
  unconfirmed, with "repeat the same attempt" (same ID). Nothing is resent automatically.
- **Pending attempts are an external store** (`subscribe` + `getSnapshot`, read with
  `useSyncExternalStore`), with `sessionStorage` as its backup for refreshes. This is
  the same way `useQuery` hands its data to React.
- **"Not started"** is shown only after the first successful list read.
- The selected announcement is UI state only and never decides where a result belongs.

## Rejected options

- **`useReducer` + Context**: requests and timers are tied to component lifetimes,
  async callbacks see stale state, and it gives no help with polling or superseded
  requests.
- **Store + `useSyncExternalStore`**: fixes the lifetime problem, but we would still
  write and test polling, request deduplication and retry ourselves.
- **Zustand**: the same store as a library; the synchronisation work stays ours.
- **Reading `sessionStorage` directly while rendering**: it works here, because the
  query and mutation updates trigger a render after every change. But React does not
  track that source, so correctness would depend on the order of those updates, and
  the pending attempt would have to be saved by every caller before `mutate`.

## Consequences

- One new dependency, `@tanstack/react-query` v5 (supports React 19), added with the
  first code that uses it.
- Defaults must be set deliberately: retry (3 by default) can run out during
  `status-check-failure`, and one `useMutation` tracks only one request.
- We rely on TanStack Query discarding the result of a superseded list request.
  Confirmed by a test with a stub service whose older read finishes last (the mock's
  list reads always take the same time, so they cannot overtake each other). Before the
  first data exists, a second read is not started but joins the one in flight, so
  there is still one request at a time. No `version` guard is needed.
- Polling interval, retry policy and recovery actions are decided in later records.
