# Example Tasks

These examples show well-formed tasks following the task-breakdown contract.

## Example 1: Small (S) — Single endpoint

## Task 2: Add GET /api/customers endpoint

**Description:** Implement a GET endpoint that returns a list of all customers
from the database, including pagination support. This is the first customer API
endpoint and establishes the pattern for subsequent endpoints.

**Acceptance criteria:**

- [ ] Returns HTTP 200 with a JSON array of customer objects
- [ ] Supports `page` and `limit` query parameters for pagination
- [ ] Returns an empty array (not an error) when no customers exist

**Verification:**

- [ ] Tests pass: `npm test -- --grep "customers"`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: curl the endpoint and verify the JSON shape

**Dependencies:** Task 1 (database schema for customers)

**Files likely touched:**

- `services/src/customers/customers.controller.ts`
- `services/src/customers/customers.service.ts`
- `services/src/customers/customers.module.ts`

**Estimated scope:** S

## Example 2: Medium (M) — Feature slice (vertical)

## Task 4: User can create a customer (schema + API + UI)

**Description:** End-to-end customer creation: database migration, a
`POST /api/customers` endpoint, validation, and a simple form in the admin UI.
This is the first full vertical slice for customer management.

**Acceptance criteria:**

- [ ] `POST /api/customers` creates a customer and returns 201
- [ ] Validation rejects missing required fields with 400
- [ ] The form submits and shows success/error state; the new customer appears
      in the list view

**Verification:**

- [ ] Tests pass: `npm test -- --grep "create-customer"`
- [ ] Build succeeds: `npm run build` (backend + frontend)
- [ ] Manual check: submit the form and verify the customer appears

**Dependencies:** Task 2 (GET endpoint), Task 3 (customer validation schema)

**Files likely touched:**

- `services/src/customers/customers.controller.ts`
- `services/src/customers/customers.dto.ts`
- `apps/web/src/app/features/customers/customer-create.component.ts`
- `apps/web/src/app/features/customers/customer-create.component.html`

**Estimated scope:** M

## Example 3: XL (flagged for splitting)

## Task 8: Full search with filtering, pagination, and export (XL — split)

**Description:** Build a search feature with full-text search, multiple filters,
pagination, and CSV export. This is too large for one task.

**Split into:**

- Task 8a: Search API endpoint with pagination (S)
- Task 8b: Filter API by category/status (S)
- Task 8c: Search UI with filter controls (M)
- Task 8d: CSV export action (S)

**Estimated scope:** XL → split into 4 tasks
