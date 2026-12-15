---
name: sdd-workflow
description: >-
  Guides Spec-Driven Development (SDD) in the eshi e-commerce repository.
  Use whenever implementing a new feature, modifying existing behavior,
  refactoring a domain module, or when the user asks to work with SDD or specs.
---

# SDD Workflow for `eshi`

Follow this 4-phase lifecycle for every non-trivial change in `eshi`. Do not jump straight to code.

## Phase 0 — Context & Constitution Check
1. Read `specs/constitution.md`.
2. Read the relevant baseline spec in `specs/01-catalog-home/`, `specs/02-cart-checkout/`, `specs/03-auth-account/`, or `specs/04-admin-media-api/`.
3. Scaffold a new feature folder:
   ```bash
   npm run spec:new -- <feature-slug>
   ```
   This creates `specs/<NN>-<feature-slug>/` containing `spec.md`, `plan.md`, and `tasks.md`.

## Phase 1 — Specify (`spec.md`)
Fill out `specs/<NN>-<feature-slug>/spec.md` focusing on **what** and **why** (no low-level code details yet):
- Clear objective and in-scope / out-of-scope boundaries.
- Primary user flow and edge cases.
- Security / AppSec requirements (auth, RBAC, input validation, data ownership, webhook integrity if applicable).
- Bilingual (`es` / `en`) requirements.
- Testable acceptance criteria checkboxes.

**Gate 1:** Present `spec.md` to the user and get confirmation before planning/coding.

## Phase 2 — Technical Plan (`plan.md`)
Fill out `specs/<NN>-<feature-slug>/plan.md` focusing on **how** within `eshi`'s stack:
- Explicit compliance check against `specs/constitution.md`.
- Prisma schema changes (`prisma/schema.prisma`) and migration/push commands.
- API Route Handlers (`src/app/api/...`), Zod schemas, and auth guards (`requireAdminApi` / `auth()`).
- UI pages/components (`src/app/[lang]/...`, `src/app/admin/...`, `src/components/...`) and Zustand store updates.
- Verification steps mapped 1:1 to acceptance criteria.

## Phase 3 — Atomic Tasks (`tasks.md`)
Break the plan into small, verifiable checkboxes in `specs/<NN>-<feature-slug>/tasks.md`.

**Gate 2:** Confirm the plan and tasks with the user before editing application code.

## Phase 4 — Implement, Verify & Sync Baseline
1. Execute tasks in order, marking `- [x]` in `tasks.md` as each task finishes.
2. Verify every acceptance criterion from `spec.md`.
3. Update `spec.md` status from `Draft` / `Approved` to `Implemented`.
4. If the change modifies core domain behavior, update the corresponding baseline spec (`specs/01..04/spec.md`).
5. Run:
   ```bash
   npm run spec:check
   ```
   to confirm all specs and checklists are valid.
