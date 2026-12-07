# Requirements traceability

Every requirement from the assignment, where it is implemented, and how it is verified.
Update the **Implementation** and **Verification** columns as work lands.

Status: ⬜ not started · 🟨 in progress · ✅ done

## Announcements

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| A1 | Show the three announcements from `getAnnouncements()` | ✅ | `useAnnouncements`, `AnnouncementList` | Checked in the browser |
| A2 | Select an announcement, read its prepared content, see its publication state | ✅ | `AnnouncementDetail` | Checked in the browser |
| A3 | Publication information is independent of the current selection | ✅ | Views derived per announcement ID ([ADR 0004](decisions/0004-state-management.md)) | `publication-view.test.ts`; browser |
| A4 | Returning to an announcement shows its existing publication attempt | ✅ | Same derivation; the list always shows every status | Browser: switch between announcements |
| A5 | No creation, editing or deletion of announcements | ✅ | The UI has no create, edit or delete action | Code review |

## Publication workflow

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| P1 | Publish the selected announcement through the service | ✅ | `usePublish`, `publishMutationOptions` | `publication-queries.test.ts`; browser |
| P2 | Feedback while a request is underway and while publication is processing | ✅ | `sending` and `processing` views | Browser |
| P3 | Switch announcements and publish another before the earlier one finishes | ✅ | Each publish is its own mutation; views are per announcement | `overlapping` test; browser |
| P4 | Outcomes shown against the correct announcement, whatever the selection or response order | ✅ | Views derived from the list by announcement ID, never from the selection | `overlapping` test; browser |
| P5 | A way to obtain updated publication information (manual, automatic, or both) | ✅ | Polling ([ADR 0007](decisions/0007-polling-and-retry.md)) and the "Check status" button | `publication-queries.test.ts`; browser |
| P6 | Distinguish: not started, `processing`, `published`, `rejected`, unconfirmed | ✅ | `PublicationView` kinds; `StatusBadge`, `AnnouncementDetail` | `publication-view.test.ts`; browser (unconfirmed is rarely reachable with the mock, see README Limitations) |
| P7 | A request error does not erase a confirmed result or block other announcements | ✅ | Failed reads keep the last data and only set a flag | `publication-view.test.ts` (failed-check flag, separate results); `overlapping` test |
| P8 | Displayed information stays consistent with delayed and out-of-order responses | ✅ | Only the list is displayed; attempts are forgotten only when a list containing them is stored | `slow-response`, `superseded list read` and `out-of-order list responses` tests; browser (`overlapping`, `slow-response`) |

## Failures and recovery

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| R1 | Rejections are shown with their reason | ✅ | `rejected` view shows the reason | `explicit-rejection` test; browser |
| R2 | After a lost response: obtain the outcome or safely repeat the same attempt, without duplicates | ✅ | List re-read after `publish` settles; **Repeat same attempt** reuses the ID | `lost-response` test; `service-behaviour.test.ts` (same ID, no duplicate) |
| R3 | A failed status check keeps a usable way to get an update and is not shown as a rejection | ✅ | Unlimited `STATUS_UNAVAILABLE` retry, notice with **Check now** | `status-check-failure` test; browser |
| R4 | Recovery actions are tied to the announcement and operation they concern | ✅ | Every action carries its announcement and operation ID (`usePublish`) | Code review |
| R5 | Same operation ID = same attempt; a new ID only for a deliberate new attempt | ✅ | `publishNew` creates an ID, `repeat` reuses one | `service-behaviour.test.ts`; `explicit-rejection` test |
| R6 | One successful publication per announcement; a new attempt is allowed only after a rejection | ✅ | Publish offered only for not started and rejected | `publication-view.test.ts` (priority); `superseded list read` test |

## Refresh

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| F1 | Refresh does not lose the ability to recover existing work | ✅ | Pending attempts persisted before `publish` | `pending-attempts.test.ts`; `refresh` test |
| F2 | Refresh never silently starts a new publication | ✅ | Pending attempts are only tracked, never resent | `refresh` test; browser (`status-check-failure` + reload) |
| F3 | State is restored through the public service APIs | ✅ | State rebuilt from `listOperations()` | `status-check-failure` test; browser |
| F4 | Unresolved work can be followed after refresh until its outcome is known | ✅ | Polling restarts for `processing` operations | `status-check-failure` test; browser |

## Integration and deliverables

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| I1 | Supplied mocks used unchanged, imported from `mocks/index.ts` | ✅ | `src/mocks/` | `diff -r` against the original; `git log -- src/mocks` shows only the first commit; ADR [0002](decisions/0002-mock-integration.md) |
| D1 | README: install/run instructions, technical decisions, assumptions, limitations, check commands | ✅ | `README.md` | Review |

## Own commitments

Not required by the assignment, but promised by decisions made during the work.

| ID | Commitment | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| O1 | README "AI usage" section: which assistant, what it did, what the maintainer decided and reviewed, where its output was corrected | ✅ | README "AI usage" | Review |
| O2 | In the same section, explain why AI use is disclosed in the repository (`AGENTS.md`, `CLAUDE.md`, `.claude/`, this section) rather than with co-author trailers on commits: the maintainer made and reviewed every decision, so commit authorship stays theirs | ✅ | README "AI usage" | Review |
| O3 | README documents how to verify the mocks: `diff -r <supplied>/mocks src/mocks` | ✅ | README "Checks" | Review |
| O4 | README explains how to try each mock scenario in the finished UI, written from the UI as built | ✅ | README "Trying the scenarios" | Written from the browser checks of each scenario |
