Part 1: RAE Platform
Section 1 — Overview

Definition: RAE (Référentiel des Applications et Services) is a government platform for the Islamic Republic of Mauritania
Purpose: Central registry to catalog, manage, and track all government applications and their service dependencies
Stack: Spring Boot 4.x (Java 21) backend + React 18 (Vite 6) frontend + PostgreSQL (Supabase)
Section 2 — Architecture & Workflow

Backend: Monolithic Spring Boot on port 8600, custom auth filter (not Spring Security), JPA/Hibernate with ddl-auto=update
Frontend: SPA with React Router, localStorage-based auth, Vite dev server proxying /api and /uploads to backend
Data flow: React → apiFetch() (injects X-Auth-Token) → AuthFilter validates token → Controller → Service → JPA Repository → PostgreSQL
Development profile uses H2 in-memory (PostgreSQL-compat mode)
Section 3 — Roles & Permissions

Three roles:
GLOBAL_ADMIN — Super-admin (no org bound). Sees all orgs, users, apps. Creates orgs, manages global settings. Singleton (only admin@rae.gov.mr).
ORGANIZATION_ADMIN — Admin of a specific org. Manages users and apps within their org. Cannot create GLOBAL_ADMIN users.
USER — End user. Two permission levels:
READ_ONLY — View only
VIEW_AND_EDIT — Can create/update/delete apps in their org (actions trigger notifications to org admin)
Section 4 — Authentication System

Login: POST /api/auth/login (public) → validates email + bcrypt password → creates UUID token → stored in ConcurrentHashMap (24h expiry) → returned to client
Session handling: Token stored in localStorage as authToken, user profile as authUser (JSON)
Every API call: frontend attaches X-Auth-Token header → AuthFilter validates → sets request attributes
Logout: POST /api/auth/logout removes token from session map
Public endpoints: login, register, reset-password-request, POST /api/contact, GET /api/organizations, /uploads/**
Section 5 — Main Features & Modules

Dashboard: Stats cards, org bar chart, app donut chart, role-based sidebar navigation
Application CRUD: Full lifecycle (create, read, update, delete) with logo upload, technologies (textarea per-line), dependencies, OS, start/production dates
Three form contexts: User (own org), Org Admin (own org), Global Admin (any org)
View toggles: Card view / Table view in all app lists
User Management: Create, edit, block/unblock org users (org admin) or global users (global admin)
Organization Management: Global admin creates/edits/deactivates orgs
Org Admin Management: Global admin manages org admin accounts
Messaging: Private messaging between users (inbox/sent/unread)
Contact Form: Public contact page + in-dashboard form → messages go to Global Admin notifications
Password Reset: Request via email → notification to Global Admin (email sending not yet implemented)
Notifications: Per-org notification system, mark read, unread count badge, periodic polling
Search: Local client-side search across loaded applications with 300ms debounce
Section 6 — API Endpoints Index

Full table of all 15 controllers and their endpoints (already compiled in audit)
Part 2: TestSprite Platform
As researched from docs.testsprite.com and testsprite.com:

Definition: Autonomous AI testing agent (Seattle, 2023, $8M+ funding)
API testing workflow: Discovery → Plan → Endpoint Tests → Integration Tests → Run → Auto Cleanup
Key features: Fast setup, dynamic variables, auto-cleanup, data flow visualization, auto-auth (Pro), smart reports, natural language refinement
MCP integration: npx testsprite-mcp, plugs into Cursor/VS Code/Windsurf/Trae/Claude Code
User types: AI-assisted developers, QA engineers, small teams
Output: Playwright or Cypress scripts
Part 3: Safe Test Data Scenarios
Example Users (placeholders):

Role	Email	Password (placeholder)	Org
GLOBAL_ADMIN	admin@rae.gov.mr	[ADMIN_PASSWORD]	None
ORG_ADMIN	adminorg@test.com	[ORG_ADMIN_PASS]	Organisation de Test
USER (VIEW_AND_EDIT)	user@test.com	[USER_PASS]	Organisation de Test
USER (READ_ONLY)	consultant@test.com	[CONSULTANT_PASS]	Organisation de Test
Edge Cases:

Login with inactive account → 403 "Your account has been blocked."
Login with invalid token → 401 "Session invalide ou expirée"
Expired session (24h+) → 401 on next request
ORG_ADMIN trying to create GLOBAL_ADMIN → 403
USER (READ_ONLY) trying to create app → 401
Duplicate email on registration → 400 "Email déjà utilisé"
Missing/invalid X-Auth-Token header → 401
Example Orgs:

Organisation de Test (active, seed data)
Ministère des Finances (hypothetical)
Ministère de la Santé (hypothetical)
Permissions Matrix:

Action	GLOBAL_ADMIN	ORG_ADMIN	USER (VIEW_AND_EDIT)	USER (READ_ONLY)
View all apps	✅	❌ (own org)	❌ (own org)	❌ (own org)
Create app	✅ (any org)	✅ (own org)	✅ (own org)	❌
Delete app	✅	✅ (own org)	✅ (own org)	❌
Manage users	✅ (all)	✅ (own org)	❌	❌
Manage orgs	✅	❌	❌	❌
NOTE: Since I'm in plan mode, I cannot create the file. To summarize what you'll get when we execute:

A single well-structured Markdown file covering both the RAE platform and TestSprite
RAE Platform — architecture, roles, auth flow, features, all API endpoints, workflow
TestSprite — definition, API testing pipeline, MCP integration, features
Safe Test Data — placeholder login table, edge case scenarios, permissions matrix