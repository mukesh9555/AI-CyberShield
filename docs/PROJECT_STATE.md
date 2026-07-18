# AI-CyberShield — Project State

> **Purpose of this document:** paste this back to Claude at the start of any new session where continuity matters. It is the source of truth — not Claude's memory.
> **Last updated:** 2026-07-18 (Sprint 7)

> **Sprint numbering note:** the person's instructions labeled the frontend-foundation work "Sprint 4," implying prior sprints not reflected in this document. This document only has records of two units of work so far: the Auth backend (referred to below as "Module 1" for historical reasons) and Sprint 4 (frontend foundation). If Sprints 1–3 exist elsewhere, their state is not captured here and compatibility with them is not guaranteed.


---

## 1. Product Definition

AI-powered SOC (Security Operations Center) platform, multi-tenant B2B SaaS.
Planned capability roadmap: log/event ingestion → anomaly detection → phishing/email
analysis → AI SOC-copilot chat. (Confirm/refine scope before Module 3.)

## 2. Tech Stack (locked — do not change without explicit justification)

| Layer | Choice | Notes |
|---|---|---|
| Backend | FastAPI (Python 3.12), async | Clean Architecture, Repository Pattern, DI |
| Frontend | Next.js 15.5.20 (App Router, TS) | **Built — Sprint 4.** Tailwind 3.4, shadcn/ui-style components, React Query 5, RHF+Zod installed (unused until auth pages) |
| Primary DB | PostgreSQL 16 + pgvector | Single durable store, avoids Mongo/FAISS sprawl |
| Cache/Queue | Redis | Sessions, rate-limiting, Celery broker |
| Background jobs | Celery | Worker service defined in docker-compose |
| Auth | Custom JWT (access 15m / refresh 7d, rotating) | Row-level multi-tenancy via `organization_id` |
| Infra (dev) | Docker Compose | K8s deferred to later module |
| AI orchestration | Deferred | Decide LangChain vs LangGraph vs custom when detection engine module starts |

## 3. Repository Structure (current)

