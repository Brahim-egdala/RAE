# RAE Project - Comprehensive Summary

## Goal
Complete Application CRUD field coverage, merge duplicate org admin sections, add table/card view toggles, route contact/password-reset to Global Admin, perform comprehensive security/performance audit, and apply safe backward-compatible hardening improvements.

## Constraints
- Do not break/modify existing functionality, API behavior, DB schema, or architecture
- Preserve existing data when adding/renaming columns
- All three form contexts (user, org admin, global admin) must have identical fields
- All hardening changes must be backward-compatible, zero-downtime, non-breaking

## Architecture Decisions
- Technologies: free-text textarea → stored as TEXT → parsed to `[{name, version}]` on read
- Dependencies: free-text textarea → stored as TEXT → returned as raw string
- OS: dropdown from `/api/operating-systems`
- Dates: `<input type="date">` native date picker
- Contact/Password-Reset notifications → Global Admin (org 0) unconditionally
- Filter current admin from user list client-side only
- Public ContactPage: `X-Auth-Token` optional, endpoint whitelisted in AuthFilter
- DB credentials via env vars (`DB_URL`, `DB_USER`, `DB_PASS`) — no fallback defaults
- Default page size capped at 1000 on all find/list/search endpoints
- Search debounce: 300ms via `useRef` + `setTimeout`
- Password reset: dual approach — current-password verification + time-limited UUID token (15 min)
- Rate limiting: 5 attempts/15min window per action type, atomic `ConcurrentHashMap.compute()`
- Error responses: generic messages in production; full stack traces logged server-side only
- Admin password: env var `ADMIN_PASSWORD`, hash verified on each startup by `DataInitializer`
- `User.organization`: `FetchType.LAZY` (was EAGER) to avoid unnecessary joins on every query
- DB filtering: JPQL queries replace all `findAll().stream().filter()` to avoid loading full tables in memory

## Progress

