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

### Avec Docker (recommandé)

> **Besoin de Docker Hub ?** Non. Tout est construit localement avec `docker compose`.
> Il vous suffit d'avoir **Docker** et **Docker Compose** installes sur votre PC.

```bash
# Cloner le projet
git clone <url-du-depot> referentiel_des_applications_de_etat
cd referentiel_des_applications_de_etat

# Lancer tout (Keycloak + Backend + Frontend) en une seule commande
docker compose -f docker-compose.full.yml up --build

# Arreter tout
docker compose -f docker-compose.full.yml down
```

> **Premiere fois ?** Le build Docker prend 2-3 minutes. Les images sont construites
> localement (pas besoin de Docker Hub).

**Acces apres demarrage :**

| Service | URL | Description |
|---------|-----|-------------|
| Frontend | `http://localhost:3000/react/` | Application RAE |
| Keycloak | `http://localhost:8080/admin` | Console admin Keycloak (admin/admin) |
| Backend API | `http://localhost:8600/api/` | API REST |

Si vous preferez une installation locale sans Docker, suivez les etapes detaillees ci-dessous.

---

## 4. Installation et configuration

### 4.1 Cloner le projet

```bash
git clone <url-du-depot> referentiel_des_applications_de_etat
cd referentiel_des_applications_de_etat
```

### 4.2 Configuration de la base de donnees

Le projet utilise une base de donnees **Supabase PostgreSQL** hebergee sur AWS.

| Parametre | Valeur |
|-----------|--------|
| **Hote** | `aws-0-eu-west-1.pooler.supabase.com` |
| **Port** | `5432` |
| **Base** | `postgres` |
| **Utilisateur** | `postgres.zurehijvoununirfrgut` |
| **Mot de passe** | `24068Supnum` |
| **Utilisateur (login)** | `24038@supnum.mr` |
| **Entreprise** | `ministere de tes` |

> **Note :** La configuration est deja definie dans `back/src/main/resources/application-dev.properties`. Aucune modification n'est necessaire pour demarrer.

Pour vérifier la connexion :

```bash
# Test rapide avec psql
psql "postgresql://postgres.zurehijvoununirfrgut:24068Supnum@aws-0-eu-west-1.pooler.supabase.com:5432/postgres"
```

> **Important :** Le schéma de la base et les données de test sont déjà en place. Consultez `back/database/README.md` pour les détails complets sur les tables, relations et sauvegardes.

### 4.3 Configuration de Keycloak (SSO)

Keycloak est le serveur d'authentification SSO du projet. Il gere les roles `GLOBAL_ADMIN`, `ORGANIZATION_ADMIN` et `USER`.

#### Lancer Keycloak

```bash
docker run -d \
  --name rae-keycloak \
  -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  -e KC_HOSTNAME=localhost \
  quay.io/keycloak/keycloak:26.1.0 start-dev
```

Attendre ~30 secondes, puis verifier : `curl -s http://localhost:8080/realms/master`

#### Creer le realm, client, roles et utilisateurs

**Option A : Via l'interface web**

1. Ouvrir `http://localhost:8080/admin` -> login `admin` / `admin`
2. **Realm** : Create Realm -> nom : `rae`
3. **Client** : Clients -> Create client avec ces parametres :

| Champ | Valeur |
|-------|--------|
| Client ID | `rae-frontend` |
| Client type | `OpenID Connect` |
| Client authentication | `Off` (public) |
| Standard flow | `On` |
| Direct access grants | `On` |
| Root URL | `http://localhost:3000` |
| Home URL | `http://localhost:3000/react/` |
| Valid redirect URIs | `http://localhost:3000/react/login` |
| Valid post logout redirect URIs | `http://localhost:3000/react/login` |
| Web origins | `http://localhost:3000` |

> **Note :** Si la console Keycloak rejette les redirect URIs avec un wildcart `*`, utilisez l'URL exacte `http://localhost:3000/react/login`.

4. **Roles** : Realm Settings -> Roles -> Create role :
   - `GLOBAL_ADMIN`
   - `ORGANIZATION_ADMIN`
   - `USER`

5. **Utilisateurs** : Users -> Add user pour chaque compte, puis onglet **Credentials** et **Role Mappings**

| Utilisateur | Mot de passe | Role |
|-------------|-------------|------|
| `globaladmin@test.com` | `123456` | `GLOBAL_ADMIN` |
| `adminorg@test.com` | `Password123!` | `ORGANIZATION_ADMIN` |
| `user@test.com` | `Password123!` | `USER` |