```
ai-cybershield/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   ├── script.py.mako
│   │   └── versions/0001_initial_auth_schema.py
│   ├── pytest.ini
│   ├── app/
│   │   ├── main.py                        # FastAPI entrypoint, composition root
│   │   ├── core/
│   │   │   ├── config.py                  # pydantic-settings, get_settings()
│   │   │   └── security.py                # bcrypt hashing, JWT create/decode
│   │   ├── db/
│   │   │   ├── base.py                    # Declarative Base, UUIDMixin, TimestampMixin
│   │   │   └── session.py                 # async engine, get_db() dependency
│   │   ├── models/                        # SQLAlchemy ORM
│   │   │   ├── organization.py
│   │   │   ├── user.py                    # UserRole enum: owner/admin/analyst/viewer
│   │   │   └── refresh_token.py
│   │   ├── repositories/                  # ONLY layer with raw queries
│   │   │   ├── organization_repository.py # + update_name (Sprint 6)
│   │   │   ├── user_repository.py         # + list_in_org, count_in_org, get_by_id_in_org, count_active_owners_in_org (Sprint 6)
│   │   │   └── refresh_token_repository.py
│   │   ├── schemas/
│   │   │   ├── auth.py                    # Pydantic request/response contracts
│   │   │   ├── organization.py            # NEW Sprint 6
│   │   │   └── user.py                    # NEW Sprint 6
│   │   ├── services/
│   │   │   ├── auth_service.py            # business logic, AuthError hierarchy
│   │   │   ├── organization_service.py    # NEW Sprint 6
│   │   │   └── user_service.py            # NEW Sprint 6 — RBAC + last-owner safeguard live here
│   │   └── api/
│   │       ├── deps.py                    # get_current_user, require_roles()
│   │       └── v1/
│   │           ├── __init__.py            # api_router aggregation (+ orgs/users, Sprint 6)
│   │           ├── auth.py                # /auth/{signup,login,refresh,logout,me}
│   │           ├── organizations.py       # NEW Sprint 6
│   │           └── users.py               # NEW Sprint 6
│   └── tests/
│       ├── conftest.py                    # per-request-session test fixtures
│       ├── helpers.py                     # NEW Sprint 6 — signup/login test wrappers
│       ├── test_auth.py                   # 9 tests
│       ├── test_organizations.py          # NEW Sprint 6 — 4 tests
│       └── test_users.py                  # NEW Sprint 6 — 14 tests
├── frontend/
│   ├── package.json
│   ├── tsconfig.json / next.config.mjs / tailwind.config.ts / postcss.config.mjs
│   ├── vitest.config.ts
│   ├── .env.local.example
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx                 # root layout, wraps <Providers>
│   │   │   ├── page.tsx                   # public landing page
│   │   │   ├── globals.css                # HSL design tokens, light+dark
│   │   │   ├── loading.tsx / error.tsx / not-found.tsx
│   │   │   ├── login/page.tsx             # Sprint 5
│   │   │   ├── signup/page.tsx            # Sprint 5
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx             # <ProtectedRoute><AppShell>
│   │   │       ├── page.tsx               # placeholder dashboard home
│   │   │       ├── team/page.tsx          # NEW Sprint 7
│   │   │       └── settings/page.tsx      # NEW Sprint 7
│   │   ├── components/
│   │   │   ├── layout/                    # sidebar.tsx, topbar.tsx, footer.tsx, app-shell.tsx
│   │   │   ├── theme/                     # theme-provider.tsx, theme-toggle.tsx
│   │   │   ├── auth/                      # auth-provider.tsx, protected-route.tsx, auth-card.tsx
│   │   │   ├── team/                      # NEW Sprint 7 — create-user-dialog, member-role-select, deactivate-user-dialog
│   │   │   ├── states/                    # loading-state.tsx, error-state.tsx, empty-state.tsx
│   │   │   ├── providers/                 # providers.tsx (Theme+Query+Auth+Tooltip composition)
│   │   │   └── ui/                        # button, card, skeleton, avatar, separator, tooltip, dropdown-menu, input, label, form-error, badge, select, dialog (badge/select/dialog NEW Sprint 7)
│   │   ├── lib/
│   │   │   ├── utils.ts, api-client.ts, query-client.ts, api-errors.ts, rbac.ts (NEW Sprint 7)
│   │   │   ├── api/                       # NEW Sprint 7 — organizations.ts, users.ts
│   │   │   └── validation/                # auth-schemas.ts, user-schemas.ts (NEW Sprint 7)
│   │   ├── hooks/                         # use-auth.ts, use-organization.ts (NEW Sprint 7), use-users.ts (NEW Sprint 7)
│   │   └── types/                         # auth.ts, organization.ts (NEW Sprint 7) — both mirror backend schemas exactly
│   └── tests/                             # 62 tests, all passing (Vitest + Testing Library)
├── README.md
├── CHANGELOG.md
└── docs/
    └── PROJECT_STATE.md                   # this file
```

## 4. Completed Modules

### ✅ Module 1 — Auth & Multi-Tenant Foundation (Session 1, 2026-07-17)

**What it does:**
- `POST /api/v1/auth/signup` — creates a new Organization (tenant) + first User as `OWNER`
- `POST /api/v1/auth/login` — email/password → access + refresh token pair
- `POST /api/v1/auth/refresh` — rotating refresh (old token revoked, new pair issued)
- `POST /api/v1/auth/logout` — revokes a refresh token
- `GET /api/v1/auth/me` — returns current user from access token

**Org & user management (Sprint 6):**
- `GET/PATCH /api/v1/organizations/me` — view/rename own org (rename is owner-only)
- `GET /api/v1/users`, `GET /api/v1/users/{id}` — list/view org members (org-scoped)
- `POST /api/v1/users` — owner/admin creates a user directly (interim: no invite email yet)
- `PATCH /api/v1/users/{id}` — update name/role/active status (RBAC + last-owner safeguards)
- `DELETE /api/v1/users/{id}` — soft-deactivate (owner/admin)
- RBAC scaffold: `UserRole` enum (owner/admin/analyst/viewer) + `require_roles()` dependency factory, ready for use by future protected routes

