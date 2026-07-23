# RAE - Base de donnees (Supabase PostgreSQL)

## Table des matieres

1. [Presentation](#presentation)
2. [Connexion a la base de donnees](#connexion-a-la-base-de-donnees)
3. [Schemas de la base](#schemas-de-la-base)
4. [Schema public - Tables de l'application](#schema-public---tables-de-lapplication)
5. [Diagramme des relations](#diagramme-des-relations)
6. [Detail des tables](#detail-des-tables)
7. [Index et contraintes](#index-et-contraintes)
8. [Donnees de test (seed data)](#donnees-de-test-seed-data)
9. [Configuration Hibernate](#configuration-hibernate)
10. [Sauvegarde et restauration](#sauvegarde-et-restauration)
11. [Supervision et maintenance](#supervision-et-maintenance)
12. [Guide de demarrage](#guide-de-demarrage)
13. [FAQ et troubleshooting](#faq-et-troubleshooting)

---

## Presentation

La base de donnees RAE est hebergee sur **Supabase**, une plateforme PostgreSQL managed
situee sur AWS. Elle stocke toutes les donnees du referentiel des applications
gouvernementales de la Republique Islamique de Mauritanie.

**Version PostgreSQL** : 17.6
**Fichier de backup** : `backup.sql` (8600 lignes)

---

## Connexion a la base de donnees

### Parametres de connexion

| Parametre | Valeur |
|-----------|--------|
| **Host** | `aws-0-eu-west-1.pooler.supabase.com` |
| **Port** | `5432` |
| **Database** | `postgres` |
| **User** | `postgres.zurehijvoununirfrgut` |
| **Password** | `24068Supnum` |
| **Schema** | `public` |
| **Utilisateur (login)** | `24038@supnum.mr` |
| **Entreprise** | `ministere de tes` |

### URL de connexion JDBC (pour le backend)

```
jdbc:postgresql://aws-0-eu-west-1.pooler.supabase.com:5432/postgres
```

### URL de connexion directe (pour outils SQL)

```
postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres
```

### Connexion avec psql

```bash
psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"
```

### Connexion avec DBeaver / pgAdmin

| Champ | Valeur |
|-------|--------|
| Host | `aws-0-eu-west-1.pooler.supabase.com` |
| Port | `5432` |
| Database | `postgres` |
| Username | `postgres.zurehijvoununirfrgut` |
| Password | `24068Supnum` |
| SSL | `require` |

### Pooler Transaction (port 6543)

Le backend utilise le port **6543** pour les connexions via le pooler de Supabase :

```
jdbc:postgresql://aws-0-eu-west-1.pooler.supabase.com:6543/postgres
```

> **Important** : Le port 6543 est le pooler transaction - il gere automatiquement les
> connexions et est recommande pour les applications. Le port 5432 est la connexion directe.

---

## Schemas de la base

La base Supabase contient plusieurs schemas :

| Schema | Proprietaire | Description |
|--------|-------------|-------------|
| `public` | postgres | **Schema de l'application RAE** (tables metier) |
| `auth` | supabase_auth_admin | Authentification Supabase |
| `storage` | supabase_storage_admin | Stockage de fichiers |
| `extensions` | postgres | Extensions PostgreSQL |
| `realtime` | supabase_realtime_admin | Temps reel (WebSockets) |
| `graphql` | supabase_admin | GraphQL |
| `graphql_public` | supabase_admin | GraphQL public |
| `vault` | supabase_admin | Secrets chiffres |
| `pgbouncer` | pgbouncer | Pool de connexions |

### Extensions activees

| Extension | Schema | Description |
|-----------|--------|-------------|
| `pg_stat_statements` | extensions | Statistiques de requetes |
| `pgcrypto` | extensions | Fonctions cryptographiques |
| `uuid-ossp` | extensions | Generation d'UUIDs |
| `supabase_vault` | vault | Stockage securise de secrets |

---

## Schema public - Tables de l'application

Le schema `public` contient **12 tables** pour l'application RAE :

| Table | Description | Nombre de colonnes |
|-------|-------------|-------------------|
| `applications` | Applications gouvernementales | 15 |
| `users` | Utilisateurs du systeme | 9 |
| `organizations` | Ministeres / organisations | 4 |
| `technologies` | Technologies (Java, React, etc.) | 2 |
| `operating_systems` | Systemes d'exploitation | 3 |
| `dependencies` | Dependances entre applications | 6 |
| `dependency_types` | Types de dependances | 2 |
| `application_technologies` | Association App-Technologie | 3 |
| `audit_logs` | Journaux d'audit | 6 |
| `messages` | Messages du formulaire contact | 4 |
| `notifications` | Notifications aux utilisateurs | 7 |
| `private_messages` | Messages prives | 8 |

---

## Diagramme des relations

```
┌─────────────────────────────────────────────────────────────────┐
│                         SCHEMA PUBLIC                           │
│                                                                 │
│  ┌──────────────────┐         ┌──────────────────────────┐     │
│  │  organizations   │1       *│      applications        │     │
│  │──────────────────│─────────│──────────────────────────│     │
│  │ id          (PK) │         │ id                  (PK) │     │
│  │ name        (UQ) │         │ name                (NN) │     │
│  │ description      │         │ description              │     │
│  │ active     (DF=1)│         │ status                   │     │
│  └──────────────────┘         │ criticality              │     │
│                               │ code                (UQ) │     │
│                               │ hosting_environment      │     │
│  ┌──────────────────┐         │ start_date               │     │
│  │ operating_systems│1       *│ production_date          │     │
│  │──────────────────│─────────│ logo_url                 │     │
│  │ id          (PK) │         │ technologies             │     │
│  │ name        (UQ) │         │ dependencies             │     │
│  │ type        (NN) │         │ organization_id      (FK)│     │
│  └──────────────────┘         │ operating_system_id  (FK)│     │
│                               └──────────┬───────────────┘     │
│                                          │                      │
│         ┌────────────────────────────────┼──────────────┐       │
│         │                                │              │       │
│         │                                │              │       │
│  ┌──────▼────────────────┐    ┌──────────▼─────┐  ┌────▼────────────┐
│  │application_technologies│   │  dependencies  │  │   (textes)      │
│  │──────────────────────│    │────────────────│  │ technologies    │
│  │ application_id   (FK)│    │ id        (PK) │  │ dependencies    │
│  │ technology_id    (FK)│    │ source_app (FK)│  └─────────────────┘
│  │ version              │    │ target_app (FK)│
│  └──────────┬───────────┘    │ dep_type   (FK)│
│             │                │ rel_type       │
│             *                │ description    │
│  ┌──────────▼───────────┐    └────────────────┘
│  │   technologies       │
│  │──────────────────────│    ┌─────────────────────────┐
│  │ id             (PK)  │    │    dependency_types      │
│  │ name           (UQ)  │    │─────────────────────────│
│  └──────────────────────┘    │ id                 (PK) │
│                              │ type               (UQ) │
│  ┌──────────────────────┐    └─────────────────────────┘
│  │       users          │
│  │──────────────────────│
│  │ id              (PK) │    ┌─────────────────────────┐
│  │ full_name       (NN) │    │     notifications        │
│  │ email           (UQ) │    │─────────────────────────│
│  │ password             │    │ id                 (PK) │
│  │ keycloak_id     (UQ) │    │ message            (NN) │
│  │ role                 │    │ organization_id    (NN) │
│  │ permission           │    │ sender_email            │
│  │ organization_id (FK) │    │ recipient_id            │
│  │ active        (DF=1) │    │ read           (DF=0)  │
│  └──────────────────────┘    │ created_at        (NN) │
│                              └─────────────────────────┘
│  ┌──────────────────────┐
│  │     audit_logs       │    ┌─────────────────────────┐
│  │──────────────────────│    │    private_messages      │
│  │ id              (PK) │    │─────────────────────────│
│  │ action          (NN) │    │ id                 (PK) │
│  │ actor_email          │    │ sender_id          (NN) │
│  │ details              │    │ recipient_id       (NN) │
│  │ ip_address           │    │ subject            (NN) │
│  │ created_at      (NN) │    │ content            (NN) │
│  └──────────────────────┘    │ read           (DF=0)  │
│                              │ created_at        (NN) │
│  ┌──────────────────────┐    └─────────────────────────┘
│  │      messages        │
│  │──────────────────────│
│  │ id              (PK) │
│  │ email           (NN) │
│  │ observation     (NN) │
│  │ created_at      (NN) │
│  └──────────────────────┘
└─────────────────────────────────────────────────────────────────┘
```

---

## Detail des tables

### applications

```sql
CREATE TABLE public.applications (
    id                      bigint NOT NULL DEFAULT nextval('public.applications_id_seq'),
    name                    character varying(255) NOT NULL,
    description             text,
    status                  character varying(50),
    hosting_environment     character varying(100),
    start_date              date,
    organization_id         bigint NOT NULL,
    criticality             character varying(20),
    code                    character varying(100),
    production_date         date,
    operating_system_id     bigint,
    logo_url                character varying(2048),
    dependencies_ids        text,
    technologies            text,
    dependencies            text
);
```

| Contrainte | Type | Details |
|------------|------|---------|
| `applications_pkey` | PRIMARY KEY | `id` |
| `applications_code_key` | UNIQUE | `code` |
| `applications_organization_id_fkey` | FOREIGN KEY | `organization_id` -> `organizations.id` |
| `applications_operating_system_id_fkey` | FOREIGN KEY | `operating_system_id` -> `operating_systems.id` |

| Index | Colonne(s) |
|-------|-----------|
| `idx_app_org_id` | `organization_id` |
| `idx_app_os_id` | `operating_system_id` |
| `idx_app_status` | `status` |
| `idx_app_org_status` | `organization_id, status` |

### users

```sql
CREATE TABLE public.users (
    id              bigint NOT NULL DEFAULT nextval('public.users_id_seq'),
    full_name       character varying(255) NOT NULL,
    email           character varying(254) NOT NULL,
    password        character varying(255) NOT NULL,
    role            character varying(50),
    organization_id bigint,
    role_id         bigint,
    active          boolean DEFAULT true NOT NULL,
    permission      character varying(255),
    keycloak_id     character varying(255)
);
```

| Contrainte | Type | Details |
|------------|------|---------|
| `users_pkey` | PRIMARY KEY | `id` |
| `users_email_key` | UNIQUE | `email` |
| `users_keycloak_id_key` | UNIQUE | `keycloak_id` |
| `users_organization_id_fkey` | FOREIGN KEY | `organization_id` -> `organizations.id` |

> **Note** : La colonne `role` est nullable (correction appliquee par `SchemaFixup` au demarrage).
> Le champ `password` contient un UUID aleatoire car l'authentification est geree par Keycloak.

### organizations

```sql
CREATE TABLE public.organizations (
    id          bigint NOT NULL DEFAULT nextval('public.organizations_id_seq'),
    description text,
    name        character varying(255) NOT NULL,
    active      boolean DEFAULT true NOT NULL
);
```

| Contrainte | Type | Details |
|------------|------|---------|
| `organizations_pkey` | PRIMARY KEY | `id` |

| Index | Colonne(s) |
|-------|-----------|
| `idx_org_active` | `active` |

### technologies

```sql
CREATE TABLE public.technologies (
    id   bigint NOT NULL DEFAULT nextval('public.technologies_id_seq'),
    name character varying(255) NOT NULL
);
```

| Contrainte | Type | Details |
|------------|------|---------|
| `technologies_pkey` | PRIMARY KEY | `id` |

| Index | Colonne(s) |
|-------|-----------|
| `idx_tech_name` | `name` |

### operating_systems

```sql
CREATE TABLE public.operating_systems (
    id   bigint NOT NULL DEFAULT nextval('public.systeme_exploitation_id_seq'),
    name character varying(255) NOT NULL,
    type character varying(100) NOT NULL
);
```

| Contrainte | Type | Details |
|------------|------|---------|
| `operating_systems_pkey` | PRIMARY KEY | `id` |

| Index | Colonne(s) |
|-------|-----------|
| `idx_os_name` | `name` |
| `idx_os_type` | `type` |

### dependencies

```sql
CREATE TABLE public.dependencies (
    id                      bigint NOT NULL DEFAULT nextval('public.dependencies_id_seq'),
    source_application_id   bigint NOT NULL,
    target_application_id   bigint NOT NULL,
    dependency_type_id      bigint,
    relationship_type       character varying(255),
    description             text,
    CONSTRAINT chk_no_self_dependency CHECK ((source_application_id <> target_application_id))
);
```

| Contrainte | Type | Details |
|------------|------|---------|
| `dependencies_pkey` | PRIMARY KEY | `id` |
| `dependencies_source_application_id_fkey` | FOREIGN KEY | `source_application_id` -> `applications.id` |
| `dependencies_target_application_id_fkey` | FOREIGN KEY | `target_application_id` -> `applications.id` |
| `dependencies_dependency_type_id_fkey` | FOREIGN KEY | `dependency_type_id` -> `dependency_types.id` |
| `chk_no_self_dependency` | CHECK | `source_application_id <> target_application_id` |
| `dependencies_source_target_unique` | UNIQUE | `(source_application_id, target_application_id)` |

| Index | Colonne(s) |
|-------|-----------|
| `idx_dep_source` | `source_application_id` |
| `idx_dep_target` | `target_application_id` |
| `idx_dep_type` | `dependency_type_id` |

### dependency_types

```sql
CREATE TABLE public.dependency_types (
    id   bigint NOT NULL DEFAULT nextval('public.type_dependance_id_seq'),
    type character varying(100) NOT NULL
);
```

| Contrainte | Type | Details |
|------------|------|---------|
| `dependency_types_pkey` | PRIMARY KEY | `id` |

| Index | Colonne(s) |
|-------|-----------|
| `idx_deptype_name` | `type` |

### application_technologies

```sql
CREATE TABLE public.application_technologies (
    application_id bigint NOT NULL,
    technology_id  bigint NOT NULL,
    version        character varying(100)
);
```

| Contrainte | Type | Details |
|------------|------|---------|
| `application_technologies_pkey` | PRIMARY KEY | `(application_id, technology_id)` |
| `application_technologies_application_id_fkey` | FOREIGN KEY | `application_id` -> `applications.id` |
| `application_technologies_technology_id_fkey` | FOREIGN KEY | `technology_id` -> `technologies.id` |

| Index | Colonne(s) |
|-------|-----------|
| `idx_apptech_app` | `application_id` |
| `idx_apptech_tech` | `technology_id` |

### audit_logs

```sql
CREATE TABLE public.audit_logs (
    id           bigint NOT NULL DEFAULT GENERATED BY DEFAULT AS IDENTITY,
    action       character varying(255) NOT NULL,
    actor_email  character varying(254),
    created_at   timestamp(6) without time zone NOT NULL,
    details      text,
    ip_address   character varying(45)
);
```

| Index | Colonne(s) |
|-------|-----------|
| `idx_audit_action` | `action` |
| `idx_audit_actor` | `actor_email` |
| `idx_audit_created` | `created_at` |

### messages

```sql
CREATE TABLE public.messages (
    id          bigint NOT NULL DEFAULT GENERATED BY DEFAULT AS IDENTITY,
    created_at  timestamp(6) without time zone NOT NULL,
    email       character varying(254) NOT NULL,
    observation text NOT NULL
);
```

### notifications

```sql
CREATE TABLE public.notifications (
    id              bigint NOT NULL DEFAULT GENERATED BY DEFAULT AS IDENTITY,
    created_at      timestamp(6) without time zone NOT NULL,
    message         text NOT NULL,
    organization_id bigint NOT NULL,
    read            boolean NOT NULL,
    sender_email    character varying(254),
    recipient_id    bigint
);
```

| Index | Colonne(s) |
|-------|-----------|
| `idx_notif_org` | `organization_id` |
| `idx_notif_org_read` | `organization_id, read` |

> **Note** : `organization_id` est un bigint brut (pas de FK JPA), tout comme `recipient_id`.

### private_messages

```sql
CREATE TABLE public.private_messages (
    id              bigint NOT NULL DEFAULT GENERATED BY DEFAULT AS IDENTITY,
    content         text NOT NULL,
    created_at      timestamp(6) without time zone NOT NULL,
    read            boolean NOT NULL,
    recipient_id    bigint NOT NULL,
    sender_id       bigint NOT NULL,
    subject         character varying(255) NOT NULL
);
```

| Index | Colonne(s) |
|-------|-----------|
| `idx_pm_recipient` | `recipient_id` |
| `idx_pm_sender` | `sender_id` |
| `idx_pm_recipient_read` | `recipient_id, read` |

---

## Index et contraintes

### Recapitulatif des index

| Table | Index | Colonne(s) | Type |
|-------|-------|-----------|------|
| `applications` | `idx_app_org_id` | `organization_id` | B-tree |
| `applications` | `idx_app_os_id` | `operating_system_id` | B-tree |
| `applications` | `idx_app_status` | `status` | B-tree |
| `applications` | `idx_app_org_status` | `organization_id, status` | B-tree composite |
| `organizations` | `idx_org_active` | `active` | B-tree |
| `technologies` | `idx_tech_name` | `name` | B-tree |
| `operating_systems` | `idx_os_name` | `name` | B-tree |
| `operating_systems` | `idx_os_type` | `type` | B-tree |
| `dependencies` | `idx_dep_source` | `source_application_id` | B-tree |
| `dependencies` | `idx_dep_target` | `target_application_id` | B-tree |
| `dependencies` | `idx_dep_type` | `dependency_type_id` | B-tree |
| `dependency_types` | `idx_deptype_name` | `type` | B-tree |
| `application_technologies` | `idx_apptech_app` | `application_id` | B-tree |
| `application_technologies` | `idx_apptech_tech` | `technology_id` | B-tree |
| `audit_logs` | `idx_audit_action` | `action` | B-tree |
| `audit_logs` | `idx_audit_actor` | `actor_email` | B-tree |
| `audit_logs` | `idx_audit_created` | `created_at` | B-tree |
| `notifications` | `idx_notif_org` | `organization_id` | B-tree |
| `notifications` | `idx_notif_org_read` | `organization_id, read` | B-tree composite |
| `private_messages` | `idx_pm_recipient` | `recipient_id` | B-tree |
| `private_messages` | `idx_pm_sender` | `sender_id` | B-tree |
| `private_messages` | `idx_pm_recipient_read` | `recipient_id, read` | B-tree composite |

### Sequences

| Sequence | Table associee |
|----------|----------------|
| `public.applications_id_seq` | `applications.id` |
| `public.users_id_seq` | `users.id` |
| `public.dependencies_id_seq` | `dependencies.id` |
| `public.systeme_exploitation_id_seq` | `operating_systems.id` |
| `public.technologies_id_seq` | `technologies.id` |
| `public.type_dependance_id_seq` | `dependency_types.id` |
| `public.organizations_id_seq` | `organizations.id` |
| `public.audit_logs_id_seq` | `audit_logs.id` |
| `public.messages_id_seq` | `messages.id` |
| `public.notifications_id_seq` | `notifications.id` |
| `public.private_messages_id_seq` | `private_messages.id` |

---

## Donnees de test (seed data)

Le `DataInitializer` du backend cree automatiquement les donnees suivantes au premier demarrage :

### Systemes d'exploitation (8)

| ID | Nom | Type |
|----|-----|------|
| 1 | Windows Server 2019 | Server |
| 2 | Windows Server 2022 | Server |
| 3 | Ubuntu 22.04 LTS | Linux |
| 4 | Ubuntu 24.04 LTS | Linux |
| 5 | Red Hat Enterprise Linux 8 | Linux |
| 6 | Red Hat Enterprise Linux 9 | Linux |
| 7 | Debian 12 | Linux |
| 8 | macOS Sonoma | Desktop |

### Technologies (12)

| ID | Nom |
|----|-----|
| 1 | Java |
| 2 | Spring Boot |
| 3 | Angular |
| 4 | React |
| 5 | Vue.js |
| 6 | PostgreSQL |
| 7 | MySQL |
| 8 | Docker |
| 9 | Kubernetes |
| 10 | Python |
| 11 | Node.js |
| 12 | .NET |

### Types de dependances (6)

| ID | Type |
|----|------|
| 1 | API REST |
| 2 | Base de donnees |
| 3 | Service LDAP |
| 4 | Message Queue |
| 5 | Authentification |
| 6 | Stockage Fichier |

### Organisation de test

| ID | Nom | Description |
|----|-----|-------------|
| 1 | Organisation de Test | Organisation pour les tests |

### Utilisateurs de test

| ID | Nom | Email | Role | Permission |
|----|-----|-------|------|------------|
| 1 | Admin Global | `globaladmin@test.com` | GLOBAL_ADMIN | FULL_ACCESS |
| 2 | Admin Org Test | `adminorg@test.com` | ORGANIZATION_ADMIN | VIEW_AND_EDIT |
| 3 | User Test | `user@test.com` | USER | VIEW_AND_EDIT |

### Applications de test (5)

| ID | Code | Nom | Statut | Criticite | Org |
|----|------|-----|--------|-----------|-----|
| 1 | 001 | SGRH-001 | ACTIVE | MEDIUM | 1 |
| 2 | 002 | PC-002 | ACTIVE | HIGH | 1 |
| 3 | 003 | GFC-003 | MAINTENANCE | LOW | 1 |
| 4 | 004 | SMI-004 | INACTIVE | CRITICAL | 1 |
| 5 | 000 | RAE-000 | ACTIVE | HIGH | 1 |

---

## Configuration Hibernate

### Configuration actuelle (`application-dev.properties`)

```properties
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true
spring.jpa.properties.hibernate.default_schema=public
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect
```

### Stratégie DDL

| Mode | Comportement |
|------|-------------|
| `validate` | Valide le schema existant (ne modifie rien) - **actif en prod** |
| `update` | Met a jour le schema automatiquement - **ancien mode** |
| `create` | Recree le schema a chaque demarrage (DANGER) |
| `create-drop` | Recree et supprime a l'arret (DANGER) |

> **Note** : Le `SchemaFixup` applique `ALTER TABLE public.users ALTER COLUMN role DROP NOT NULL`
> au demarrage pour rendre la colonne `role` nullable.

### Pool de connexions HikariCP

| Parametre | Valeur | Description |
|-----------|--------|-------------|
| `connection-timeout` | 5000 ms | Timeout de connexion |
| `maximum-pool-size` | 2 | Connexions max simultanees |
| `minimum-idle` | 0 | Connexions minimum en attente |
| `idle-timeout` | 60000 ms | Timeout d'inactivite |
| `max-lifetime` | 120000 ms | Duree de vie max |

> **Attention** : Le pool Supabase est limite a **15 slots** de connexions.
> Avec `maximum-pool-size=2`, il reste 13 slots pour d'autres services.

---

## Sauvegarde et restauration

### Fichier de backup

Le fichier `backup.sql` contient le dump complet de la base Supabase (~8600 lignes).

### Creer un nouveau backup

```bash
pg_dump "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres" \
  --schema=public \
  --no-owner \
  --no-privileges \
  --file=backup_$(date +%Y%m%d).sql
```

### Restaurer depuis un backup

```bash
psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres" \
  --file=backup.sql
```

### Backup avec donnees

```bash
pg_dump "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres" \
  --schema=public \
  --data-only \
  --file=backup_data_$(date +%Y%m%d).sql
```

### Backup schema seulement

```bash
pg_dump "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres" \
  --schema=public \
  --schema-only \
  --file=backup_schema_$(date +%Y%m%d).sql
```

### Export vers un fichier local

```bash
pg_dump -h aws-0-eu-west-1.pooler.supabase.com -p 5432 -U postgres.zurehijvoununirfrgut -d postgres \
  --schema=public > backup_local.sql
```

---

## Supervision et maintenance

### Verifier la connexion

```bash
psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres" \
  -c "SELECT version();"
```

### Lister les tables

```bash
psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres" \
  -c "\dt public.*"
```

### Compter les enregistrements

```sql
SELECT
  (SELECT count(*) FROM public.applications) AS applications,
  (SELECT count(*) FROM public.users) AS users,
  (SELECT count(*) FROM public.organizations) AS organizations,
  (SELECT count(*) FROM public.technologies) AS technologies,
  (SELECT count(*) FROM public.operating_systems) AS operating_systems,
  (SELECT count(*) FROM public.dependencies) AS dependencies,
  (SELECT count(*) FROM public.dependency_types) AS dependency_types,
  (SELECT count(*) FROM public.notifications) AS notifications,
  (SELECT count(*) FROM public.private_messages) AS private_messages,
  (SELECT count(*) FROM public.messages) AS messages,
  (SELECT count(*) FROM public.audit_logs) AS audit_logs;
```

### Verifier les connexions actives

```sql
SELECT count(*) AS active_connections
FROM pg_stat_activity
WHERE datname = 'postgres'
  AND state = 'active';
```

### Verifier l'espace utilise

```sql
SELECT
  pg_size_pretty(pg_database_size('postgres')) AS database_size;
```

### Verifier les index

```sql
SELECT
  schemaname,
  tablename,
  indexname,
  pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY pg_relation_size(indexrelid) DESC;
```

### Analyser les performances

```sql
-- Requetes les plus lentes
SELECT
  query,
  calls,
  mean_exec_time,
  total_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;
```

### Nettoyer les anciennes donnees

```sql
-- Supprimer les audit logs plus anciens que 90 jours
DELETE FROM public.audit_logs
WHERE created_at < NOW() - INTERVAL '90 days';

-- Supprimer les notifications lues plus anciennes que 30 jours
DELETE FROM public.notifications
WHERE read = true
  AND created_at < NOW() - INTERVAL '30 days';
```

---

## Guide de demarrage

### 1. Verifier la connexion

```bash
psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres" \
  -c "SELECT 1;"
```

### 2. Restaurer le backup (si necessaire)

```bash
psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres" \
  --file=backup.sql
```

### 3. Verifier le schema

```bash
psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres" \
  -c "\dt public.*"
```

### 4. Configurer le backend

Le backend est deja configure dans `application-dev.properties` :

```properties
spring.datasource.url=jdbc:postgresql://aws-0-eu-west-1.pooler.supabase.com:5432/postgres
spring.datasource.username=postgres.zurehijvoununirfrgut
spring.datasource.password=24068Supnum
spring.jpa.hibernate.ddl-auto=validate
```

### 5. Demarrer le backend

```bash
cd ../
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

Le `DataInitializer` creera automatiquement les donnees de test au premier demarrage.

---

## FAQ et troubleshooting

### Erreur "Connection refused"

```
Verifier que le host aws-0-eu-west-1.pooler.supabase.com est accessible
Verifier que le port 5432 (ou 6543) est ouvert
Verifier les regles de firewall
```

### Erreur "Authentication failed"

```
Verifier le username : postgres.zurehijvoununirfrgut
Verifier le password : 24068Supnum
Verifier que l'utilisateur existe dans Supabase
```

### Erreur "Too many connections"

```
Le pool Supabase a 15 slots max.
Reduire maximum-pool-size dans application-dev.properties
Ou terminer les connexions inutilisees :
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'postgres' AND state = 'idle';
```

### Erreur "Schema validation failed"

```
Le schema de la base ne correspond pas a celui attendu par Hibernate.
Options :
1. Corriger le schema manuellement
2. Passer ddl-auto a 'update' temporairement
3. Restaurer le backup.sql
```

### Erreur "Lock timeout"

```
Une transaction bloquee empeche les operations.
Verifier les transactions longues :
SELECT pid, state, query, age(clock_timestamp(), query_start) AS duration
FROM pg_stat_activity
WHERE datname = 'postgres' AND state != 'idle'
ORDER BY duration DESC;
```

### Backup trop volumineux

```
Le backup contient les schemas Supabase (auth, storage, etc.).
Pour un backup du schema public uniquement :
pg_dump ... --schema=public --file=backup_public_only.sql
```

### Performance lente

```
1. Verifier les index : SELECT * FROM pg_stat_user_indexes WHERE schemaname = 'public';
2. Analyser les tables : ANALYZE public.applications;
3. Verifier les requetes lentes avec pg_stat_statements
4. Optimiser le pool de connexions
```

### Connexion depuis un autre reseau

```
Le pooler Supabase est accessible depuis internet.
Verifier les settings de securite dans le dashboard Supabase
Verifier que SSL est active (recommande)
```

---

## Notes techniques

- Le dump `backup.sql` contient les schemas Supabase complets (auth, storage, realtime, etc.)
- Les schemas `auth`, `storage`, `realtime`, `graphql`, `vault`, `pgbouncer` sont geres par Supabase
- Seul le schema `public` est utilise par l'application RAE
- Les sequences pour `organizations`, `applications`, `dependencies`, `technologies`, `operating_systems`, `dependency_types` utilisent `nextval()`
- Les sequences pour `audit_logs`, `messages`, `notifications`, `private_messages` utilisent `GENERATED BY DEFAULT AS IDENTITY`
- La table `roles` existe dans le schema mais n'est pas utilisee par l'application (les roles sont stockes en texte dans `users.role`)