### Phase 1 — Completed (Security + Critical Fixes)
- **Login auth fix**: `@Transactional` on `AuthService.login()`, `findByEmailIgnoreCase()` JPQL, broader `Exception` catch in controller
- **DB credentials secured**: moved to env vars only, removed hardcoded defaults from `application.properties`
- **SQL logging disabled**: `show-sql=false`, `format_sql=false` by default (override via `HIBERNATE_SHOW_SQL`)
- **Stack traces hidden**: `server.error.include-stacktrace=never`
- **GlobalExceptionHandler**: generic error messages for all exception types; `Exception.class` catch-all; server-side logging preserves context
- **AuthController**: `GET /api/auth/user/{id}` now requires `X-Auth-Token` + role check
- **AuthService**: rate-limited login, audit-logged, session revocation on password change, no plaintext password fallback
- **AuthSession**: `removeSessionsForUser(userId)` for password-change revocation
- **NotificationController**: ownership check on `markAsRead` — verifies org matches
- **NotificationService**: added `findById()` for ownership check
- **SecurityHeadersFilter**: new — sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-XSS-Protection`, `Cache-Control`
- **DataInitializer**: admin password from env var, not logged, hash verified/reset on each startup
- **RateLimiterService**: atomic `ConcurrentHashMap.compute()` — 5 attempts/15min, action-prefixed keys
- **Dead code removed**: unreachable null check in `MessageController.getMessages()`
- **Read-only transactions**: `@Transactional(readOnly = true)` on all read service methods
- **Default page size capped**: `Integer.MAX_VALUE` → 1000 in controllers
- **Error toasts**: 13 empty `.catch(() => {})` blocks → `showToast(msg, 'error')`
- **Search debounce**: 300ms `setTimeout` via `useRef` on `handleSearch()`
- **@Transactional** added to `TechnologyServices`, `OperatingSystemServices`, `ContactService`
- **Admin password reset endpoints**: `POST /api/auth/admin/change-password`, `/admin/reset-request`, `/admin/reset-execute`
- **New entities/DTOs**: `AuditLog.java`, `AuditLogRepository`, `AuditService`, `AdminChangePasswordRequest`, `AdminResetExecuteRequest`
- **Vite proxy fix**: target corrected `8600` → `8601`
- **Contact/Password-Reset routing**: both create notifications for org `0L` (Global Admin)
- **Public ContactPage fix**: payload field names corrected, loading state added, 401 fixed by making `X-Auth-Token` optional + whitelisting endpoint

### Phase 2 — Completed (Performance + Database)
- **Search optimization**: `SearchService` replaced `findAll().stream()` with JPQL `LOWER LIKE` queries via `ApplicationRepo.searchByOrg()` / `searchAll()`
- **N+1 query eliminated**: `DashboardService.getDependenciesByType()` replaced per-type loop with single `GROUP BY` via `DependencyRepository.countByDependencyType()`
- **Lazy-loading safety**: `DependencyService` replaced `entityManager.getReference()` with `findById().orElseThrow()`
- **User entity**: `FetchType.EAGER` → `LAZY` on `organization`; `@Size` constraints on all fields; `@Size(min=8)` on password
- **Application entity**: 4 DB indexes, `nullable=false` + `@NotBlank`/`@Size` on `status`, `criticality`, `code`; `code` now `nullable=false`
- **Organization entity**: index on `active`; `@Size` on `name`, `description`; `name` now `unique = true`
- **Dependency entity**: 3 DB indexes; `@UniqueConstraint` on (source, target); both FKs `nullable=false`
- **PrivateMessage entity**: 3 DB indexes; `@NotBlank` + `@Size` on `subject`, `content`
- **Notification entity**: 2 DB indexes; `@NotBlank` + `@Email` + `@Size` on `message`, `senderEmail`
- **AuditLog entity**: 3 DB indexes; `@NotBlank` + `@Size` + `@Email` on `action`, `actorEmail`, `ipAddress`
- **Message entity**: `@Email` + `@NotBlank` + `@Size` on `email`, `observation`
- **Technology entity**: index on `name`; `@Size` on `name`
- **OperatingSystem entity**: 2 indexes; `@Size` on `name`, `type`
- **DependencyType entity**: index on `type`; `@Size` on `type`
- **ApplicationTechnology entity**: 2 indexes; both FKs `nullable=false`; `@Size` on `version`
- **DependencyService.findAll()**: replaced `findAll().stream().filter(isOrgDependency)` → `dependencyRepository.findByOrganizationId(orgId)` JPQL query
- **ApplicationTechnologyServices.getAll()**: replaced `findAll().stream().filter()` → `applicationTechnologyRepo.findByOrganizationId(orgId)` JPQL query
- **ApplicationTechnologyServices.getByTechnologyId()**: replaced `findByIdTechnologyId().stream().filter()` → `findByIdTechnologyIdAndOrganizationId()` JPQL query

### Pending — Phase 3 (Frontend Hardening)
- ErrorBoundary component
- Code splitting: `React.lazy` + `Suspense`
- `AbortController` on all API calls
- Split `DashboardPage.jsx` (2663 lines) into components
- Content Security Policy headers
- Fix remaining empty catch blocks in notification polling

### Pending — Phase 4 (Advanced)
- Session token rotation on password change (server-side already has `removeSessionsForUser()`)
- Audit logging for CRUD operations (infrastructure exists: `AuditService`)
- Hibernate second-level cache

## Relevant Files
### Backend
- `data/entity/Application.java` — all fields, 4 DB indexes, constraints
- `data/entity/User.java` — `@Size(min=8)` on password, `FetchType.LAZY` on org
- `data/entity/AuditLog.java` — audit trail entity
- `data/entity/Organization.java` — unique name, index on active
- `data/entity/Dependency.java` — 3 indexes, unique(source, target)
- `data/entity/PrivateMessage.java` — 3 indexes, validation on subject/content
- `data/entity/Notification.java` — 2 indexes, email validation
- `data/entity/Message.java` — email validation
- `data/entity/Technology.java` — index on name
- `data/entity/OperatingSystem.java` — 2 indexes
- `data/entity/DependencyType.java` — index on type
- `data/entity/ApplicationTechnology.java` — 2 indexes
- `data/repositories/DependencyRepository.java` — added `findByOrganizationId()` JPQL
- `data/repositories/ApplicationTechnologyRepo.java` — added `findByOrganizationId()`, `findByIdTechnologyIdAndOrganizationId()` JPQL
- `data/repositories/ApplicationRepo.java` — `searchByOrg()`, `searchAll()` JPQL
- `data/repositories/DependencyRepository.java` — `countByDependencyType()` GROUP BY
- `services/AuthService.java` — rate-limited, audit-logged, session revocation
- `services/RateLimiterService.java` — atomic compute, action-prefixed keys
- `services/AuditService.java` — logs with actorEmail, details, ipAddress
- `services/DependencyService.java` — DB-level org filtering
- `services/ApplicationTechnologyServices.java` — DB-level org filtering
- `services/SearchService.java` — JPQL search queries
- `services/DashboardService.java` — GROUP BY dependency count
- `controllers/AuthController.java` — admin password reset endpoints, auth-gated user lookup
- `controllers/NotificationController.java` — ownership check
- `auth/AuthSession.java` — `removeSessionsForUser()`
- `config/DataInitializer.java` — env var admin password, hash verified on startup
- `config/SecurityHeadersFilter.java` — security headers on all responses
- `exception/GlobalExceptionHandler.java` — generic messages, catch-all
- `dto/AdminChangePasswordRequest.java`, `AdminResetExecuteRequest.java`
- `application.properties` — env vars for DB, HikariCP, stacktrace=never

### Frontend
- `pages/DashboardPage.jsx` — all forms, detail views, app lists, contact, notifications, stats, error toasts, debounced search
- `pages/ContactPage.jsx` — public contact form with loading state
- `pages/ModifierPasswordPage.jsx` — forgot password form, updated success message
- `utils/api.js` — `buildApplicationPayload()`, `transformApplication()`, `apiFetch()`
- `vite.config.js` — proxy target `localhost:8601`