**Database tables:** `organizations`, `users`, `refresh_tokens` (migration `0001_initial_auth_schema`)

**Test status:** 8/8 passing (`pytest tests/ -v`), covers signup, duplicate-email rejection, login success/failure, protected-route auth, refresh rotation + reuse rejection, logout revocation, weak-password rejection.

**Bugs found & fixed during build (for institutional memory — don't reintroduce):**
1. SQLAlchemy `pool_size`/`max_overflow` kwargs are Postgres/QueuePool-only — crash on SQLite. Fixed by conditionally applying them only when `DATABASE_URL` starts with `postgresql`.
2. Naming collision in test fixtures: `import app.models` after `from app.main import app` silently rebound `app` to the package, shadowing the FastAPI instance. Fixed by import ordering (FastAPI's `app` imported last).
3. `passlib[bcrypt]==1.7.4` is incompatible with `bcrypt>=5.0` (removed `__about__.__version__`). **Pinned `bcrypt==4.0.1`.**
4. Password schema allowed up to 128 chars, but bcrypt has a hard 72-**byte** limit and silently truncates. Now explicitly rejected (not truncated) above 72 bytes at the Pydantic layer.
5. SQLite/aiosqlite returns naive `datetime` even for `DateTime(timezone=True)` columns (Postgres doesn't have this problem). Refresh-token expiry comparison now normalizes to UTC-aware before comparing, so logic is correct on both backends.

### ✅ Sprint 4 — Frontend Foundation (2026-07-17)

**What it does:** Next.js 15 app shell with no auth pages yet (deliberately deferred per sprint scope).

- Layout: responsive Sidebar (static on desktop, animated drawer on mobile via Framer Motion), Topbar (mobile menu trigger, theme toggle, user menu dropdown), Footer
- Theming: `next-themes`-driven dark/light mode, full HSL token palette in `globals.css`, no FOUC (attribute-based class switching)
- Auth state (not auth *pages*): `AuthProvider` context bootstraps session via `GET /auth/me` on mount if a refresh token is present; `useAuth()` hook; `ProtectedRoute` guard redirects unauthenticated users to `/login` (page doesn't exist yet — that's next sprint)
- API client: Axios wired to `NEXT_PUBLIC_API_BASE_URL`, auto-attaches bearer token, auto-refreshes on 401 with single-flight de-duplication so concurrent requests don't each trigger their own refresh call
- Reusable `ui/` primitives (shadcn/ui pattern): Button, Card, Skeleton, Avatar, Separator, Tooltip, DropdownMenu
- Loading/Error/Empty state components + Next.js App Router conventions (`loading.tsx`, `error.tsx`, `not-found.tsx`)
- Accessibility: visible focus rings (`:focus-visible` ring token), `aria-label`s on icon-only buttons, `role="status"`/`role="alert"` on loading/error states, `aria-current="page"` on active nav links

**Test status:** 20/20 passing (`npm run test`). Typecheck clean, lint clean, production build succeeds.

**Bugs found & fixed during build (institutional memory):**
1. Sidebar draft mixed Framer Motion inline `transform` with a `lg:translate-x-0` Tailwind class — inline styles always beat class-based CSS regardless of breakpoint, which would've hidden the sidebar on desktop. Rewrote as a static desktop `<aside>` + separately-mounted animated mobile drawer.
2. `next@15.1.6` (initially pinned) had a disclosed CVE — bumped to `15.5.20` (latest stable 15.x).
3. `axios@1.7.9` had multiple disclosed advisories — bumped to `1.18.1`.
4. `vitest@2.1.8` had **critical** RCE advisories affecting its API/UI server — bumped to `3.2.7`.
5. `globals.css` was missing `--popover`/`--popover-foreground` tokens that `DropdownMenuContent`/`TooltipContent` referenced — added for both themes.
6. `jsdom` doesn't implement `window.matchMedia`, which `next-themes` needs — polyfilled in `tests/setup.ts`.
7. Used Next.js route-group syntax (`app/(dashboard)`) which excludes the segment from the URL, breaking `/dashboard` links — renamed to a plain `app/dashboard/` folder.

**Known accepted risk (see CHANGELOG for full detail):** 2 moderate `npm audit` findings remain (`esbuild` dev-server-only, and a `postcss` advisory bundled inside Next.js's own tree) — both require breaking major-version bumps outside this sprint's scope. Also: refresh token in `localStorage` (not httpOnly cookie) is a known interim weakness pending a backend change.

**Explicitly NOT built this sprint (by instruction):** login page, signup page, any form using React Hook Form/Zod (both installed, unused).

> **Note added retroactively (Sprint 5):** `backend/app/services/auth_service.py` — a file completed in Module 1 — was modified during Sprint 5. This is a deliberate, documented exception to the "don't touch completed modules" rule: Sprint 5's live smoke test surfaced a real bug in that file (commit-ordering, see Sprint 5 section below) that had nothing to do with frontend code. Fixing it in place was correct; leaving a known-broken auth flow in place to preserve module boundaries would not have been.

### ✅ Sprint 5 — Auth Pages (2026-07-17)

**What it does:** `/login` and `/signup` pages, React Hook Form + Zod, wired to the `AuthProvider`/`apiClient` built in Sprint 4.

- `lib/validation/auth-schemas.ts`: Zod schemas mirroring `backend/app/schemas/auth.py` exactly, including bcrypt's 72-**byte** (not character) limit via `TextEncoder`
- `lib/api-errors.ts`: normalizes FastAPI's two error shapes into one display string
- New `ui/` primitives: `Input`, `Label`, `FormError`; shared `AuthCard` layout
- On success: stores tokens, calls `refetchUser()`, redirects to `/dashboard`

**Test status:** 38/38 frontend tests passing, 9/9 backend tests passing (one new regression test added). Typecheck/lint/build all clean.

**A real bug found via live smoke testing (not mocks) — full detail in CHANGELOG:**

`AuthService.signup_organization()` committed the DB session *before* issuing tokens, so the refresh token created during signup was flushed but never committed — silently discarded. Signup responses looked completely valid; the very next `/auth/refresh` call would 401. Neither the backend's own test suite nor the frontend's mocked tests caught this — it only surfaced when I ran a real backend and hit it with real HTTP calls end-to-end.

**Deeper fix, not just a patch:** the backend test fixture itself was masking this class of bug — it reused one shared DB session across all requests in a test, so `flush()`-without-`commit()` was invisible to the test even though it would fail in production (where every request gets a fresh session). Rewrote `tests/conftest.py` to open a new session per request, matching production exactly. Verified this actually closes the gap by reverting the fix and confirming the new fixture fails, then restoring it and confirming green — not just asserted.

**Lesson for future sprints:** mocked frontend tests and isolated backend unit tests are necessary but not sufficient — this sprint's actual cross-stack bug was only caught by running both services for real and exercising the full request lifecycle. Consider adding a lightweight cross-stack smoke test to CI once a proper CI pipeline exists (not yet built).

### ✅ Sprint 6 — Org & User Management (2026-07-18)

**What it does:** RBAC-protected CRUD for organizations and users, built on Module 1's existing `Organization`/`User`/`UserRole`/`require_roles()` scaffold. No new DB columns/tables — no new migration.

- `GET/PATCH /organizations/me` (rename is owner-only)
- `GET /users` (paginated), `GET /users/{id}`, `POST /users` (owner/admin), `PATCH /users/{id}`, `DELETE /users/{id}` (soft delete, owner/admin)
- **Security invariants, enforced in `UserService` and covered by tests:** every query org-scoped via JWT (never client input); an org always keeps ≥1 active owner; only an owner can grant/revoke owner status; self-deactivation blocked; deactivated users can't log in.

**Test status:** 27/27 backend passing (18 new). Also ran a full live smoke test against a real running server hitting every new endpoint with real HTTP calls — not just the test suite — after Sprint 5's lesson that mocked/isolated tests can miss cross-cutting bugs. All endpoints behaved correctly on the first live pass.

**Files touched outside this sprint's new files (additive only, not behavioral changes to existing code):**
- `app/api/v1/__init__.py` — registered the two new routers
- `app/repositories/organization_repository.py`, `app/repositories/user_repository.py` — added new methods (`update_name`, `list_in_org`, `count_in_org`, `get_by_id_in_org`, `count_active_owners_in_org`); every existing method is untouched. This is different from Sprint 5's `auth_service.py` change, which fixed a bug in existing logic — this sprint only added new capability alongside old.

**Known interim tradeoff:** `POST /users` has the admin set the new user's password directly (relayed out-of-band) — there's no email/invite system yet. Flagged in `schemas/user.py` and CHANGELOG; replace with a real invite flow once email infra exists.

**Not built this sprint:** any frontend UI for team/org management (Sprint 6 was backend-only by my own scoping — a "Team Management" frontend sprint is a natural follow-up whenever you want it).

### ✅ Sprint 7 — Team Management UI (2026-07-18)

**What it does:** frontend for Sprint 6's endpoints — `/dashboard/team` (member list, role changes, deactivate, add-member dialog) and `/dashboard/settings` (org rename, owner-only).

- `lib/rbac.ts` mirrors backend `UserService`'s RBAC rules client-side (UX only — backend re-enforces everything; explicitly documented as non-authoritative)
- New `ui/` primitives: `Badge`, `Select`, `Dialog`
- React Query hooks for org/user CRUD with cache invalidation on mutation

**Test status:** 62/62 frontend tests passing (24 new), typecheck/lint/build all clean. Backend untouched: 27/27 still passing.

**Verification gap, disclosed rather than hidden:** no browser-automation tool is available in this environment, so I could not click through the actual UI end-to-end. Verification instead relied on: the backend side of these exact endpoints was already live-smoke-tested with real HTTP calls in Sprint 6; every frontend API function's payload was checked field-by-field against the backend Pydantic schemas; a clean production build; and the test suite. This is a real gap, not a formality — worth a manual click-through before you'd call this production-ready, or a Playwright/Cypress sprint if that gap needs closing systematically.

**Not built this sprint:** pagination controls in the UI (backend supports `page`/`page_size`, `useUsers()` accepts them, but the team page always requests page 1 — fine at current scale, revisit once an org can plausibly exceed one page of members). Also no "reactivate a deactivated user" UI action, even though the backend's `PATCH /users/{id}` with `is_active: true` supports it — deliberately out of scope, add if you want it.

### ⬜ Detection engine (scope TBD, needs your input) (not started)

## 5. Environment Setup (for a fresh session/machine)

```bash
cd ai-cybershield/backend
cp .env.example .env          # then set a real JWT_SECRET_KEY: openssl rand -hex 32
cd ..
docker compose up -d postgres redis
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
# separately, run tests:
pytest tests/ -v
```

```bash
cd ai-cybershield/frontend
cp .env.local.example .env.local   # point NEXT_PUBLIC_API_BASE_URL at your backend
npm install
npm run dev
# separately, run tests:
npm run test
```

## 6. Open Decisions Needing Your Input

- Confirm the product wedge (which detection capability ships first)
- Email verification flow (signup currently sets `is_verified=False` and does nothing further — deliberate placeholder, not forgotten)
- K8s manifests: when to introduce (Module N, not yet)
- AI orchestration library choice: defer until Module 4 scoping

## 7. Hard Rules Recap
- Do not rename `organization_id`, table names, or existing endpoints without explicit approval.
- Do not modify Module 1 files when building Module 2+ unless the task explicitly requires an auth-layer change.
- Every new module gets its own migration file (never edit `0001_initial_auth_schema.py` after this point — add a new revision).
