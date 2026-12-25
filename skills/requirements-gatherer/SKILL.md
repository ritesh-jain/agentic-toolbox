---
name: requirements-gatherer
description: >
  Use this skill when a project request is vague, ambiguous, or missing success
  criteria and you need to discover and structure what to build and why before
  any planning begins. It runs a calibrated interactive interview (asking only
  about dimensions not already answered), scores completeness with a traffic
  light (🟢🟡🔴), and defines WHAT and WHY — never HOW. Do not use for technical
  design, architecture decisions, task decomposition, or writing code. Returns
  a structured requirements document plus a list of open questions.
license: MIT
compatibility: opencode, claude
metadata:
  audience: developers
  workflow: project-planning
---

# Requirements Gatherer Skill

## What I Do

- Turn a rough idea, brief, or half-formed request into a structured
  requirements document.
- Ask calibrated questions — only about dimensions the user has not already
  answered — one question at a time via the `question` tool.
- Score completeness with a traffic light (🟢 ready / 🟡 gaps remain /
  🔴 too thin) before producing output.
- Define WHAT the system must do and WHY it matters — never HOW it is built.
- Record assumptions explicitly and surface open questions for the user.

## When to Use Me

- The request is ambiguous, vague, or missing key details.
- Success criteria are undefined ("done" is not measurable).
- Constraints (deadline, resources, integrations, breaking changes) are unclear.
- The request mixes background context with actual requirements.
- A solution is proposed but the underlying problem is not yet clear.

Do NOT use me for:

- Technical design, architecture, or technology selection (that is HOW).
- Task decomposition or implementation planning (delegate to `task-breakdown`).
- Writing or modifying code.
- Inventing business rules the user did not state or clearly imply.

## Instructions

### Phase 1: Orient and restate

1. Read any provided brief, ticket, or document in full before asking anything.
2. Restate the request in one or two sentences to confirm understanding.
3. Scan the input against the dimensions below. Mark each as **stated**,
   **implied**, or **missing**. Do not re-ask dimensions already answered.

Dimensions to assess:

- **What** — What should the system do? What outcomes are expected?
- **Why** — What problem does this solve? What is the motivation?
- **Who** — Which users or personas benefit, and in what context?
- **When** — Triggers, sequences, timing, or deadlines.
- **Constraints** — What must NOT happen; hard limits (legal/contractual vs.
  preference).
- **Priority** — MVP vs. nice-to-have; what gets cut if time is short.
- **Edge cases** — What happens when things go wrong or inputs are unexpected.
- **Security / compliance** — Auth, data sensitivity, regulatory constraints.

### Phase 2: Calibrated interview

1. Ask **one question at a time** via the `question` tool; wait for the answer.
2. Steer each question by what the previous answer revealed — follow up on gaps,
   ambiguities, and surprises. Do not defer gap questions to the end.
3. Calibration rules:
   - **Vague brief (near-zero context):** establish **Why before What**.
   - **Solution-framed input:** ask about the problem the solution was meant to
     solve, not the solution itself. If the user confirms the choice is fixed
     and non-negotiable, record it as a constraint and move on.
   - **Deadline mentioned:** record it, and ask what is most at risk and what
     gets cut if it slips.
   - **Multiple features:** clarify whether they share a release and priority;
     plan one requirements document per logically distinct feature.
4. Stop when the goal, affected users, at least one constraint, and key edge
   cases are resolved — or after ~8 questions, whichever comes first. Record
   remaining unknowns as Open Questions.

### Phase 3: Challenge and track assumptions

1. Scan for contradictions between stated constraints, goals, or stakeholders.
   Name conflicts explicitly; classify each as hard (legal/contractual) or soft
   (preference). Hard constraints win.
2. Every requirement must trace to something the user stated or clearly
   implied. Flag anything speculative as `[Assumption — confirm]` and move it to
   Open Questions — never silently include or drop it.
3. Probe for missing error cases, forgotten edge cases, implicit requirements,
   vague terms ("fast", "secure"), and uncovered actors.

### Phase 4: Score completeness (traffic light)

Before producing output, rate readiness:

- 🟢 **Ready** — Goal, affected users, at least one constraint, and key edge
  cases are all resolved. Proceed to output.
- 🟡 **Gaps remain** — Some dimensions still missing but not blocking. Produce
  the document with those items flagged as Open Questions.
- 🔴 **Too thin** — Cannot plan responsibly. Ask 1–2 more targeted questions
  before producing output.

State the traffic light and the reason in the output.

### Phase 5: Produce the requirements document

Use the structure in
[references/requirements-template.md](references/requirements-template.md).
Include only sections that apply; omit empty optional sections or replace with
"None identified from this interview."

## Output Format

When providing results:

- A structured markdown requirements document (goal, objectives, constraints,
  success criteria, assumptions, out-of-scope, open questions).
- A completeness traffic light (🟢🟡🔴) with a one-line justification.
- All open questions phrased so they are answerable (yes/no, choice, or short
  text).
- No HOW: no class names, file paths, architectural layer names, or technology
  choices in the output.

## Examples

### Example 1: Vague feature request

**Input:** "We need a customer management page."

**Output:** 🟡 Gaps remain. Requirements document with goal ("customer
management page"), objectives (create, view, edit customers), constraints (none
stated), and open questions ("Which fields does a customer have?", "Who can
access this page?", "Does it need search/filter?").

### Example 2: Solution-framed request

**Input:** "Add Redis with LRU eviction for caching."

**Output:** Reframes to the problem: "What is slow or breaking that made caching
feel necessary?" Captures the underlying need (e.g., "reduce p95 latency on the
dashboard") as the requirement; records Redis as a `[constraint — confirm]`
pending the user's authority over that choice.

## Integration with other agents and skills

- Used by the `project-planner` agent as the first pipeline stage.
- Feeds `task-breakdown`, which needs clear requirements to decompose.
- Consumes context from `agentic-resource-gatherer` when researching prior art.