**Option B : Via l'API (evite le bug UI)**

```bash
# Creer realm + client + roles + utilisateurs en une commande
TOKEN=$(curl -s -X POST http://localhost:8080/realms/master/protocol/openid-connect/token \
  -d 'client_id=admin-cli&username=admin&password=admin&grant_type=password' | jq -r '.access_token')

curl -s -X POST http://localhost:8080/admin/realms \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"realm":"rae","enabled":true,"displayName":"RAE"}'

curl -s -X POST http://localhost:8080/admin/realms/rae/clients \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"clientId":"rae-frontend","enabled":true,"protocol":"openid-connect","publicClient":true,"directAccessGrantsEnabled":true,"standardFlowEnabled":true,"rootUrl":"http://localhost:3000","baseUrl":"http://localhost:3000/react/","redirectUris":["http://localhost:3000/react/login","http://localhost:3000/*"],"webOrigins":["http://localhost:3000"]}'

for ROLE in GLOBAL_ADMIN ORGANIZATION_ADMIN USER; do
  curl -s -X POST http://localhost:8080/admin/realms/rae/roles \
    -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
    -d "{\"name\":\"$ROLE\"}"
done

# Utilisateurs (voir keycloak-config.json pour les mots de passe)
```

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

### Prerequis Docker

| Outil | Version requise | Verification |
|-------|----------------|--------------|
| **Docker** | 20+ | `docker --version` |
| **Docker Compose** | v2+ | `docker compose version` |

> **Pas besoin de Docker Hub.** Les images sont construites localement avec `docker compose build`.
> Aucun compte Docker Hub n'est necessaire.

### Stack complete (recommande)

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
# Voir les logs en temps reel
docker compose -f docker-compose.full.yml logs -f

# Voir les logs d'un service specifique
docker compose -f docker-compose.full.yml logs -f backend
docker compose -f docker-compose.full.yml logs -f keycloak

# Arreter tout
docker compose -f docker-compose.full.yml down

# Arreter et supprimer les volumes (reinitialise les uploads)
docker compose -f docker-compose.full.yml down -v

# Reconstruire et relancer
docker compose -f docker-compose.full.yml up --build --force-recreate
```

### Ordre de demarrage

Le `docker-compose.full.yml` gere automatiquement l'ordre via `depends_on` :

```
Keycloak (healthy) -> Backend -> Frontend
```

Le backend attend que Keycloak soit operationnel avant de demarrer.

---

## 6. Comptes de test

### Utilisateurs Keycloak (application web)

| Utilisateur | Mot de passe | Role | Acces |
|-------------|-------------|------|-------|
| `globaladmin@test.com` | `123456` | `GLOBAL_ADMIN` | Acces complet |
| `adminorg@test.com` | `Password123!` | `ORGANIZATION_ADMIN` | Gestion de son organisation |
| `user@test.com` | `Password123!` | `USER` | Consultation uniquement |

### Base de donnees (Supabase)

| Parametre | Valeur |
|-----------|--------|
| **Utilisateur** | `24038@supnum.mr` |
| **Mot de passe** | `24068Supnum` |
| **Entreprise** | `ministere de tes` |
| **Host** | `aws-0-eu-west-1.pooler.supabase.com:5432` |

### Keycloak Admin

| Parametre | Valeur |
|-----------|--------|
| **Admin** | `admin` |
| **Mot de passe** | `admin` |
| **URL** | `http://localhost:8080/admin` |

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
Erreur : Could not resolve placeholder 'app.upload.dir'
```

**Solution :** Ajouter dans `back/src/main/resources/application-dev.properties` :
```properties
app.upload.dir=./uploads
```

### Le frontend ne se connecte pas au backend

```
Erreur : Proxy error / Failed to fetch
```

**Solutions :**
- Vérifier que le backend tourne sur le port 8600
- Vérifier la configuration proxy dans `vite.config.js`
- En Docker, le frontend pointe vers `http://backend:8600` (réseau Docker)

### Keycloak retourne une erreur "Invalid redirect URI" ou "invalid_input"

**Causes possibles :**
- Les wildcards `*` sont rejetés par Keycloak 26.1+
- Caractères invisibles dans l'URI copiée-collée

**Solution :** Utiliser l'URL exacte au lieu du wildcart :
- Valid redirect URIs : `http://localhost:3000/react/login`
- Valid post logout redirect URIs : `http://localhost:3000/react/login`
- Web origins : `http://localhost:3000`

Ou utiliser l'API REST pour créer le client (voir section 4.3).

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
