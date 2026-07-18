# Changelog

All notable changes to AI-CyberShield are documented here. Format loosely follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added — Sprint 7: Team Management UI (2026-07-18)

- `/dashboard/team`: member table (avatar, name, email, role, active/deactivated status), inline role changes, deactivate-with-confirmation, "Add team member" dialog — all wired to Sprint 6's backend endpoints
- `/dashboard/settings`: organization profile (name, read-only slug), rename form (owner-only)
- `lib/rbac.ts`: client-side RBAC helpers (`canManageUsers`, `canRenameOrganization`, `canChangeRole`, `canDeactivate`) mirroring `backend/app/services/user_service.py`'s rules exactly — UX guidance only, explicitly documented as non-authoritative since the backend independently re-enforces every rule
- `lib/validation/user-schemas.ts`: Zod schemas for admin-created users and org rename, mirroring backend `schemas/user.py`/`schemas/organization.py`
- `lib/api/organizations.ts`, `lib/api/users.ts`: typed API functions
- `hooks/use-organization.ts`, `hooks/use-users.ts`: React Query hooks (list/create/update/deactivate, cache invalidation on mutation)
- New `ui/` primitives: `Badge`, `Select`, `Dialog` (new `@radix-ui/react-dialog`, `@radix-ui/react-select` dependencies)
- New `types/organization.ts` mirroring backend schemas field-for-field
- 24 new frontend tests (RBAC logic, schema validation, TeamPage rendering/RBAC-gating) — suite total now 62/62

### Verification approach for this sprint

No browser-automation tool is available in this environment, so full click-through end-to-end testing wasn't possible. Verification instead relied on: (1) the backend side of every endpoint this UI calls was already live-smoke-tested with real HTTP requests in Sprint 6; (2) static contract-matching — every frontend API function's request/response shape was checked field-by-field against the backend Pydantic schemas it calls; (3) a clean production build (`npm run build`) with no type errors; (4) 62/62 unit/integration tests passing. This is weaker than a true end-to-end pass and is flagged here rather than implied — a manual click-through (or adding Playwright/Cypress in a future sprint) would close the gap.

### Added — Sprint 6: Org & User Management (2026-07-18)

- `GET /organizations/me`, `PATCH /organizations/me` (owner-only rename)
- `GET /users`, `GET /users/{id}` — org-scoped, paginated list + single lookup, any authenticated org member
- `POST /users` — owner/admin creates a new user directly in their org (see interim tradeoff below)
- `PATCH /users/{id}` — update `full_name` (self or owner/admin), `role` (owner/admin only), `is_active` (owner/admin only)
- `DELETE /users/{id}` — soft delete (`is_active=False`), owner/admin only
- New `OrganizationService` and `UserService` (business logic layer), new repository methods (`list_in_org`, `count_in_org`, `get_by_id_in_org`, `count_active_owners_in_org`, `update_name`) — no schema/model changes, no new migration needed
- New schemas: `schemas/organization.py`, `schemas/user.py`; new shared helper `core/validators.py`
- **Security invariants enforced and tested:**
  - Every user query is scoped by `organization_id` taken from the caller's JWT, never from client input — a user cannot view or act on another org's data even by guessing a valid UUID (`test_user_cannot_see_users_in_another_org`)
  - An org must always retain at least one active `OWNER` — blocked both on role-change-away-from-owner and on deactivation (`test_cannot_demote_last_owner`, `test_cannot_deactivate_last_owner_via_another_admin`)
  - Only an `OWNER` can grant or revoke `OWNER` status — an `ADMIN` cannot promote themselves or a peer to owner (`test_admin_cannot_promote_to_owner`)
  - Users cannot deactivate their own account (`test_cannot_deactivate_self`)
  - A deactivated user cannot log in (`test_owner_can_deactivate_analyst`)
- 18 new backend tests (27/27 total), plus a full live smoke test against a real running server exercising every new endpoint end-to-end (not just the mocked/isolated test suite)

### Known interim tradeoff (documented deliberately, not hidden)

- `POST /users` has the admin set the new user's password directly — there is no email/invite system yet, so the admin must relay the password out-of-band. This is not a real invite flow. Replace with an email-based invite + forced first-login password reset once an email service exists (flagged in code comments and in `schemas/user.py`).

