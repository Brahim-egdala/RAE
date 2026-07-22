# RAE - Référentiel des Applications de l'État

> Plateforme de gestion et de suivi des applications informatiques de l'État mauritanien.

---

## Table des matières

1. [Architecture du projet](#1-architecture-du-projet)
2. [Prérequis](#2-prérequis)
3. [Démarrage rapide](#3-démarrage-rapide)
4. [Installation et configuration](#4-installation-et-configuration)
   - [4.1 Cloner le projet](#41-cloner-le-projet)
   - [4.2 Configuration de la base de données](#42-configuration-de-la-base-de-données)
   - [4.3 Configuration de Keycloak (SSO)](#43-configuration-de-keycloak-sso)
   - [4.4 Lancer le backend (Spring Boot)](#44-lancer-le-backend-spring-boot)
   - [4.5 Lancer le frontend (React)](#45-lancer-le-frontend-react)
5. [Démarrage avec Docker](#5-démarrage-avec-docker)
6. [Comptes de test](#6-comptes-de-test)
7. [Vérification du fonctionnement](#7-vérification-du-fonctionnement)
8. [Structure du projet](#8-structure-du-projet)
9. [Guides détaillés](#9-guides-détaillés)
10. [FAQ et dépannage](#10-faq-et-dépannage)

---

## 1. Architecture du projet

```
┌─────────────────────────────────────────────────────────┐
│                        NAVIGATEUR                        │
│                    http://localhost:3000                  │
└───────────────────────┬─────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────┐
│                   FRONTEND (React)                       │
│              Port : 3000 (dev) / 80 (nginx)              │
│              Vite + React 18 + Keycloak-js               │
└───────────────────────┬─────────────────────────────────┘
                        │  /api/*
                        │
┌───────────────────────▼─────────────────────────────────┐
│                  BACKEND (Spring Boot)                   │
│                      Port : 8600                         │
│              Java 17 + Spring Boot 4.1.0                 │
└───────┬───────────────────────────────┬─────────────────┘
        │                               │
┌───────▼───────────┐     ┌─────────────▼─────────────────┐
│   KEYCLOAK (SSO)  │     │   SUPABASE PostgreSQL         │
│     Port : 8080   │     │   aws-0-eu-west-1.pooler...   │
│   Realm : rae     │     │   Port : 5432                  │
└───────────────────┘     └───────────────────────────────┘
```

---

## 2. Prérequis

### Pour le développement local (sans Docker)

| Outil | Version requise | Vérification |
|-------|----------------|--------------|
| **Java** | 17+ | `java -version` |
| **Maven** | 3.9+ | `mvn -v` |
| **Node.js** | 20+ | `node -v` |
| **npm** | 10+ | `npm -v` |
| **Docker** | 20+ (optionnel) | `docker --version` |

### Pour le déploiement Docker

| Outil | Version requise | Vérification |
|-------|----------------|--------------|
| **Docker** | 20+ | `docker --version` |
| **Docker Compose** | v2+ | `docker compose version` |

---

## 3. Démarrage rapide

Pour les impatients qui veulent tout lancer en une commande :

```bash
# Cloner et lancer
git clone <url-du-depot> referentiel_des_applications_de_etat
cd referentiel_des_applications_de_etat

# Lancer avec Docker (Keycloak + Backend + Frontend)
docker compose -f docker-compose.full.yml up --build

# Accéder à l'application
# Frontend : http://localhost:3000
# Keycloak : http://localhost:8080 (admin/admin)
```

Si vous préférez une installation locale sans Docker, suivez les étapes détaillées ci-dessous.

---

## 4. Installation et configuration

### 4.1 Cloner le projet

```bash
git clone <url-du-depot> referentiel_des_applications_de_etat
cd referentiel_des_applications_de_etat
```

### 4.2 Configuration de la base de données

Le projet utilise une base de données **Supabase PostgreSQL** hébergée sur AWS.

| Paramètre | Valeur |
|-----------|--------|
| **Hôte** | `aws-0-eu-west-1.pooler.supabase.com` |
| **Port** | `5432` |
| **Base** | `postgres` |
| **Utilisateur** | `postgres.zurehijvoununirfrgut` |
| **Mot de passe** | `24068Supnum` |

> **Note :** La configuration est déjà définie dans `back/src/main/resources/application-dev.properties`. Aucune modification n'est nécessaire pour démarrer.

Pour vérifier la connexion :

```bash
# Test rapide avec psql
psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"
```

> **Important :** Le schéma de la base et les données de test sont déjà en place. Consultez `back/database/README.md` pour les détails complets sur les tables, relations et sauvegardes.

### 4.3 Configuration de Keycloak (SSO)

Keycloak est le serveur d'authentification SSO du projet. Il gère les rôles `GLOBAL_ADMIN`, `ORGANIZATION_ADMIN` et `USER`.

#### Option A : Keycloak via Docker (recommandé)

```bash
# Lancer uniquement Keycloak
docker compose up -d

# Ou avec le docker-compose existant
docker-compose up -d
```

Keycloak sera disponible sur `http://localhost:8080`.

**Créer le realm et le client :**

1. Ouvrir `http://localhost:8080/admin` et se connecter avec `admin` / `admin`
2. Cliquer sur **Create Realm** → nom : `rae`
3. Dans le realm `rae`, aller dans **Clients** → **Create client**
   - Client ID : `rae-frontend`
   - Client type : `OpenID Connect`
   - Valid redirect URIs : `http://localhost:3000/*`
4. Sauvegarder

**Créer les rôles :**

Dans **Realm Settings** → **Roles** → **Create role** :

| Rôle | Description |
|------|-------------|
| `GLOBAL_ADMIN` | Administrateur global |
| `ORGANIZATION_ADMIN` | Administrateur d'organisation |
| `USER` | Utilisateur standard |

**Créer les comptes de test :**

Dans **Users** → **Add user** :

| Nom d'utilisateur | Mot de passe | Rôle |
|-------------------|-------------|------|
| `globaladmin@test.com` | `123456` | `GLOBAL_ADMIN` |
| `adminorg@test.com` | `Password123!` | `ORGANIZATION_ADMIN` |
| `user@test.com` | `Password123!` | `USER` |

> Pour chaque utilisateur, créer les identifiants dans l'onglet **Credentials** et attribuer le rôle dans l'onglet **Role Mappings**.

#### Option B : Keycloak local (sans Docker)

Installer Keycloak 26.x, puis suivre la même procédure de configuration du realm `rae` et du client `rae-frontend`.

### 4.4 Lancer le backend (Spring Boot)

```bash
# Depuis la racine du projet
cd back

# Installer les dépendances et lancer
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

Le backend démarre sur `http://localhost:8600`.

**Vérification :**

```bash
# Health check
curl http://localhost:8600/api/applications

# Devrait retourner une réponse JSON (vide ou avec des données)
```

### 4.5 Lancer le frontend (React)

```bash
# Depuis la racine du projet
cd front/react

# Installer les dépendances
npm install

# Lancer en mode développement
npm run dev
```

Le frontend démarre sur `http://localhost:3000`.

**Vérification :** Ouvrir `http://localhost:3000/react/` dans le navigateur. La page de connexion Keycloak doit s'afficher.

---

## 5. Démarrage avec Docker

### Stack complète (recommandé)

```bash
# Depuis la racine du projet
docker compose -f docker-compose.full.yml up --build
```

Ce fichier orchestre les 3 services :

| Service | Image | Port | Description |
|---------|-------|------|-------------|
| `keycloak` | `quay.io/keycloak/keycloak:26.1.0` | `8080` | SSO / Authentification |
| `backend` | `rae-backend` (construit localement) | `8600` | API Spring Boot |
| `frontend` | `rae-frontend` (construit localement) | `3000` | Application React |

### Commandes utiles

```bash
# Voir les logs en temps réel
docker compose -f docker-compose.full.yml logs -f

# Voir les logs d'un service spécifique
docker compose -f docker-compose.full.yml logs -f backend
docker compose -f docker-compose.full.yml logs -f keycloak

# Arrêter tout
docker compose -f docker-compose.full.yml down

# Reconstruire et relancer
docker compose -f docker-compose.full.yml up --build --force-recreate
```

### Ordre de démarrage

Le `docker-compose.full.yml` gère automatiquement l'ordre via `depends_on` :

```
Keycloak (healthy) → Backend → Frontend
```

Le backend attend que Keycloak soit opérationnel avant de démarrer.

---

## 6. Comptes de test

| Utilisateur | Mot de passe | Rôle | Accès |
|-------------|-------------|------|-------|
| `globaladmin@test.com` | `123456` | `GLOBAL_ADMIN` | Accès complet |
| `adminorg@test.com` | `Password123!` | `ORGANIZATION_ADMIN` | Gestion de son organisation |
| `user@test.com` | `Password123!` | `USER` | Consultation uniquement |

---

## 7. Vérification du fonctionnement

### Checklist complète

| # | Étape | URL | Résultat attendu |
|---|-------|-----|-------------------|
| 1 | Keycloak démarré | `http://localhost:8080/admin` | Page de connexion Keycloak |
| 2 | Backend démarré | `http://localhost:8600/api/applications` | Réponse JSON |
| 3 | Frontend démarré | `http://localhost:3000/react/` | Page de login RAE |
| 4 | Authentification | Se connecter avec `globaladmin@test.com` | Redirection vers le Dashboard |
| 5 | Navigation | Naviguer dans les menus | Pages qui se chargent sans erreur |

### Tests par ligne de commande

```bash
# 1. Keycloak
curl -s http://localhost:8080/realms/rae/.well-known/openid-configuration | head -5

# 2. Backend
curl -s http://localhost:8600/api/applications | head -5

# 3. Frontend
curl -s http://localhost:3000/react/ | head -5
```

---

## 8. Structure du projet

```
referentiel_des_applications_de_etat/
├── back/                          # Backend Spring Boot
│   ├── src/                       # Code source Java
│   │   └── main/
│   │       ├── java/              # Classes Java
│   │       └── resources/         # Configuration (application.properties)
│   ├── database/                  # Scripts et sauvegardes DB
│   │   ├── backup.sql             # Dump complet de la base
│   │   └── README.md             # Guide base de données
│   ├── Dockerfile                 # Image Docker backend
│   ├── .dockerignore              # Fichiers exclus du build Docker
│   ├── pom.xml                    # Dépendances Maven
│   └── README.md                  # Guide backend complet
│
├── front/                         # Frontend React
│   └── react/                     # Application React (Vite)
│       ├── src/
│       │   ├── components/        # Composants réutilisables
│       │   ├── pages/             # Pages (7 routes)
│       │   ├── utils/             # Auth, API, helpers
│       │   └── App.jsx            # Routeur principal
│       ├── Dockerfile             # Image Docker frontend
│       ├── .dockerignore          # Fichiers exclus du build Docker
│       ├── nginx.conf             # Configuration nginx (proxy + SPA)
│       ├── vite.config.js         # Configuration Vite
│       └── package.json           # Dépendances npm
│   └── README.md                  # Guide frontend complet
│
├── docker-compose.full.yml        # Orchestration complète (3 services)
├── docker-compose.yml             # Keycloak seul (legacy)
├── keycloak-config.json           # Configuration Keycloak de référence
├── diagramme.png                  # Diagramme d'architecture
├── prd.md                         # Cahier des charges
└── README.md                      # Ce fichier
```

---

## 9. Guides détaillés

Chaque composant du projet dispose de sa propre documentation complète :

| Document | Contenu |
|----------|---------|
| [`back/README.md`](back/README.md) | Stack technique, API endpoints, authentification JWT, structure du code, variables d'environnement, déploiement |
| [`front/README.md`](front/README.md) | Composants React, pages, routing, design system, consommation de l'API, build et déploiement |
| [`back/database/README.md`](back/database/README.md) | Connexion Supabase, schéma de la base (12 tables), relations, index, données de test, backup/restore |

---

## 10. FAQ et dépannage

### Le backend ne démarre pas

```
Erreur : Connection refused (port 8600)
```

**Solutions :**
- Vérifier que le port 8600 n'est pas utilisé : `lsof -i :8600`
- Vérifier la connexion à la base de données Supabase
- Consulter les logs : `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`

### Le frontend ne se connecte pas au backend

```
Erreur : Proxy error / Failed to fetch
```

**Solutions :**
- Vérifier que le backend tourne sur le port 8600
- Vérifier la configuration proxy dans `vite.config.js`
- En Docker, le frontend pointe vers `http://backend:8600` (réseau Docker)

### Keycloak retourne une erreur "Invalid redirect URI"

**Solution :** Vérifier que l'URI de redirection est bien configurée dans Keycloak :
- Client `rae-frontend` → **Valid redirect URIs** → `http://localhost:3000/*`

### Erreur "JWT issuer cannot be located"

**Solution :**
- En local : Keycloak doit tourner sur `http://localhost:8080/realms/rae`
- En Docker : le backend utilise `http://keycloak:8080/realms/rae` (nom du service Docker)

### La base de données est inaccessible

**Solutions :**
- Tester la connexion : `psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"`
- Vérifier que `SPRING_JPA_HIBERNATE_DDL_AUTO` est sur `validate` (pas `create`)

### Résumé des ports

| Port | Service | URL |
|------|---------|-----|
| `3000` | Frontend (dev) | `http://localhost:3000/react/` |
| `5173` | Vite (dev alternatif) | `http://localhost:5173/react/` |
| `8080` | Keycloak | `http://localhost:8080/admin` |
| `8600` | Backend API | `http://localhost:8600/api/` |
| `5432` | PostgreSQL (Supabase) | `aws-0-eu-west-1.pooler.supabase.com` |

---

*Projet RAE - Référentiel des Applications de l'État mauritanien*
