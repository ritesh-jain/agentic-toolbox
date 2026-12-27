# Scope Criteria Reference

Criteria for classifying tasks as KEEP, DEFER, CUT, or SPLIT.

## Effort vs. Value Matrix

| Effort \ Value | High         | Medium | Low   |
| -------------- | ------------ | ------ | ----- |
| XS / S         | KEEP         | KEEP   | DEFER |
| M              | KEEP         | DEFER  | CUT   |
| L / XL         | SPLIT + KEEP | DEFER  | CUT   |

## Classification Definitions

### KEEP

High value with acceptable effort. Build in the current milestone.

### DEFER

Moderate value or effort that does not justify immediate work. Postpone to a
later milestone or release.

### CUT

Low value with high effort. Remove from scope entirely. Do not build.

### SPLIT

XL task too large to estimate or implement reliably. Break into smaller (S/M)
tasks first, then re-classify each piece.

## Rules

1. **Never cut a High-value, XS/S task** — these are quick wins.
2. **Always split XL tasks** before classifying — an XL task cannot be reliably
   kept or cut as-is.
3. **Defer before cutting** — if unsure, defer rather than cut; it is easier to
   un-defer than to re-add cut scope.
4. **Record the reason** for every CUT or DEFER decision so it can be revisited
   later.
5. **Flag L/XL for splitting** regardless of value; only High-value L/XL tasks
   survive as split pieces.
