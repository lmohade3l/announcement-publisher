# 0006. Displayed status: one view per announcement, derived with a fixed priority

- Status: Accepted
- Date: 2026-12-06

## Context

An announcement can have several operations (a rejected attempt followed by a new one),
and the frontend knows things the service list does not (a request in flight, an attempt
it sent but the service has not listed). We need one rule that turns all of this into a
single status per announcement, including the assignment's "unconfirmed" condition.

## Options

1. **Show the newest operation** of the announcement.
2. **Show the most meaningful operation** by a fixed priority.
3. **Show all operations** of the announcement as a history.

## Decision

Option 2. For each announcement the view is the first match of:

1. `published` operation in the list
2. `processing` operation in the list (the newest one)
3. an attempt we sent that the list does not show: `sending` while its request is in
   flight, otherwise `unconfirmed`
4. `rejected` operation in the list (the newest one)
5. `not started`, only if the list has been read successfully at least once
6. `loading`, if it has not

An operation in the list always wins over our own knowledge of it, because the service
is the source of truth ([0004](0004-state-management.md)). Whether the last status read
failed is a separate flag on the view, so a failed read never replaces a result.

Actions follow from the view: `published` offers none; `processing` offers a status
check; `unconfirmed` offers a status check and repeating the same attempt (same
operation ID); `rejected` and `not started` offer a new attempt with a new ID.

## Rejected options

- **Newest operation**: after a lost response on a retry, the newest operation can be one
  the service has not listed, hiding a `published` or `processing` one. Priority makes
  success and in-progress work impossible to hide.
- **Full history**: not required, and it makes the "what is the state?" question harder
  to answer at a glance. Possible later as an addition.

## Consequences

- Rule 3 sits above `rejected` so a deliberate new attempt after a rejection is not
  hidden by the old rejection while its response is missing.
- If several operations of one announcement are `published` (not reachable through the
  UI), the earliest one is shown.
