# 0002. Mock integration: copy unchanged into `src/mocks`

- Status: Accepted
- Date: 2026-12-06

## Context

The assignment says to copy the supplied `mocks/` directory into the source tree,
import from `mocks/index.ts`, and use the mocks unchanged. Reviewers may run their own
tests against the same mock, so any change to it, even an accidental formatting
change, would make the submission harder to trust.

Two different things need to hold:

1. The committed mocks are identical to the supplied ones.
2. They stay unchanged during development.

## Options

1. **Copy into `src/mocks/`** and rely on git plus a simple diff against the original.
2. **Copy into `src/mocks/` and add a hash-check script** that compares every file
   with hard-coded SHA-256 hashes of the original.
3. **Keep the mocks outside `src/`**, for example in a top-level `mocks/` folder.

## Decision

Copy the directory unchanged into `src/mocks/` (option 1).

- **Identical to the supplied files**: the reviewer already has the original, so the
  most trustworthy check is their own `diff -r <supplied>/mocks src/mocks`. The
  README documents this command.
- **Unchanged during development**: the mocks were added in the first commit, so
  `git log --oneline -- src/mocks` listing only that commit shows they never changed.
  Every diff is reviewed before committing, and the AI assistant's project settings
  (`.claude/settings.json`) deny it edit access to `src/mocks/`.

Application code imports only from `src/mocks/index.ts`, never from individual mock
files, and never reads the mock's own `sessionStorage` key.

## Rejected options

- **Hash-check script**: its hashes are computed by us, so a reviewer would have to
  trust them; a direct diff against their own copy proves more with no code. Its only
  remaining value is catching accidental local changes, which `git status` and diff
  review already catch. Without CI running it on every push, it adds code without
  adding a guarantee.
- **Top-level `mocks/` folder**: the assignment explicitly says to copy the mocks into
  the source tree, and keeping them under `src/` means they are type-checked with the
  rest of the application.

## Consequences

- Formatting tools must not be run over `src/mocks/`.
- If CI is added later, a mock check can be reconsidered as part of it.
