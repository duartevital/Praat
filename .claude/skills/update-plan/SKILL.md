---
name: update-plan
description: Update the living docs in docs/ when a decision, scope, data model, tech choice or phase changes, or when implementation reveals the plan is wrong. Use whenever code is about to deviate from the plan, when the user decides something new, or when a phase or decision is completed.
---

# Update the plan

The files in `docs/` must always describe what we are actually building. This skill keeps them true.

## When

- The user decides something that differs from the plan.
- Implementation shows a plan assumption is wrong or missing.
- A phase finishes or a phase decision (D1, D2, …) is resolved.
- A new dependency, provider, table or major prompt approach is introduced.

## Steps

1. **Agree first.** State what the docs say now, what should change and why. Don't edit until the user agrees. Recording a result the user already knows (a finished phase, a decision they just made) needs no extra agreement.
2. **Find every place it appears.** Search `docs/` and `CLAUDE.md` for the affected term. The same fact often lives in several files:
   - Stack, providers, libraries: `docs/plan.md` (Stack), `docs/decisions.md`, `CLAUDE.md` (summary, "Deliberately absent").
   - Scope and phases: `docs/plan.md`, the active phase file.
   - Setup, env vars, commands: `docs/setup.md`, `CLAUDE.md` (Current state).
   - Progress: the active phase file holds steps, checkboxes and phase decisions; `docs/plan.md` holds which phase is active. Don't copy a fact into both.
3. **Edit in place.** Rewrite the affected text so it states the current truth. Don't append "UPDATE:" notes or leave the old statement next to the new one. If the reason for a reversal is worth keeping, give it one sentence where the decision is stated, or add a new entry in `docs/decisions.md`.
4. **Update the date line** at the top of each file you changed.
5. **Check `CLAUDE.md`.** If the change touches the summary, stack, phase order, working rules or current state, update it in the same change.
6. **Keep it short.** Match the existing style: direct, concrete, tables where they already exist. Replace text rather than adding to it.
7. **Ship it with the code.** A doc change that goes with an implementation goes in the same branch and PR. A doc-only change gets its own `plan/…` branch. Either way, follow `ship-change`: no commit without approval.

## Do not

- Rewrite old entries in `docs/decisions.md` after the fact. Add a new dated entry that supersedes it, unless the old one was simply wrong.
- Expand scope through the docs. Anything not in the plan stays out until the user says otherwise.
