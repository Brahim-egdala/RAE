# RAE - Backend API (Referentiel des Applications de l'Etat)

## Table des matieres

1. [Presentation du projet](#presentation-du-projet)
2. [Stack technique](#stack-technique)
3. [Pre-requis](#pre-requis)
4. [Demarrage rapide](#demarrage-rapide)
5. [Configuration](#configuration)
6. [Structure du projet](#structure-du-projet)
7. [Entites et modele de donnees](#entites-et-modele-de-donnees)
8. [API REST - Endpoints](#api-rest---endpoints)
9. [Authentification et securite](#authentification-et-securite)
10. [Roles et permissions](#roles-et-permissions)
11. [Fonctionnalites avancees](#fonctionnalites-avancees)
12. [Guide de demarrage pour les developpeurs](#guide-de-demarrage-pour-les-developpeurs)
13. [Collections Postman](#collections-postman)
14. [Deploiement](#deploiement)
15. [FAQ et troubleshooting](#faq-et-troubleshooting)

---

## Presentation du projet

RAE (Referentiel des Applications de l'Etat) est une plateforme gouvernementale de la
Republique Islamique de Mauritanie (`rae.gov.mr`). Ce backend API assure la gestion
centralisee de tous les services et applications de l'Etat.

Le systeme permet de :
- Cataloguer toutes les applications gouvernementales
- Gerer les organisations ministerielles
- Suivre les dependances entre applications
- Administrer les utilisateurs avec des roles distincts
- Notifier les changements en temps reel
- Envoyer des messages prives entre utilisateurs

---

## Stack technique

| Composant | Technologie | Version |
|-----------|-------------|---------|
| **Language** | Java | 17 |
| **Framework** | Spring Boot | 4.1.0 |
| **Build** | Maven | Wrapper inclus (`./mvnw`) |
| **Base de donnees** | PostgreSQL (Supabase) | PostgreSQL 17 |
| **ORM** | Hibernate / Spring Data JPA | - |
| **Authentification** | Keycloak (OAuth2 / JWT) | - |
| **Validation** | Jakarta Bean Validation | - |
| **Email** | Spring Boot Mail | - |
| **Reduction de code** | Lombok | - |
| **JSON** | Jackson | - |

### Dependances Maven principales

```
spring-boot-starter-web                 # API REST
spring-boot-starter-data-jpa            # ORM / JPA
spring-boot-starter-validation          # Validation des requetes
spring-boot-starter-mail                # Envoi d'emails
spring-boot-starter-oauth2-resource-server  # Auth JWT/Keycloak
spring-security-crypto                  # Hachage BCrypt
postgresql                              # Driver PostgreSQL
h2                                      # Base de test (fallback)
lombok                                  # Generation de code
jackson-databind                        # Serialisation JSON
```

---

## Pre-requis

- **Java 17** ou superieur
- **Maven** (ou utiliser `./mvnw` - le Maven Wrapper inclus)
- **PostgreSQL** - Base de donnees Supabase (ou locale)
- **Keycloak** - Serveur d'identite sur `http://localhost:8080`
- **Port 8600** disponible
- **Docker** (optionnel, pour le deploiement container)

---

## Demarrage rapide

### 1. Cloner et preparer

```bash
cd back/
```

### 2. Compiler le projet

```bash
./mvnw clean package -DskipTests
```

### 3. Lancer le serveur

```bash
# Avec le profile dev (recommande)
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# OU avec le JAR compile
java -jar target/demo-0.0.1-SNAPSHOT.jar --spring-profiles.active=dev
```

### 4. Verifier que le serveur demarre

Le serveur demarre sur le port **8600** :
```
http://localhost:8600
```

### 5. Connexion par defaut

| Role | Email | Mot de passe |
|------|-------|--------------|
| Admin Global | `globaladmin@test.com` | `123456` |
| Admin Organisation | `adminorg@test.com` | `Password123!` |
| Utilisateur | `user@test.com` | `Password123!` |

### Base de donnees (Supabase)

| Parametre | Valeur |
|-----------|--------|
| **Utilisateur** | `24038@supnum.mr` |
| **Mot de passe** | `24068Supnum` |
| **Entreprise** | `ministere de tes` |

---

## Configuration

### Fichier de configuration principal : `application-dev.properties`

```properties
# === BASE DE DONNEES ===
spring.datasource.url=jdbc:postgresql://aws-0-eu-west-1.pooler.supabase.com:5432/postgres
spring.datasource.username=postgres.zurehijvoununirfrgut
spring.datasource.password=24068Supnum
spring.jpa.properties.hibernate.default_schema=public
spring.jpa.hibernate.ddl-auto=validate
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true

# === SERVEUR ===
server.port=8600

# === KEYCLOAK / OAUTH2 ===
spring.security.oauth2.resourceserver.jwt.issuer-uri=http://localhost:8080/realms/rae

# === UPLOADS ===
app.upload.dir=./uploads
```

### Parametres HikariCP (pool de connexions)

| Parametre | Valeur | Description |
|-----------|--------|-------------|
| `connection-timeout` | 5000 ms | Timeout de connexion |
| `maximum-pool-size` | 2 | Taille max du pool |
| `minimum-idle` | 0 | Connexions minimum en attente |
| `idle-timeout` | 60000 ms | Timeout d'inactivite |
| `max-lifetime` | 120000 ms | Duree de vie max d'une connexion |

### Variables d'environnement

| Variable | Description | Defaut |
|----------|-------------|--------|
| `ADMIN_PASSWORD` | Mot de passe du compte admin par defaut | `Admin123!` |

### CORS - Origines autorisees

Le backend accepte les requetes depuis :
- `http://localhost:3000` (Frontend React dev)
- `http://localhost:5173` (Vite dev)
- `http://localhost:3003` (Autre frontend)

Methode : `GET, POST, PUT, DELETE, OPTIONS`
Credentiels : `true`

---

## Structure du projet

```
back/
├── pom.xml                                    # Configuration Maven
├── README.md                                  # Ce fichier
├── application-dev.properties                 # Configuration Spring Boot
├── connexion_database.txt                     # Infos de connexion DB
├── mauritanian-apis-names.json                # Reference des API + donnees de test
├── postman_collection.json                    # Collection Postman (complete)
├── postman_applications.json                  # Collection Postman (applications)
├── postman_full.json                          # Collection Postman (etendue)
├── diagramme.png                              # Diagramme d'architecture
├── database/
│   └── backup.sql                             # Backup complet de la base
├── src/main/
│   ├── resources/
│   │   └── application-dev.properties         # Configuration
│   └── java/com/project/demo/
│       ├── DemoApplication.java               # Point d'entree (@SpringBootApplication)
│       │
│       ├── auth/                              # Authentification
│       │   ├── AuthFilter.java                # Filtre JWT Keycloak
│       │   ├── AuthSession.java               # Helper de session (deprecated)
│       │   ├── UserContext.java                # Utilisateur courant (statique)
│       │   └── UnauthorizedException.java      # Exception custom
│       │
│       ├── config/                            # Configuration
│       │   ├── CorsConfig.java                # Configuration CORS
│       │   ├── SecurityConfig.java            # Filtre de securite Spring
│       │   ├── SecurityHeadersFilter.java     # Headers de securite HTTP
│       │   ├── WebConfig.java                 # Mapping ressources statiques (uploads)
│       │   ├── DataInitializer.java           # Donnees initiales au demarrage
│       │   ├── SchemaFixup.java               # Correction schema DB
│       │   └── KeycloakConfigRunner.java      # Configuration Keycloak au demarrage
│       │
│       ├── controllers/                       # 15 controleurs REST
│       │   ├── AuthController.java
│       │   ├── ApplicationController.java
│       │   ├── OrganizationController.java
│       │   ├── UserController.java
│       │   ├── TechnologyController.java
│       │   ├── OperatingSystemController.java
│       │   ├── DependencyController.java
│       │   ├── DependencyTypeController.java
│       │   ├── ApplicationTechnologyController.java
│       │   ├── DashboardController.java
│       │   ├── SearchController.java
│       │   ├── ContactController.java
│       │   ├── MessageController.java
│       │   ├── NotificationController.java
│       │   └── PrivateMessageController.java
│       │
│       ├── services/                          # 15 services metier
│       │   ├── AuthService.java
│       │   ├── ApplicationServices.java
│       │   ├── OrganizationService.java
│       │   ├── UserService.java
│       │   ├── TechnologyServices.java
│       │   ├── OperatingSystemServices.java
│       │   ├── DependencyService.java
│       │   ├── DependencyTypeService.java
│       │   ├── ApplicationTechnologyServices.java
│       │   ├── DashboardService.java
│       │   ├── SearchService.java
│       │   ├── ContactService.java
│       │   ├── NotificationService.java
│       │   ├── PrivateMessageService.java
│       │   ├── AuditService.java
│       │   ├── RateLimiterService.java
│       │   ├── FileStorageService.java
│       │   └── KeycloakAdminService.java
│       │
│       ├── data/
│       │   ├── entity/                        # 12 entites JPA
│       │   │   ├── Application.java
│       │   │   ├── User.java
│       │   │   ├── Organization.java
│       │   │   ├── Technology.java
│       │   │   ├── OperatingSystem.java
│       │   │   ├── Dependency.java
│       │   │   ├── DependencyType.java
│       │   │   ├── ApplicationTechnology.java
│       │   │   ├── ApplicationTechnologyId.java
│       │   │   ├── AuditLog.java
│       │   │   ├── Message.java
│       │   │   ├── Notification.java
│       │   │   └── PrivateMessage.java
│       │   └── repositories/                  # 12 interfaces Repository
│       │       ├── ApplicationRepo.java
│       │       ├── UserRepository.java
│       │       ├── OrganizationRepository.java
│       │       ├── TechnologyRepo.java
│       │       ├── OperatingSystemRepo.java
│       │       ├── DependencyRepository.java
│       │       ├── DependencyTypeRepository.java
│       │       ├── ApplicationTechnologyRepo.java
│       │       ├── AuditLogRepository.java
│       │       ├── MessageRepository.java
│       │       ├── NotificationRepository.java
│       │       └── PrivateMessageRepository.java
│       │
│       ├── dto/                               # 31 DTOs (records + classes)
│       │   ├── ApplicationDto.java
│       │   ├── ApplicationRequest.java
│       │   ├── ApplicationListResponse.java
│       │   ├── ApplicationSingleResponse.java
│       │   ├── ApplicationActionResponse.java
│       │   ├── OrganizationRequest.java
│       │   ├── OrganizationResponse.java
│       │   ├── OrganizationListResponse.java
│       │   ├── UserRequest.java
│       │   ├── UserResponse.java
│       │   ├── UsersListResponse.java
│       │   ├── DependencyRequest.java
│       │   ├── DependencyResponse.java
│       │   ├── DependencyTypeRequest.java
│       │   ├── DependencyTypeResponse.java
│       │   ├── DashboardStats.java
│       │   ├── SearchResultDto.java
│       │   ├── SearchResponse.java
│       │   ├── ContactRequest.java
│       │   ├── SimpleResponse.java
│       │   ├── PrivateMessageRequest.java
│       │   ├── PrivateMessageResponse.java
│       │   ├── PermissionRequest.java
│       │   ├── AdminChangePasswordRequest.java
│       │   ├── AdminResetExecuteRequest.java
│       │   ├── LoginRequest.java
│       │   ├── RegisterRequest.java
│       │   ├── AuthResponse.java
│       │   ├── AuthLoginResponse.java
│       │   └── ResetPasswordRequest.java
│       │
│       └── exception/                         # Exceptions et gestion d'erreurs
│           ├── EntityNotFoundException.java
│           ├── ResourceNotFoundException.java
│           ├── ResourceConflictException.java
│           ├── ResourceInUseException.java
│           ├── BusinessException.java
│           ├── UnauthorizedException.java
│           └── GlobalExceptionHandler.java
```

---

## Entites et modele de donnees

### Diagramme des relations

```
┌─────────────────┐       ┌──────────────────┐
│  Organization   │1────*│   Application    │
└─────────────────┘       └──────────────────┘
                                 │
         ┌───────────────────────┼───────────────────┐
         │                       │                   │
         │                       │                   │
    *┌─────────────────┐    ┌────────────┐    ┌────────────┐
     │App-Technology   │    │ Dependency │    │OperatingSys│
     │(composite PK)   │    │            │    │            │
     └─────────────────┘    └────────────┘    └────────────┘
              │                    │
              *                    *
     ┌─────────────────┐    ┌─────────────────┐
     │  Technology     │    │ DependencyType  │
     └─────────────────┘    └─────────────────┘

┌─────────────────┐
│     User        │
│ (org, role,     │
│  permission)    │
└─────────────────┘

Tables independantes :
┌──────────────┐  ┌──────────────────┐  ┌────────────────┐
│ AuditLog     │  │ Notification     │  │ PrivateMessage │
│ (journaux)   │  │ (notifications)  │  │ (messagerie)   │
└──────────────┘  └──────────────────┘  └────────────────┘
              ┌──────────────┐
              │   Message    │
              │ (formulaire  │
              │  contact)    │
              └──────────────┘
```

### Table des entites

| Entite | Table | Description |
|--------|-------|-------------|
| `Application` | `applications` | Applications gouvernementales |
| `User` | `users` | Utilisateurs du systeme |
| `Organization` | `organizations` | Ministeres / organisations |
| `Technology` | `technologies` | Technologies (Java, React, etc.) |
| `OperatingSystem` | `operating_systems` | Systemes d'exploitation |
| `Dependency` | `dependencies` | Dependances entre applications |
| `DependencyType` | `dependency_types` | Types de dependances |
| `ApplicationTechnology` | `application_technologies` | Association App-Technologie (PK compose) |
| `AuditLog` | `audit_logs` | Journaux d'audit |
| `Message` | `messages` | Messages du formulaire de contact |
| `Notification` | `notifications` | Notifications aux utilisateurs |
| `PrivateMessage` | `private_messages` | Messages prives |

### Detail des champs principaux

#### Application

| Champ | Type | Contrainte | Description |
|-------|------|------------|-------------|
| `id` | Long | PK, auto-increment | Identifiant |
| `name` | String(255) | NOT NULL | Nom de l'application |
| `description` | Text | nullable | Description |
| `status` | String(50) | NOT NULL | ACTIVE / INACTIVE / MAINTENANCE |
| `criticality` | String(20) | NOT NULL | CRITICAL / HIGH / MEDIUM / LOW |
| `code` | String(100) | UNIQUE, NOT NULL | Code a 3 chiffres (ex: 001) |
| `hostingEnvironment` | String(100) | nullable | Cloud / On-Premise / Hybrid |
| `startDate` | LocalDate | nullable | Date de debut |
| `productionDate` | LocalDate | nullable | Date de mise en production |
| `logoUrl` | String(2048) | nullable | URL du logo |
| `technologies` | Text | nullable | Technologies (texte) |
| `dependencies` | Text | nullable | Dependances (texte) |
| `organization_id` | Long | FK, NOT NULL | Organisation proprietaire |
| `operating_system_id` | Long | FK, nullable | Systeme d'exploitation |

#### User

| Champ | Type | Contrainte | Description |
|-------|------|------------|-------------|
| `id` | Long | PK | Identifiant |
| `fullName` | String(255) | NOT NULL | Nom complet |
| `email` | String(254) | UNIQUE, NOT NULL | Email |
| `password` | String(255) | nullable | UUID aleatoire (Keycloak gere l'auth) |
| `keycloakId` | String(255) | UNIQUE, nullable | ID Keycloak |
| `role` | String(50) | nullable | GLOBAL_ADMIN / ORGANIZATION_ADMIN / USER |
| `permission` | String(255) | nullable | VIEW_AND_EDIT / READ_ONLY |
| `organization_id` | Long | FK, nullable | Organisation |
| `active` | boolean | NOT NULL, default true | Compte actif |

#### Dependency

| Champ | Type | Contrainte | Description |
|-------|------|------------|-------------|
| `id` | Long | PK | Identifiant |
| `source_application_id` | Long | FK, NOT NULL | Application source |
| `target_application_id` | Long | FK, NOT NULL | Application cible |
| `dependency_type_id` | Long | FK, nullable | Type de dependance |
| `relationshipType` | String | nullable | Type de relation |
| `description` | Text | nullable | Description |

> **Contrainte** : `source_application_id <> target_application_id` (pas d'auto-dependance)
> **Unique** : `(source_application_id, target_application_id)`

---

## API REST - Endpoints

### Base URL : `http://localhost:8600`

### Authentification (`/api/auth`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/auth/me` | Authentifie | Profil utilisateur courant |
| GET | `/api/auth/user/{id}` | Authentifie | Utilisateur par ID |
| POST | `/api/auth/admin/change-password` | GLOBAL_ADMIN | Changer mot de passe admin |
| POST | `/api/auth/admin/reset-request` | GLOBAL_ADMIN | Demander token de reinitialisation |
| POST | `/api/auth/admin/reset-execute` | GLOBAL_ADMIN | Executer reinitialisation |

### Applications (`/api/applications`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/applications` | Authentifie | Liste paginee (scope par org) |
| GET | `/api/applications/all` | Authentifie | Toutes les applications (sans pagination) |
| GET | `/api/applications/{id}` | Authentifie | Application par ID |
| GET | `/api/applications/org/{orgId}` | Authentifie | Applications par organisation |
| GET | `/api/applications/search?q=&page=&size=&sort=` | Authentifie | Recherche par nom |
| POST | `/api/applications` | Pas READ_ONLY | Creer une application |
| PUT | `/api/applications/{id}` | Pas READ_ONLY | Modifier une application |
| DELETE | `/api/applications/{id}` | VIEW_AND_EDIT+ | Supprimer (nettoie les dependances) |
| POST | `/api/applications/{id}/logo` | Authentifie | Televerser un logo (multipart) |
| DELETE | `/api/applications/{id}/logo` | Authentifie | Supprimer le logo |

### Organisations (`/api/organizations`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/organizations` | Authentifie | Liste des organisations |
| GET | `/api/organizations/search?q=` | Authentifie | Recherche par nom |
| GET | `/api/organizations/{id}` | Public | Organisation par ID |
| POST | `/api/organizations` | GLOBAL_ADMIN | Creer |
| PUT | `/api/organizations/{id}` | GLOBAL_ADMIN | Modifier |
| PUT | `/api/organizations/{id}/activate` | GLOBAL_ADMIN | Activer |
| PUT | `/api/organizations/{id}/deactivate` | GLOBAL_ADMIN | Desactiver |
| DELETE | `/api/organizations/{id}` | GLOBAL_ADMIN | Supprimer (bloque si a des apps/users) |

### Utilisateurs (`/api/users`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/users` | Authentifie | Liste des utilisateurs |
| GET | `/api/users/search?q=` | Authentifie | Recherche par nom/email |
| GET | `/api/users/{id}` | Authentifie | Utilisateur par ID |
| POST | `/api/users` | GLOBAL_ADMIN ou ORG_ADMIN | Creer (sync Keycloak) |
| PUT | `/api/users/{id}` | GLOBAL_ADMIN ou ORG_ADMIN | Modifier |
| PUT | `/api/users/{id}/permission` | Authentifie | Modifier permission |
| PUT | `/api/users/{id}/activate` | Authentifie | Activer (sync Keycloak) |
| PUT | `/api/users/{id}/deactivate` | Authentifie | Desactiver (sync Keycloak) |
| DELETE | `/api/users/{id}` | Authentifie | Supprimer (delete Keycloak) |

### Technologies (`/api/technologies`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/technologies` | Authentifie | Liste |
| GET | `/api/technologies/{id}` | Authentifie | Par ID |
| POST | `/api/technologies` | GLOBAL_ADMIN | Creer |
| PUT | `/api/technologies/{id}` | GLOBAL_ADMIN | Modifier |
| DELETE | `/api/technologies/{id}` | GLOBAL_ADMIN | Supprimer |

### Systemes d'exploitation (`/api/operating-systems`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/operating-systems` | Authentifie | Liste |
| GET | `/api/operating-systems/{id}` | Authentifie | Par ID |
| POST | `/api/operating-systems` | GLOBAL_ADMIN | Creer |
| PUT | `/api/operating-systems/{id}` | GLOBAL_ADMIN | Modifier |
| DELETE | `/api/operating-systems/{id}` | GLOBAL_ADMIN | Supprimer |

### Dependances (`/api/dependencies`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/dependencies` | Authentifie | Liste paginee |
| GET | `/api/dependencies/{id}` | Authentifie | Par ID |
| GET | `/api/dependencies/by-source/{appId}` | Authentifie | Dependances sortantes |
| GET | `/api/dependencies/by-target/{appId}` | Authentifie | Dependances entrantes |
| POST | `/api/dependencies` | Authentifie | Creer |
| POST | `/api/dependencies/batch` | Authentifie | Creer en lot |
| PUT | `/api/dependencies/{id}` | Authentifie | Modifier |
| DELETE | `/api/dependencies/{id}` | Authentifie | Supprimer |
| DELETE | `/api/dependencies/by-source/{appId}` | Authentifie | Supprimer toutes les sortantes |

### Types de dependances (`/api/dependency-types`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/dependency-types` | Authentifie | Liste |
| GET | `/api/dependency-types/{id}` | Authentifie | Par ID |
| POST | `/api/dependency-types` | GLOBAL_ADMIN | Creer |
| PUT | `/api/dependency-types/{id}` | GLOBAL_ADMIN | Modifier |
| DELETE | `/api/dependency-types/{id}` | GLOBAL_ADMIN | Supprimer |

### Technologies d'application (`/api/application-technologies`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/application-technologies` | Authentifie | Liste |
| GET | `/api/application-technologies/{appTechId}` | Authentifie | Par ID compose |
| GET | `/api/application-technologies/application/{id}` | Authentifie | Tech d'une app |
| GET | `/api/application-technologies/technology/{id}` | Authentifie | Apps d'une tech |
| POST | `/api/application-technologies` | Authentifie | Creer |
| PUT | `/api/application-technologies/{appTechId}` | Authentifie | Modifier |
| DELETE | `/api/application-technologies/{appTechId}` | Authentifie | Supprimer |

### Tableau de bord et recherche

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/stats` | Authentifie | Statistiques du tableau de bord |
| GET | `/api/search?q=&orgId=&limit=` | Authentifie | Recherche globale |
| POST | `/api/contact` | Public | Envoyer un message de contact |
| GET | `/api/messages?page=&size=` | ADMIN | Lire les messages de contact |

### Notifications (`/api/notifications`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| GET | `/api/notifications?page=&size=` | Authentifie | Liste paginee |
| GET | `/api/notifications/unread-count` | Authentifie | Nombre non lues |
| PUT | `/api/notifications/{id}/read` | Authentifie | Marquer comme lu |

### Messages prives (`/api/private-messages`)

| Methode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| POST | `/api/private-messages` | Authentifie | Envoyer un message |
| GET | `/api/private-messages/inbox?page=&size=` | Authentifie | Boite de reception |
| GET | `/api/private-messages/sent?page=&size=` | Authentifie | Messages envoyes |
| GET | `/api/private-messages/unread-count` | Authentifie | Nombre non lus |
| PUT | `/api/private-messages/{id}/read` | Authentifie | Marquer comme lu |

---

## Authentification et securite

### Flux d'authentification

```
┌──────────┐    JWT Bearer     ┌──────────────┐    Appel API     ┌──────────────┐
│ Frontend │ ────────────────> │  AuthFilter  │ ───────────────> │  Controller  │
│ (React)  │                   │  (Keycloak)  │                  │  (Metier)    │
└──────────┘                   └──────────────┘                  └──────────────┘
                                    │
                                    │ Verifie le JWT via Keycloak JWK
                                    │ Extrait email + roles
                                    │ Cree l'utilisateur si inexistant (JIT)
                                    │ Bloque les comptes desactives
                                    │
                                    ▼
                              ┌──────────────┐
                              │  Spring      │
                              │  Security    │
                              │  Context     │
                              └──────────────┘
```

### Configuration Keycloak

| Parametre | Valeur |
|-----------|--------|
| URL (local) | `http://localhost:8080` |
| URL (Docker) | `http://keycloak:8080` |
| Realm | `rae` |
| Client ID (frontend) | `rae-frontend` |
| Client ID (admin) | `admin-cli` |
| Admin username | `admin` |
| Admin password | `admin` |
| Issuer URI (local) | `http://localhost:8080/realms/rae` |
| Issuer URI (Docker) | `http://localhost:8080/realms/rae` (JWT valider via issuer local) |
| JWK Set URI (Docker) | `http://keycloak:8080/realms/rae/protocol/openid-connect/certs` |

### Headers de securite (SecurityHeadersFilter)

Toutes les reponses incluent :
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: same-origin
X-XSS-Protection: 0
Cache-Control: no-store, max-age=0
```

### Limitation de debit (Rate Limiting)

- **5 tentatives max** par fenetre de 15 minutes
- Applies a : changement de mot de passe, demandes de reinitialisation
- Cle en memoire (ConcurrentHashMap) - reinitialise au redemarrage

---

## Roles et permissions

### Roles

| Role | Description |
|------|-------------|
| `GLOBAL_ADMIN` | Acces total a toutes les ressources et organisations |
| `ORGANIZATION_ADMIN` | Gere les utilisateurs et applications de sa propre organisation |
| `USER` | Consulte les donnees de son organisation |

### Permissions (niveau User)

| Permission | Description |
|------------|-------------|
| `VIEW_AND_EDIT` | Lecture et ecriture sur les applications de l'organisation |
| `READ_ONLY` | Lecture seule |
| `FULL_ACCESS` | Acces complet (assigne automatiquement aux GLOBAL_ADMIN JIT) |

### Matrice d'acces

| Action | GLOBAL_ADMIN | ORG_ADMIN | USER (VIEW_AND_EDIT) | USER (READ_ONLY) |
|--------|:------------:|:---------:|:--------------------:|:-----------------:|
| Voir toutes les apps | Oui | Non | Non | Non |
| Voir les apps de son org | Oui | Oui | Oui | Oui |
| Creer une app | Oui | Oui | Oui | Non |
| Modifier une app | Oui | Oui | Oui | Non |
| Supprimer une app | Oui | Oui | Oui | Non |
| Gerer les organisations | Oui | Non | Non | Non |
| Creer des utilisateurs | Oui | Oui (role USER) | Non | Non |
| Bloquer/Debloquer users | Oui | Oui (son org) | Non | Non |
| Voir le tableau de bord | Oui (global) | Oui (org) | Oui (org) | Oui (org) |

---

## Fonctionnalites avancees

### Gestion des logos

- Types acceptes : JPEG, PNG, GIF, SVG, WEBP
- Stockage sur le systeme de fichiers local
- Format : `{appId}_{UUID}.{extension}`
- URL : `/uploads/logos/{filename}`
- Les anciens logos sont supcedes automatiquement

### Notifications

- **Notifications d'organisation** : Envoyees a tous les membres de l'org
- **Notifications ciblees** : Envoyees a un utilisateur specifique
- **Notifications de contact** : Envoyees aux GLOBAL_ADMIN
- Les notifications sont creees automatiquement lors de la creation/modification d'applications

### Messages prives

- Systeme de messagerie inter-entre utilisateurs
- Boite de reception et messages envoyes
- Compteur de messages non lus
- Creation automatique d'une notification pour le destinataire

### Audit logging

- Enregistre : action, email de l'acteur, details, adresse IP
- Actions audites : changements de mot de passe admin, tentatives echouees

### Envoi d'emails

- Formulaire de contact -> envoi async a `admin@rae.gov.mr`
- Utilise `JavaMailSender` (Spring Mail)

### Initialisation des donnees au demarrage

Le `DataInitializer` cree automatiquement au premier demarrage :

- **1 Admin** : `globaladmin@test.com` / `123456`
- **8 Systemes d'exploitation** : Windows Server 2019/2022, Ubuntu 22.04/24.04, RHEL 8/9, Debian 12, macOS Sonoma
- **12 Technologies** : Java, Spring Boot, Angular, React, Vue.js, PostgreSQL, MySQL, Docker, Kubernetes, Python, Node.js, .NET
- **6 Types de dependances** : API REST, Base de donnees, Service LDAP, Message Queue, Authentification, Stockage Fichier
- **1 Organisation de test** : "Organisation de Test"
- **2 Utilisateurs de test** : adminorg@test.com et user@test.com
- **5 Applications de test** : SGRH-001, PC-002, GFC-003, SMI-004, RAE-000

---

## Guide de demarrage pour les developpeurs

### Etape 1 : Installer les prerequis

```bash
# Verifier Java
java -version  # Doit afficher Java 17+

# Verifier Maven (ou utiliser ./mvnw)
mvn -version
```

### Etape 2 : Demarrer Keycloak

Keycloak doit etre accessible sur `http://localhost:8080` :

```bash
# Avec Docker (recommande)
docker run -d --name keycloak -p 8080:8080 \
  -e KEYCLOAK_ADMIN=admin \
  -e KEYCLOAK_ADMIN_PASSWORD=admin \
  quay.io/keycloak/keycloak:latest start-dev

# Creer le realm 'rae' et les roles (ou utiliser keycloak-config.json)
```

### Etape 3 : Configurer la base de donnees

La base Supabase est deja configuree. Pour une base locale :

```properties
# Dans application-dev.properties, remplacer :
spring.datasource.url=jdbc:postgresql://localhost:5432/rae
spring.datasource.username=postgres
spring.datasource.password=votre_mot_de_passe
spring.jpa.hibernate.ddl-auto=update
```

### Etape 4 : Lancer le backend

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

### Etape 5 : Tester l'API

```bash
# Health check
curl http://localhost:8600/api/auth/me

# Obtenir un token Keycloak puis :
curl -H "Authorization: Bearer <token>" http://localhost:8600/api/applications
```

### Commandes utiles

```bash
# Compiler sans les tests
./mvnw clean package -DskipTests

# Compiler et tester
./mvnw clean package

# Lancer en mode dev
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Voir les logs
tail -f server.log
```

---

## Deploiement Docker

Le backend peut etre construit et lance via Docker. Utiliser le fichier `docker-compose.full.yml` a la racine du projet (inclus Keycloak + Backend + Frontend).

### Construire l'image Docker

```bash
docker build -t rae-backend ./back
```

### Lancer le backend seul avec Docker

```bash
docker run -d --name rae-backend -p 8600:8600 \
  -e SPRING_PROFILES_ACTIVE=dev \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://aws-0-eu-west-1.pooler.supabase.com:5432/postgres \
  -e SPRING_DATASOURCE_USERNAME=postgres.zurehijvoununirfrgut \
  -e SPRING_DATASOURCE_PASSWORD=24068Supnum \
  -e KEYCLOAK_ADMIN_URL=http://host.docker.internal:8080 \
  -v uploads-data:/app/uploads \
  rae-backend
```

### Lancer la stack complete (recommande)

```bash
# Depuis la racine du projet
docker compose -f docker-compose.full.yml up --build
```

> **Pas besoin de Docker Hub.** Tout est construit localement.

### Variables d'environnement Docker

| Variable | Valeur (Docker) | Valeur (local) |
|----------|----------------|----------------|
| `SPRING_PROFILES_ACTIVE` | `dev` | `dev` |
| `KEYCLOAK_ADMIN_URL` | `http://keycloak:8080` | `http://localhost:8080` |
| `APP_KEYCLOAK_JWK_URI` | `http://keycloak:8080/realms/rae/protocol/openid-connect/certs` | `http://localhost:8080/realms/rae/protocol/openid-connect/certs` |
| `APP_UPLOAD_DIR` | `./uploads` | `./uploads` |

---

## Collections Postman

Trois collections Postman sont fournies :

| Fichier | Description |
|---------|-------------|
| `postman_collection.json` | Collection complete (Demo API) |
| `postman_applications.json` | Focus sur les applications |
| `postman_full.json` | Collection etendue |

**Configuration** : Definir la variable `{{base_url}}` sur `http://localhost:8600`.

---

## Deploiement

### Variables d'environnement de production

```bash
export ADMIN_PASSWORD="mot_de_passe_fort"
export SPRING_PROFILES_ACTIVE=prod
```

### Build pour la production

```bash
./mvnw clean package -DskipTests
java -jar target/demo-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod
```

### Considerations

- Le pool de connexions Supabase est limite a 15 slots - surveiller l'utilisation
- Le rate limiting est en memoire (se reinitialise au redemarrage)
- Les fichiers de logs : `server.log`, `backend.log`

---

## FAQ et troubleshooting

### Le serveur ne demarre pas

**Cause probable** : Keycloak n'est pas accessible.

```
Verifier que Keycloak tourne sur http://localhost:8080
Verifier que le realm 'rae' existe
```

### Erreur 403 sur les API

```
- Verifier que le JWT est bien envoye dans le header Authorization
- Verifier que l'utilisateur n'est pas desactive
- Verifier que l'organisation de l'utilisateur est active
```

### Erreur de connexion a la base

```
- Verifier la configuration dans application-dev.properties
- Verifier que le pool de connexions n'est pas sature (max 2 connections)
- Verifier les droits d'acces a la base Supabase
```

### Logo ne s'affiche pas

```
- Verifier que le repertoire d'uploads est configure (app.upload.dir)
- Verifier les droits d'ecriture sur le repertoire
- Verifier le type MIME du fichier (JPEG, PNG, GIF, SVG, WEBP uniquement)
```

### Erreur "ACCOUNT_SUSPENDED"

```
L'utilisateur a ete desactive. Un administrateur doit le reactiver via :
PUT /api/users/{id}/activate
```

---

## Notes techniques

- Le champ `password` de l'entite `User` est stocke comme UUID aleatoire car l'authentification reelle est geree par Keycloak
- Les champs `technologies` et `dependencies` des applications existent en double : en tant que texte (legacy) et en tant que relations JPA
- Le `AuthSession` est deprecated - utiliser `UserContext.currentUser()` pour obtenir l'utilisateur courant
- Les DTOs sont des Java records (immutables)
- L'application utilise `@EnableAsync` pour l'envoi d'emails asynchrone
