# Requirements traceability

Every requirement from the assignment, where it is implemented, and how it is verified.
Update the **Implementation** and **Verification** columns as work lands.

Status: ⬜ not started · 🟨 in progress · ✅ done

## Announcements

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| A1 | Show the three announcements from `getAnnouncements()` | ⬜ | | |
| A2 | Select an announcement, read its prepared content, see its publication state | ⬜ | | |
| A3 | Publication information is independent of the current selection | ⬜ | | |
| A4 | Returning to an announcement shows its existing publication attempt | ⬜ | | |
| A5 | No creation, editing or deletion of announcements | ⬜ | | |

## Publication workflow

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| P1 | Publish the selected announcement through the service | ⬜ | | |
| P2 | Feedback while a request is underway and while publication is processing | ⬜ | | |
| P3 | Switch announcements and publish another before the earlier one finishes | ⬜ | | |
| P4 | Outcomes shown against the correct announcement, whatever the selection or response order | ⬜ | | |
| P5 | A way to obtain updated publication information (manual, automatic, or both) | ⬜ | | |
| P6 | Distinguish: not started, `processing`, `published`, `rejected`, unconfirmed | ⬜ | | |
| P7 | A request error does not erase a confirmed result or block other announcements | ⬜ | | |
| P8 | Displayed information stays consistent with delayed and out-of-order responses | ⬜ | | |

## Failures and recovery

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| R1 | Rejections are shown with their reason | ⬜ | | |
| R2 | After a lost response: obtain the outcome or safely repeat the same attempt, without duplicates | ⬜ | | |
| R3 | A failed status check keeps a usable way to get an update and is not shown as a rejection | ⬜ | | |
| R4 | Recovery actions are tied to the announcement and operation they concern | ⬜ | | |
| R5 | Same operation ID = same attempt; a new ID only for a deliberate new attempt | ⬜ | | |
| R6 | One successful publication per announcement; a new attempt is allowed only after a rejection | ⬜ | | |

## Refresh

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| F1 | Refresh does not lose the ability to recover existing work | ⬜ | | |
| F2 | Refresh never silently starts a new publication | ⬜ | | |
| F3 | State is restored through the public service APIs | ⬜ | | |
| F4 | Unresolved work can be followed after refresh until its outcome is known | ⬜ | | |

## Integration and deliverables

| ID | Requirement | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| I1 | Supplied mocks used unchanged, imported from `mocks/index.ts` | ✅ | `src/mocks/` | `diff -r` against the original; `git log -- src/mocks` shows only the first commit; ADR [0002](decisions/0002-mock-integration.md) |
| D1 | README: install/run instructions, technical decisions, assumptions, limitations, check commands | ⬜ | | |

## Own commitments

Not required by the assignment, but promised by decisions made during the work.

| ID | Commitment | Status | Implementation | Verification |
| --- | --- | --- | --- | --- |
| O1 | README "AI usage" section: which assistant, what it did, what the maintainer decided and reviewed, where its output was corrected | ⬜ | | |
| O2 | In the same section, explain why AI use is disclosed in the repository (`AGENTS.md`, `CLAUDE.md`, `.claude/`, this section) rather than with co-author trailers on commits: the maintainer made and reviewed every decision, so commit authorship stays theirs | ⬜ | | |
| O3 | README documents how to verify the mocks: `diff -r <supplied>/mocks src/mocks` | ⬜ | | |
| O4 | README explains how to try each mock scenario in the finished UI, written from the UI as built | ⬜ | | |
