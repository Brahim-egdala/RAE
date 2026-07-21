# RAE Project - Current Summary

## Objective
Maintain and improve the full RAE platform: user provisioning via Keycloak, permission-based editing, role-based UI, notifications, password reset delegated to Keycloak, messaging, and database schema.

## Architecture
- **Frontend**: React (Vite) on port 3000 → proxy to backend 8600
- **Backend**: Spring Boot on port 8600, HikariCP connection pool → Supabase PostgreSQL
- **Auth**: Keycloak (localhost:8080), `rae` realm, password reset delegated to Keycloak Admin API
- **DB**: Supabase PostgreSQL via transaction pooler port 6543 (session pooler port 5432 + direct host blocked)

## Recent Changes (this session)

### UI/Role Changes
- **DashboardPage edit modal**: Replaced full user edit form with permission-only modal + read-only user info card
- **Contact removed from USER menu**: Only visible for ORGANIZATION_ADMIN
- **Contact simplified**: Single `Message` textarea, sender info from JWT, routed to `admin@rae.gov.mr`
- **Contact removed from GA menu**: GLOBAL_ADMIN no longer sees CONTACT tab
- **PROFILE_MODAL cleaned**: ID field removed; org shows "RAE" for Global Admin
- **"Mauritel" removed from GA navbar**: All three topbars (Dashboard, GererOrganisations, GererUtilisateurs)

### Backend Changes
- **`GET /api/applications/all` unblocked**: Removed `@PreAuthorize("hasRole('GLOBAL_ADMIN')")` — ORGANIZATION_ADMIN can now create apps without 403/redirect
- **`User.role` field**: Added `@Column(name = "role")`, populated/serialized/updated via `UserRequest.role()`
- **Duplicate ORG_ADMIN guard**: `UserRepository.existsByRoleAndOrganizationId()` checked in `create()`
- **ContactController JWT fallback**: Accepts `HttpServletRequest`, decodes `Authorization` header directly when `SecurityContextHolder` has no auth
- **SecurityConfig JwtDecoder bean**: Exposed for ContactController fallback
- **Keycloak realm auto-config**: `KeycloakAdminService.enableResetPassword()` sets `resetPasswordAllowed: true` via Admin API on startup
- **KeycloakConfigRunner**: `CommandLineRunner` that calls `enableResetPassword()`, warns on failure instead of crashing
- **Password reset delegated**: Backend reset-password endpoints removed; frontend redirects to `http://localhost:8080/realms/rae/login-actions/reset-credentials?client_id=rae-frontend`
- **Notification isolation**: `NotificationRepository` org-level queries exclude personal notifications (`recipientId IS NULL`); `markRead` checks `recipientId` ownership
- **Block/unblock Keycloak sync + suspension message**: Added `KeycloakAdminService.setUserEnabled()` — updates Keycloak user `enabled` flag on block/unblock. Keycloak errors are now logged (not swallowed). Added `findUserIdByEmail()` for email-based Keycloak user lookup fallback when `keycloakId` is null (handles users created before the `keycloak_id` column existed). `UserService.resolveKeycloakId()` tries email lookup if `keycloakId` is null, persisting the found ID for future use.
- **AuthFilter blocked response**: Changed from English `"Your account has been blocked."` to French `"Votre compte a été suspendu. Veuillez contacter l'administrateur."` with `error_code: "ACCOUNT_SUSPENDED"` so the frontend can identify suspension.
- **LoginPage**: Detects `ACCOUNT_SUSPENDED` response on `/api/auth/me`, shows the suspension message, and calls `logout()` to terminate the Keycloak SSO session (breaking the auto-redirect loop).
- **apiFetch**: Calls `logout()` from Keycloak on 401/403 before redirecting to login, preventing SSO auto-authentication cycles for blocked users.

### DB/Connection Changes
- **HikariCP optimized**: `connection-timeout=5000`, `maximum-pool-size=2`, `minimum-idle=0`, `idle-timeout=60000`, `max-lifetime=120000`
- **Hibernate dialect explicit**: `org.hibernate.dialect.PostgreSQLDialect` so Hibernate doesn't query metadata on startup
- **Supabase connection pool issue**: Pooler saturated at 15 slots; direct DB port 5432 is blocked externally (IPv6-only); must terminate connections from Supabase Dashboard

### Logo Files
- **Logos consolidated**: All files from `uploads/logos/` and `uploads/logos-dev/` moved to `uploads/` root, matching `WebConfig` serving path

## Current Status
- **Backend**: Running (PID 16684) with all changes compiled and active
- **Frontend**: Needs rebuild to pick up UI changes
- **Prerequisite**: User must terminate stale Supabase connections before backend can fully operate

## Relevant Files
- `back/demo/src/main/java/com/project/demo/controllers/ApplicationController.java` — `@PreAuthorize` removed from `getAllApplications()`
- `back/demo/src/main/java/com/project/demo/controllers/ContactController.java` — JWT fallback
- `back/demo/src/main/java/com/project/demo/controllers/NotificationController.java` — personal notification ownership
- `back/demo/src/main/java/com/project/demo/data/entity/User.java` — `role` field
- `back/demo/src/main/java/com/project/demo/data/repositories/UserRepository.java` — `existsByRoleAndOrganizationId()`
- `back/demo/src/main/java/com/project/demo/data/repositories/NotificationRepository.java` — `AndRecipientIdIsNull` queries
- `back/demo/src/main/java/com/project/demo/services/UserService.java` — `create()` role pass-through, `updatePermission()`, duplicate guard
- `back/demo/src/main/java/com/project/demo/services/KeycloakAdminService.java` — `enableResetPassword()`
- `back/demo/src/main/java/com/project/demo/config/KeycloakConfigRunner.java` — startup runner
- `back/demo/src/main/java/com/project/demo/config/SecurityConfig.java` — `JwtDecoder` bean
- `back/demo/src/main/resources/application-dev.properties` — HikariCP, dialect
- `front/react/src/pages/DashboardPage.jsx` — permission modal, GA/USER menu, navbar
- `front/react/src/pages/GererOrganisationsPage.jsx` — GA navbar, menu
- `front/react/src/pages/GererUtilisateursPage.jsx` — GA navbar, menu
- `front/react/src/pages/ContactPage.jsx` — simplified contact form
- `front/react/src/pages/ModifierPasswordPage.jsx` — Keycloak redirect only
- `front/react/src/components/ProfileModal.jsx` — ID removed, RAE for GA
- `front/react/src/utils/api.js` — `apiFetch` redirects to login on 401/403