### Added — Sprint 5: Auth Pages (2026-07-17)

- `/login` and `/signup` pages, both client components using React Hook Form + Zod
- `lib/validation/auth-schemas.ts` — Zod schemas mirroring backend `app/schemas/auth.py` validation exactly, including the 72-**byte** (not character) bcrypt password limit, checked via `TextEncoder` for correct multi-byte handling
- `lib/api-errors.ts` — normalizes FastAPI's two error shapes (string `detail` from `HTTPException`, array `detail` from Pydantic 422s) into a single display string
- New `ui/` primitives: `Input`, `Label`, `FormError`
- `AuthCard` shared layout wrapper for login/signup
- Successful login/signup now stores tokens via `tokenStore`, calls `AuthProvider.refetchUser()`, and redirects to `/dashboard`
- 18 new frontend tests (Zod schema edge cases, API error extraction, LoginPage integration with mocked API client) — suite total now 38/38
- Added `@radix-ui/react-label` dependency

### Fixed — a real cross-stack bug found via smoke testing (not caught by mocked tests)

- **Backend, `AuthService.signup_organization`**: `db.commit()` was called *before* `_issue_tokens()`, so the `RefreshToken` row created during token issuance (which only `flush()`es, never commits on its own) was silently discarded. Signup responses looked completely normal — valid-looking access and refresh tokens — but the refresh token didn't exist in the database, so the very next `/auth/refresh` call would fail with 401. `login()` already had the correct ordering; only `signup_organization()` had the bug.
- **Found via an actual live smoke test** (real backend + real HTTP calls with the frontend's exact request/response contract), not via the mocked frontend test suite or the existing backend test suite — both had already been reporting green.
- **Root cause of why existing backend tests missed it**: the test fixture (`tests/conftest.py`) reused one shared `AsyncSession` across every request within a test. SQLAlchemy's `flush()` makes pending writes visible to further queries *within the same session* even without `commit()` — but production's `get_db` hands each HTTP request a brand-new session, where only committed data is visible to other sessions. The fixture's convenience shortcut was hiding a commit-ordering bug that only manifests under realistic session-per-request behavior.
- **Fixed both the bug and the blind spot**: moved the `commit()` in `signup_organization()` to after `_issue_tokens()` (also making org+user+refresh-token creation atomic in one transaction), and rewrote `tests/conftest.py` to open a fresh session per request (via a per-test temp-file SQLite DB, since committed writes need to actually persist across separate connections — in-memory SQLite doesn't share state across connections). Verified the fix is real by reverting it, confirming the new fixture fails (`git stash` + rerun), then restoring it and confirming green.
- Added a regression test, `test_refresh_token_issued_at_signup_is_usable`, plus the existing `test_refresh_token_rotation` now genuinely exercises this path instead of accidentally passing.

### Added — Sprint 4: Frontend Foundation (2026-07-17)

- Initialized Next.js 15.5.20 (App Router) + TypeScript + Tailwind CSS 3.4 + shadcn/ui-style component system
- React Query for server state, React Hook Form + Zod dependencies installed (forms land with auth pages, next sprint)
- Framer Motion for the mobile sidebar drawer transition
- App shell: `Sidebar` (static desktop / animated mobile drawer), `Topbar` (mobile menu trigger, theme toggle, user menu), `Footer`
- Dark/light theme via `next-themes`, full HSL design-token palette (light + dark) wired through Tailwind config
- Auth state management: `AuthProvider` (React Context) + `useAuth` hook — session bootstrap via `/auth/me`, logout, no login/signup UI yet (explicitly deferred)
- `ProtectedRoute` guard component + `/dashboard` route group wired to it
- API client (`lib/api-client.ts`): Axios instance targeting the FastAPI backend, automatic access-token header injection, automatic refresh-on-401 with single-flight de-duplication for concurrent requests
- Reusable UI primitives: Button, Card, Skeleton, Avatar, Separator, Tooltip, DropdownMenu
- Loading / Error / Empty state components, plus Next.js App Router `loading.tsx`, `error.tsx`, `not-found.tsx`
- 20 unit tests (Vitest + Testing Library) covering utils, token storage, Button, state components, ThemeToggle
- Root README (backend + frontend quick start) and this CHANGELOG

### Fixed (found during this sprint's build/verification, not left for later)

- Sidebar: initial draft used Framer Motion's inline `transform` style combined with a `lg:translate-x-0` Tailwind class to hide/show on breakpoints — inline styles always win over class-based CSS regardless of media query, which would have hidden the sidebar on desktop. Rewrote as two components: a static always-visible desktop `<aside>` and a separately-mounted animated mobile drawer.
- `package.json` initially pinned `next@15.1.6`, which `npm audit` flagged as having a disclosed CVE. Bumped to `15.5.20` (latest stable Next.js 15.x).
- `axios@1.7.9` had multiple disclosed advisories (SSRF, prototype pollution). Bumped to `1.18.1`.
- `vitest@2.1.8` — **critical** RCE advisories (GHSA-9crc-q9x8-hgqq, GHSA-5xrq-8626-4rwp) affecting the Vitest API/UI server. Bumped to `3.2.7`.
- Missing `--popover` / `--popover-foreground` CSS variables referenced by `DropdownMenuContent`/`TooltipContent` but never defined in `globals.css` — added for both light and dark themes.
- Test suite: `jsdom` doesn't implement `window.matchMedia`, which `next-themes` calls on mount — added a polyfill in `tests/setup.ts` rather than skipping theme-related tests.
- Initial `app/(dashboard)` used Next.js route-group syntax, which excludes the segment from the URL — nav links pointing at `/dashboard` would have 404'd. Renamed to a plain `app/dashboard/` folder.

### Known accepted risk (not fixed this sprint, documented deliberately)

- `npm audit` still reports 2 moderate vulnerabilities: an `esbuild` dev-server issue (only exploitable if an attacker can reach your local dev server) pulled in transitively by Vitest/Vite, and a `postcss` XSS advisory bundled *inside* Next.js's own dependency tree (`node_modules/next/node_modules/postcss`). Both require breaking major-version bumps (Vitest 4.x, or a Next.js major version beyond the requested "Next.js 15") to fully resolve. Revisit when either project ships a 15.x/3.x-compatible patch, or when the team approves the major bump.
- Auth token storage (access token in memory, refresh token in `localStorage`) is weaker than httpOnly cookies against XSS. Flagged in `README.md` and `api-client.ts`; proper fix requires a backend change (cookie-based session issuance) out of scope for this sprint.

## Auth & Multi-Tenant Foundation (2026-07-17)

### Added

- FastAPI backend: Clean Architecture (api → services → repositories → models), Repository Pattern, Dependency Injection
- `Organization`, `User` (with `UserRole`: owner/admin/analyst/viewer), `RefreshToken` models — row-level multi-tenancy via `organization_id`
- JWT auth: access (15m) + rotating refresh (7d) tokens, bcrypt password hashing, SHA-256-hashed refresh token storage
- Endpoints: `POST /auth/signup`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`
- RBAC scaffold: `require_roles()` dependency factory, not yet applied to any route beyond `/me`
- Alembic migration `0001_initial_auth_schema`
- Docker Compose: postgres (pgvector image), redis, backend, celery_worker
- 8 tests (pytest + httpx + in-memory SQLite), full auth flow coverage

### Fixed (found during this sprint's build/verification)

- SQLAlchemy `pool_size`/`max_overflow` kwargs are Postgres/QueuePool-specific and crash against SQLite — made conditional on `DATABASE_URL` dialect.
- Test fixture import order (`import app.models` after `from app.main import app`) silently rebound the `app` name to the package module, shadowing the FastAPI instance — fixed by import ordering.
- `passlib[bcrypt]==1.7.4` incompatible with `bcrypt>=5.0` (removed `__about__.__version__` API passlib relies on for its self-test) — pinned `bcrypt==4.0.1`.
- Password schema allowed up to 128 characters; bcrypt has a hard 72-**byte** limit and silently truncates beyond it — now explicitly rejected at the Pydantic layer instead of silently truncated.
- SQLite/aiosqlite returns naive `datetime` for `DateTime(timezone=True)` columns (Postgres doesn't have this issue) — refresh-token expiry comparison now normalizes to UTC-aware before comparing.
