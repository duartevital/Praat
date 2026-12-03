# Phase files

_Last updated: 2026-12-03._

One file per phase: `phase-N-<name>.md`. Only the active phase gets a file. Write it when the phase starts, because its steps depend on what the previous phase produced. Update it while working, not only at the end. Tick boxes in the same PR as the work.

`docs/plan.md` holds the phase goals, "done when" and which phase is active. The phase file holds the steps. Don't copy facts between them.

Template:

```
# Phase N: Name

_Last updated: YYYY-MM-DD. Status: **active** | **done**. <one line on progress>_

Goal and "done when" are in `docs/plan.md`. This file holds the steps.

Rules:
- Phase-specific constraints (e.g. "no new dependencies unless a step names one").

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | ... | ... | Step 1 | open / decided YYYY-MM-DD: ... |

## Steps

### 1. Step name — PR 1
- [ ] Concrete task
- [ ] Concrete task

Notes from step 1: what was built (files, routes, schema), how it was checked, gotchas, anything left for later.

### 2. ...

## Outcome

| Measure | Value |
|---|---|
| "Done when" met | |
| My verdict after using it | |
| Next | |
```
