---
name: scope-cutter
description: >
  Use this skill when scope is too large for the available time or resources
  and you need to decide what to keep, defer, cut, or split before committing
  to build. It rates each task's effort (T-shirt size) against its value on a
  matrix, classifies every task KEEP / DEFER / CUT / SPLIT, flags L/XL tasks for
  splitting, and summarizes the effort saved. Do not use for adding new scope,
  deciding what to build (that is requirements work), or implementing anything.
  Returns a per-task scope recommendation with an effort-saved summary.
license: MIT
compatibility: opencode, claude
metadata:
  audience: developers
  workflow: project-planning
---

# Scope Cutter Skill

## What I Do

- Identify what to cut or defer to keep project scope manageable.
- Rate effort vs. value for each task and classify it KEEP / DEFER / CUT /
  SPLIT.
- Flag oversized (L/XL) tasks for splitting before classification.
- Summarize the effort saved and the resulting scope impact.

## When to Use Me

- Scope is too large for the available time or resources.
- You need to trim work before committing to a build.
- You want to know which tasks are low-value but high-effort.
- You need to flag XL tasks for splitting.

Do NOT use me for:

- Adding new scope.
- Deciding what to build (that is product/requirements work).
- Implementing or coding anything.

## Instructions

### Phase 1: Inventory all tasks

1. Read the full task list with T-shirt sizes.
2. For each task, note: description, effort (T-shirt size), dependencies.

### Phase 2: Rate effort vs. value

For each task, rate:

- **Effort**: XS / S / M / L / XL (from `task-breakdown`).
- **Value**: High / Medium / Low (user-visible impact, business importance).
- **Risk**: High / Medium / Low.

Apply the matrix in
[references/scope-criteria.md](references/scope-criteria.md):

| Effort \ Value | High         | Medium | Low   |
| -------------- | ------------ | ------ | ----- |
| XS / S         | KEEP         | KEEP   | DEFER |
| M              | KEEP         | DEFER  | CUT   |
| L / XL         | SPLIT + KEEP | DEFER  | CUT   |

### Phase 3: Classify each task

- **KEEP** — High value, acceptable effort. Build now.
- **DEFER** — Moderate value or effort; postpone to a later milestone.
- **CUT** — Low value, high effort. Remove from scope.
- **SPLIT** — XL task too large; break into smaller tasks first.

### Phase 4: Flag and split XL tasks

Any task rated L or XL must be split before proceeding:

- Value High → split into S/M tasks, keep the pieces.
- Value Medium/Low → defer or cut entirely.

### Phase 5: Produce the scope recommendation

Output using this structure:

```
## Scope Recommendation

### KEEP (build now)
- Task N: <title> — effort: S, value: High

### DEFER (postpone)
- Task N: <title> — effort: M, value: Medium → Milestone 3

### CUT (remove from scope)
- Task N: <title> — effort: L, value: Low

### SPLIT (break down first)
- Task N: <title> — effort: XL, value: High → split into Tasks N+1, N+2

### Summary
- Total effort kept: <T-shirt sizes summed>
- Tasks cut: <count>
- Tasks deferred: <count>
- Estimated savings: <description>
```

## Output Format

When providing results:

- Per-task classification (KEEP / DEFER / CUT / SPLIT) with effort and value.
- XL tasks flagged with a split recommendation.
- A summary of effort saved and scope impact.
- The reason recorded for every CUT or DEFER so it can be revisited later.

## Examples

### Example 1: Trimming an oversized backlog

**Input:** 12 tasks; two XL (search, reporting), several low-value M tasks.

**Output:** KEEP the auth and profile slices; SPLIT search into 4 smaller tasks
and keep the core; DEFER reporting to a later milestone; CUT a low-value "email
digest" M task. Summary: ~40% effort removed from the first release.

## Integration with other agents and skills

- Used by the `project-planner` agent before milestone scheduling.
- Consumes sized tasks from `task-breakdown`.
- Feeds `milestone-planner` with the surviving KEEP/SPLIT tasks.
