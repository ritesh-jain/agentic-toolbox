---
name: task-breakdown
description: >
  Use this skill when you have clear requirements and need to decompose work
  into small, independently verifiable tasks. It builds a bottom-up dependency
  graph, slices work VERTICALLY (one complete feature path at a time, not
  horizontal layers), sizes each task XS–XL (splitting L/XL), and gives every
  task ≤3 testable acceptance criteria, verification steps, files likely
  touched, and dependencies. Do not use for high-level strategy, milestone
  scheduling (delegate to milestone-planner), or when the spec already contains
  well-defined tasks. Returns an ordered task list plus a plan document.
license: MIT
compatibility: opencode, claude
metadata:
  audience: developers
  workflow: project-planning
---

# Task Breakdown Skill

## What I Do

- Decompose clear requirements into small, ordered, independently verifiable
  tasks — each implementable, testable, and reviewable in one focused session.
- Map dependencies bottom-up so foundational work comes first.
- Slice vertically so every task delivers a working, testable slice of
  functionality.
- Size tasks with T-shirt sizes (XS–XL) and split anything L or XL.
- Attach ≤3 testable acceptance criteria, verification steps, files likely
  touched, and dependencies to every task.

## When to Use Me

- Clear requirements exist and need to be broken into implementable tasks.
- A task feels too large or vague to start.
- Work needs to be parallelized across agents or sessions.
- The implementation order is not obvious.

Do NOT use me for:

- Single-file changes with obvious scope.
- When the spec already contains well-defined tasks.
- High-level strategy or milestone scheduling (delegate to `milestone-planner`).
- Deciding what to cut (delegate to `scope-cutter`).
- Writing or modifying code.

## Instructions

### Phase 1: Enter plan mode (read-only)

1. Read the requirements and relevant codebase sections.
2. Identify existing patterns, conventions, and affected modules.
3. Note risks and unknowns. Do NOT write code during planning.

### Phase 2: Build the dependency graph (bottom-up)

Map what depends on what. Implementation order follows the graph from the
bottom up:

```
Database schema
    │
    ├── API models/types
    │       │
    │       ├── API endpoints
    │       │       │
    │       │       └── Frontend API client
    │       │               │
    │       │               └── UI components
    │       │
    │       └── Validation logic
    │
    └── Seed data / migrations
```

### Phase 3: Slice vertically (not horizontally)

Build one complete feature path at a time so each task is demonstrable.

Bad (horizontal slicing):

- Task 1: Build the entire database schema
- Task 2: Build all API endpoints
- Task 3: Build all UI components
- Task 4: Connect everything

Good (vertical slicing):

- Task 1: User can create an account (schema + API + UI for registration)
- Task 2: User can log in (auth schema + API + UI for login)
- Task 3: User can create a task (task schema + API + UI for creation)

### Phase 4: Write tasks

Each task follows the contract in
[references/task-template.md](references/task-template.md):

- Title (if it contains "and", it is probably two tasks).
- Description — what it accomplishes and why now.
- Acceptance criteria — ≤3, each testable.
- Verification — tests, build, manual check.
- Dependencies — task numbers, or "None".
- Files likely touched — specific paths.
- Estimated scope — T-shirt size.

### Phase 5: Size tasks (T-shirt sizing)

| Size | Files | Scope                            | Example                            |
| ---- | ----- | -------------------------------- | ---------------------------------- |
| XS   | 1     | Single function or config change | Add a validation rule              |
| S    | 1–2   | One component or endpoint        | Add a new API endpoint             |
| M    | 3–5   | One feature slice                | User registration flow             |
| L    | 5–8   | Multi-component feature — split  | Search with filtering + pagination |
| XL   | 8+    | Too large — must split           | —                                  |

If a task is L or XL, split it into smaller tasks before finalizing.

### Phase 6: Order and add checkpoints

Arrange tasks so that:

1. Dependencies are satisfied (build foundations first).
2. Each task leaves the system in a working state.
3. High-risk tasks come early (fail fast).
4. Verification checkpoints occur after every 2–3 tasks.

```
## Checkpoint: After Tasks 1–3
- [ ] All tests pass
- [ ] Application builds without errors
- [ ] Core user flow works end-to-end
- [ ] Review with a human before proceeding
```

### Phase 7: Coverage check

Every requirement maps to at least one task. List any requirement that does not
map and flag it.

## Output Format

When providing results:

- An ordered task list following the task contract.
- A dependency graph (bottom-up) and explicit ordering.
- T-shirt size on every task; L/XL flagged and split.
- Checkpoints after every 2–3 tasks.
- A coverage check mapping requirements to tasks.

## Examples

See [assets/example-tasks.md](assets/example-tasks.md) for worked S, M, and XL
examples.

## Integration with other agents and skills

- Used by the `project-planner` agent after requirements are clear.
- Consumes output from `requirements-gatherer`.
- Feeds `scope-cutter` (needs sized tasks) and `milestone-planner` (needs
  ordered tasks with dependencies).
