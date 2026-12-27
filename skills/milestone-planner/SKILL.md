---
name: milestone-planner
description: >
  Use this skill when you have an ordered, sized task list and need to group it
  into shippable milestones. It sequences milestones dependency-aware,
  smallest-valuable-increment first, and gives each milestone a ship target,
  per-milestone acceptance criteria, a risk rating, and the value it delivers.
  Do not use for decomposing individual tasks (delegate to task-breakdown),
  writing per-task acceptance criteria (delegate to task-breakdown), or
  deciding what to cut (delegate to scope-cutter). Returns a milestone schedule.
license: MIT
compatibility: opencode, claude
metadata:
  audience: developers
  workflow: project-planning
---

# Milestone Planner Skill

## What I Do

- Group a prioritized, sized task list into shippable milestones.
- Order milestones so dependencies are respected and the smallest valuable
  increment ships first.
- Give each milestone a ship target, acceptance criteria, a risk rating, and a
  one-sentence statement of the value it delivers.
- Flag cross-milestone risks, dependencies, and fallbacks.

## When to Use Me

- You have a task list and need to organize it into milestones.
- You need ship targets or delivery windows for groups of tasks.
- You want to identify the smallest valuable increment to ship first.
- You need per-milestone risk ratings and dependency ordering.

Do NOT use me for:

- Decomposing individual tasks (delegate to `task-breakdown`).
- Writing acceptance criteria for individual tasks (delegate to
  `task-breakdown`).
- Identifying scope to cut or defer (delegate to `scope-cutter`).
- Writing or modifying code.

## Instructions

### Phase 1: Review the task list

1. Read all tasks with their dependencies, acceptance criteria, and T-shirt
   sizes.
2. Confirm tasks are ordered with dependencies satisfied.
3. Identify high-risk tasks flagged earlier.

### Phase 2: Define milestones

Group tasks into milestones. Each milestone should:

- Contain a cohesive set of tasks that deliver value together.
- Respect dependencies (a milestone cannot start before the milestones it
  depends on complete).
- Be small enough to ship in a reasonable window (1–2 weeks suggested).
- Start with the smallest valuable increment.

Use the structure in
[references/milestone-template.md](references/milestone-template.md).

### Phase 3: Sequence milestones

Order milestones so that:

1. Dependencies between milestones are respected.
2. The smallest valuable increment ships first.
3. High-risk milestones come early (fail fast).
4. Each milestone leaves the system in a working state.

### Phase 4: Identify cross-milestone risks

For each milestone, note:

- What could delay it?
- What depends on it?
- What is the fallback if it slips?

## Output Format

When providing results:

- A milestone schedule with one section per milestone.
- Each milestone: name, ship target, tasks included, acceptance criteria, risk
  rating, delivered value, and dependencies.
- Explicit ordering with dependency notes.
- The smallest valuable increment identified as Milestone 1.

## Examples

### Example 1: Three milestones from a task list

**Input:** Tasks 1–9 (auth vertical slices, profile slices, search slices),
with search depending on profile.

**Output:**

- Milestone 1 (smallest valuable increment): Tasks 1–3 — "A user can register
  and log in." Risk: Low.
- Milestone 2: Tasks 4–6 — "A user can view and edit their profile." Risk:
  Medium. Depends on Milestone 1.
- Milestone 3: Tasks 7–9 — "A user can search other profiles." Risk: High
  (depends on profile data + search infra). Depends on Milestone 2.

## Integration with other agents and skills

- Used by the `project-planner` agent after tasks are sized and scoped.
- Consumes output from `task-breakdown` and `scope-cutter`.
- Produces the milestone section of the final plan document.
