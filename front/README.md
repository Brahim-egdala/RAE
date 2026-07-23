# RAE - Frontend (Referentiel des Applications de l'Etat)

## Table des matieres

1. [Presentation](#presentation)
2. [Stack technique](#stack-technique)
3. [Pre-requis](#pre-requis)
4. [Demarrage rapide](#demarrage-rapide)
5. [Structure du projet](#structure-du-projet)
6. [Architecture de l'application](#architecture-de-lapplication)
7. [Pages et fonctionnalites](#pages-et-fonctionnalites)
8. [Systeme d'authentification](#systeme-dauthentification)
9. [Roles et gestion des accès](#roles-et-gestion-des-acces)
10. [Design system et styles](#design-system-et-styles)
11. [API Backend consommees](#api-backend-consommees)
12. [Guide de developpement](#guide-de-developpement)
13. [Deploiement](#deploiement)
14. [FAQ et troubleshooting](#faq-et-troubleshooting)

---

## Presentation

Le frontend RAE est l'interface web de la plateforme de gestion du patrimoine applicatif
gouvernemental de la Republique Islamique de Mauritanie. Il permet aux administrateurs et
utilisateurs de gerer les applications, organisations, dependances et utilisateurs de maniere
intuitive.

**L'application comprend deux generations de frontend :**

1. **Frontend React** (`react/`) - Application SPA moderne (actif, en developpement)
2. **Frontend HTML legacy** (fichiers `.html` a la racine) - Ancienne version (obsolète)

> **Important** : Le frontend React est la version active. Les fichiers HTML a la racine
> sont les anciennes pages et ne sont plus maintenues.

---

## Stack technique

| Composant | Technologie | Version |
|-----------|-------------|---------|
| **Framework** | React | 18.3.1 |
| **Routing** | React Router DOM | 6.27.0 |
| **Bundler** | Vite | 6.3.5 |
| **Auth** | Keycloak JS | 26.1.0 |
| **Export PDF** | html2pdf.js | 0.14.0 |
| **Polices** | Google Fonts (Inter) | - |
| **CSS** | CSS custom (pas de framework) | - |

### Dependances

```json
{
  "dependencies": {
    "html2pdf.js": "^0.14.0",      // Export PDF des rapports
    "keycloak-js": "^26.1.0",      // Client Keycloak pour SSO
    "react": "^18.3.1",            // Framework UI
    "react-dom": "^18.3.1",        // Rendu DOM React
    "react-router-dom": "^6.27.0"  // Routing cote client
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.4",  // Plugin React pour Vite
    "vite": "^6.3.5"                   // Bundler/dev server
  }
}
```

---

## Pre-requis

- **Node.js** 18+ (recommande : 20+)
- **npm** (incluse avec Node.js)
- **Backend RAE** tourne sur `http://localhost:8600`
- **Keycloak** tourne sur `http://localhost:8080`

---

## Demarrage rapide

### 1. Installer les dependances

```bash
cd front/react/
npm install
```

### 2. Lancer le serveur de developpement

```bash
npm run dev
```

Le frontend demarre sur **http://localhost:3000**.

### 3. Acceder a l'application

Ouvrir `http://localhost:3000` dans un navigateur.

### 4. Se connecter

Utiliser les comptes de test :

| Role | Email | Mot de passe |
|------|-------|--------------|
| Admin Global | `globaladmin@test.com` | `123456` |
| Admin Organisation | `adminorg@test.com` | `Password123!` |
| Utilisateur | `user@test.com` | `Password123!` |

---

## Structure du projet

```
front/
├── .gitignore
├── index.html                          # Page d'entree HTML legacy (obsolète)
├── apps.html                           # Liste des apps (legacy)
├── app_detail.html                     # Detail d'app (legacy)
├── dashboard.html                      # Dashboard (legacy)
├── contact.html                        # Contact (legacy)
├── users.html                          # Utilisateurs (legacy)
├── gerer_organisations.html            # Gestion orgs (legacy)
├── gerer_utilisateurs.html             # Gestion users (legacy)
├── information_about.html              # A propos (legacy)
├── modifier_passwrd.html               # Modif mot de passe (legacy)
├── bundle.js                           # JS bundle legacy
├── bundle.css                          # CSS bundle legacy
├── RAE.png                             # Logo RAE
├── An-ETAT.jpg                         # Logo AN-ETAT
├── RIM.svg                             # Logo RIM
├── slogan_rim.svg                      # Slogan RIM
├── back.png                            # Image de fond
├── LouguiyaFR Bold.ttf                 # Police mauritanienne
│
└── react/                              # *** FRONTEND REACT ACTIF ***
    ├── package.json                    # Config npm
    ├── package-lock.json               # Lock file
    ├── vite.config.js                  # Config Vite
    ├── index.html                      # Point d'entree HTML
    ├── dist/                           # Build de production
    ├── public/                         # Fichiers statiques
    ├── node_modules/                   # Dependances
    │
    └── src/
        ├── main.jsx                    # Point d'entree React
        ├── App.jsx                     # Routeur principal
        │
        ├── pages/                      # 7 pages
        │   ├── LoginPage.jsx           # Connexion SSO
        │   ├── DashboardPage.jsx       # Tableau de bord principal
        │   ├── GererUtilisateursPage.jsx   # Gestion des utilisateurs
        │   ├── GererOrganisationsPage.jsx  # Gestion des organisations
        │   ├── ContactPage.jsx         # Formulaire de contact
        │   ├── InformationAboutPage.jsx    # Page d'information
        │   └── ModifierPasswordPage.jsx    # Redirection Keycloak
        │
        ├── components/                 # 3 composants
        │   ├── ProfileModal.jsx        # Modal de profil utilisateur
        │   ├── PublicNavbar.jsx        # Barre de navigation publique
        │   └── PublicFooter.jsx        # Pied de page publique
        │
        ├── utils/                      # 3 utilitaires
        │   ├── api.js                  # Client API (apiFetch, transformations)
        │   ├── auth.js                 # Auth Keycloak (init, login, logout)
        │   └── assets.js               # URLs des assets statiques
        │
        └── styles/
            └── rae.css                 # Design system RAE (1600+ lignes)
```

---

## Architecture de l'application

### Flux d'application

```
┌─────────────────────────────────────────────────────────────┐
│                     Navigateur Web                          │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                    React App                          │   │
│  │                                                      │   │
│  │  ┌─────────┐    ┌──────────────┐    ┌──────────┐   │   │
│  │  │ Routeur │───>│    Pages     │───>│  Utils   │   │   │
│  │  │ (Router)│    │ (7 pages)    │    │ (api.js) │   │   │
│  │  └─────────┘    └──────────────┘    └────┬─────┘   │   │
│  │                                          │         │   │
│  │  ┌──────────────┐              ┌─────────▼──────┐  │   │
│  │  │  Components  │              │  auth.js       │  │   │
│  │  │ (3 compos.)  │              │  (Keycloak JS) │  │   │
│  │  └──────────────┘              └────────┬───────┘  │   │
│  └─────────────────────────────────────────┼──────────┘   │
│                                            │              │
└────────────────────────────────────────────┼──────────────┘
                                             │
                          ┌───────────────────┼───────────────────┐
                          │                   │                   │
                          ▼                   ▼                   ▼
                    ┌──────────┐       ┌──────────┐       ┌──────────┐
                    │ Backend  │       │ Keycloak │       │ Database │
                    │ :8600    │       │ :8080    │       │ Supabase │
                    └──────────┘       └──────────┘       └──────────┘
```

### Configuration Vite (`vite.config.js`)

```javascript
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/react/dist/' : '/',
  build: { outDir: 'dist', assetsDir: 'assets' },
  server: {
    port: 3000,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://localhost:8600', changeOrigin: true },
      '/uploads': { target: 'http://localhost:8600', changeOrigin: true }
    }
  }
}))
```

- **Dev server** : Port 3000 avec proxy vers le backend :8600
- **Production** : Base path `/react/dist/` pour integration avec le backend
- **Proxy** : Les appels `/api/*` et `/uploads/*` sont rediriges vers le backend

---

## Pages et fonctionnalites

### 1. LoginPage (`/react/login`)

- Page de connexion avec SSO Keycloak
- Detection des comptes suspendus (`ACCOUNT_SUSPENDED`)
- Lien "Mot de passe oublie" -> contact administrateur
- Lien "En savoir plus" -> InformationAboutPage
- Redirection automatique vers le dashboard si deja authentifie

### 2. DashboardPage (`/react/dashboard`)

**Page principale avec multiples sections** (selon le role) :

#### Tableau de bord (statistiques)
- Nombre total d'applications, utilisateurs, organisations
- Graphique en anneau (donut) : repartition ACTIVE/INACTIVE/MAINTENANCE
- Graphique en barres : applications par organisation

#### Gestion des applications
- Liste des applications avec filtres (nom, statut, categorie)
- Vue liste et vue table
- Detail d'application avec graphique de dependances (radial SVG)
- Formulaire de creation/modification avec :
  - Validation (code a 3 chiffres, logo requis)
  - Selection du systeme d'exploitation
  - Gestion des technologies
  - Gestion des dependances (formulaire dynamique)
- Upload/suppression de logo
- Export PDF

#### Gestion des organisations (GLOBAL_ADMIN)
- CRUD complet des organisations
- Activation/desactivation
- Creation d'admin d'organisation
- Suppression protegee (bloque si des apps/users existent)

#### Gestion des utilisateurs
- Liste avec filtres (nom, role, organisation)
- Creation d'utilisateurs (ORG_ADMIN -> role USER uniquement)
- Modification des permissions (VIEW_ONLY, VIEW_AND_EDIT)
- Blocage/deblocage des comptes (sync Keycloak)
- Suppression (sync Keycloak)

#### Notifications
- Liste des notifications de l'organisation
- Filtre toutes / non lues
- Marquer comme lu

#### Messages prives
- Boite de reception et messages envoyes
- Envoi de message (destinataire, sujet, contenu)
- Compteur de non lus

#### Formulaire de contact
- Envoi de message aux administrateurs

### 3. GererUtilisateursPage (`/react/gerer-utilisateurs`)

- Vue dediee a la gestion des utilisateurs
- Filtres par nom/email et role
- Modal de creation d'utilisateur (ORG_ADMIN)
- Modal de modification de permission
- Blocage/deblocage et suppression

### 4. GererOrganisationsPage (`/react/gerer-organisations`)

- Vue dediee a la gestion des organisations (GLOBAL_ADMIN)
- Liste des organisations avec nombre d'applications
- Detail d'organisation
- Formulaire de creation/modification
- Gestion des admin d'organisation

### 5. ContactPage (`/react/contact`)

- Formulaire de contact public
- Envoi via `POST /api/contact`
- Message de succes/erreur

### 6. InformationAboutPage (`/react/information`)

- Presentation du projet RAE
- Problematique et objectifs
- Fonctionnalites de la plateforme

### 7. ModifierPasswordPage (`/react/modifier-password`)

- Redirection automatique vers Keycloak pour reinitialisation du mot de passe

---

## Systeme d'authentification

### Flux SSO Keycloak

```
Utilisateur          Frontend React           Keycloak           Backend API
    │                      │                      │                   │
    │  1. Clic "Connexion" │                      │                   │
    │ ──────────────────>  │                      │                   │
    │                      │  2. Redirection SSO  │                   │
    │ <──────────────────  │ ──────────────────>  │                   │
    │                      │                      │                   │
    │  3. Saisie identifiants                      │                   │
    │ ─────────────────────────────────────────>   │                   │
    │                      │                      │                   │
    │  4. Token JWT + Refresh Token                │                   │
    │ <────────────────────────────────────────    │                   │
    │                      │                      │                   │
    │                      │  5. GET /api/auth/me │                   │
    │                      │  (Bearer token)      │                   │
    │                      │ ──────────────────────────────────────>  │
    │                      │                      │                   │
    │                      │  6. User data        │                   │
    │                      │ <──────────────────────────────────────  │
    │                      │                      │                   │
    │  7. Stockage localStorage                    │                   │
    │ <──────────────────  │                      │                   │
    │                      │                      │                   │
    │  8. Redirection vers /react/dashboard       │                   │
    │ <──────────────────  │                      │                   │
```

### Configuration Keycloak

```javascript
// auth.js
const keycloak = new Keycloak({
  url: 'http://localhost:8080',
  realm: 'rae',
  clientId: 'rae-frontend'
})
```

| Parametre | Valeur |
|-----------|--------|
| URL | `http://localhost:8080` |
| Realm | `rae` |
| Client ID | `rae-frontend` |
| PKCE | S256 |
| Check SSO | `onLoad: 'check-sso'` |

### Gestion du token

```javascript
// api.js - Client API centralise
export async function apiFetch(url, options = {}) {
  const token = await getAccessToken()  // Refresh automatique si expire
  const headers = { ...options.headers }
  if (token) headers['Authorization'] = 'Bearer ' + token

  const res = await fetch(url, { ...options, headers })

  // Gestion automatique de la deconnexion
  if (res.status === 401 || res.status === 403) {
    clearAuthToken()
    localStorage.removeItem('authUser')
    logout()
    window.location.href = '/react/login'
    throw new Error('Session expiree')
  }
  return res
}
```

### Stockage cote client

| Cle | Contenu | Usage |
|-----|---------|-------|
| `authToken` | JWT token Keycloak | Authentification des requetes API |
| `authUser` | JSON (UserResponse) | Donnees utilisateur courant |

---

## Roles et gestion des accès

### Roles supportes

| Role | Description | Menu visible |
|------|-------------|--------------|
| `GLOBAL_ADMIN` | Admin total | Dashboard, Apps, Orgs, Users, Admin Apps, Admin Org Admins, Notifications, Messages |
| `ORGANIZATION_ADMIN` | Admin d'organisation | Dashboard, Apps (org), Users (org), Org (detail), Notifications, Messages |
| `USER` | Utilisateur standard | Dashboard, Apps (org), Notifications |

### Permissions utilisateur

| Permission | Capacite |
|------------|----------|
| `VIEW_AND_EDIT` | Lecture et ecriture sur les applications de l'organisation |
| `READ_ONLY` | Lecture seule |
| `FULL_ACCESS` | Acces complet (GLOBAL_ADMIN) |

### Logique conditionnelle dans le Dashboard

```javascript
const isGlobalAdmin = (authUser?.role || '').toUpperCase() === 'GLOBAL_ADMIN'
const isOrgAdmin = (authUser?.role || '').toUpperCase() === 'ORGANIZATION_ADMIN'

// Navigation adaptee selon le role
if (isGlobalAdmin) {
  // Menu : Tableau de bord, Gerer les applications, Gerer les organisations,
  //        Gerer les utilisateurs, Admin Applications, Admin Org Admins,
  //        Notifications, Messages
} else if (isOrgAdmin) {
  // Menu : Tableau de bord, Applications, Gestion utilisateurs,
  //        Mon organisation, Notifications, Messages
} else {
  // Menu : Tableau de bord, Applications, Notifications
}
```

---

## Design system et styles

### Palette de couleurs (drapeau mauritanien)

```css
:root {
  --green: #006233;        /* Vert mauritanien - couleur principale */
  --green-dark: #004d28;   /* Vert fonce */
  --green-light: #e8f5e9;  /* Vert clair (fonds) */

  --gold: #FCD116;         /* Or mauritanien - accent */
  --gold-light: #fff8e0;   /* Or clair (fonds) */

  --red: #D21034;          /* Rouge mauritanien - alertes */
  --red-light: #fde8ec;    /* Rouge clair (fonds) */

  --white: #ffffff;
  --gray-50: #f8f9fa;      /* Fond le plus clair */
  --gray-100: #f1f3f5;     /* Fond de page */
  --gray-200: #e9ecef;     /* Bordures legeres */
  --gray-300: #dee2e6;     /* Bordures */
  --gray-400: #ced4da;     /* Separateurs */
  --gray-500: #adb5bd;     /* Texte secondaire */
  --gray-600: #868e96;     /* Texte muted */
  --gray-700: #495057;     /* Texte standard */
  --gray-800: #343a40;     /* Texte principal */
  --gray-900: #212529;     /* Texte fort */
}
```

### Variables de design

```css
:root {
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.08);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.1);
  --shadow-lg: 0 8px 24px rgba(0,0,0,0.12);

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;

  --font: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  --sidebar-width: 240px;
  --topbar-height: 60px;
}
```

### Classes CSS principales

| Classe | Description |
|--------|-------------|
| `.app-layout` | Layout principal (sidebar + topbar + contenu) |
| `.topbar` | Barre superieure verte |
| `.sidebar` | Barre laterale de navigation |
| `.sidebar-item` | Element de navigation |
| `.card` | Carte avec ombre |
| `.btn` | Bouton standard |
| `.btn-primary` | Bouton vert principal |
| `.btn-ghost` | Bouton transparent |
| `.btn-sm` | Bouton petit |
| `.modal-overlay` | Overlay de modal |
| `.modal-box` | Contenu de modal |
| `.login-wrapper` | Conteneur de connexion |
| `.login-card` | Carte de formulaire de connexion |
| `.public-page` | Layout des pages publiques |
| `.public-topbar` | Barre superieure publique |
| `.public-banner` | Banniere publique |
| `.error-box` | Boite d'erreur |
| `.toast` | Notification toast |

### Composants inline

Les composants React utilisent principalement des **styles inline** pour la mise en page specifique, combinés avec les classes CSS globales pour la coherence visuelle.

---

## API Backend consommees

### Authentification

| Methode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/auth/me` | Profil utilisateur courant |
| GET | `/api/auth/user/{id}` | Utilisateur par ID |
| POST | `/api/auth/admin/change-password` | Changer mot de passe |
| POST | `/api/auth/admin/reset-request` | Demander reset |
| POST | `/api/auth/admin/reset-execute` | Executer reset |

### Applications

| Methode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/applications` | Liste paginee |
| GET | `/api/applications/all` | Toutes les apps |
| GET | `/api/applications/{id}` | Detail |
| GET | `/api/applications/org/{orgId}` | Apps par organisation |
| GET | `/api/applications/search?q=` | Recherche |
| POST | `/api/applications` | Creer |
| PUT | `/api/applications/{id}` | Modifier |
| DELETE | `/api/applications/{id}` | Supprimer |
| POST | `/api/applications/{id}/logo` | Upload logo (multipart) |
| DELETE | `/api/applications/{id}/logo` | Supprimer logo |

### Organisations

| Methode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/organizations` | Liste |
| GET | `/api/organizations/{id}` | Detail |
| GET | `/api/organizations/search?q=` | Recherche |
| POST | `/api/organizations` | Creer |
| PUT | `/api/organizations/{id}` | Modifier |
| PUT | `/api/organizations/{id}/activate` | Activer |
| PUT | `/api/organizations/{id}/deactivate` | Desactiver |
| DELETE | `/api/organizations/{id}` | Supprimer |

### Utilisateurs

| Methode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/users` | Liste |
| GET | `/api/users/{id}` | Detail |
| GET | `/api/users/search?q=` | Recherche |
| POST | `/api/users` | Creer |
| PUT | `/api/users/{id}` | Modifier |
| PUT | `/api/users/{id}/permission` | Modifier permission |
| PUT | `/api/users/{id}/activate` | Activer |
| PUT | `/api/users/{id}/deactivate` | Desactiver |
| DELETE | `/api/users/{id}` | Supprimer |

### Dependances

| Methode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/dependencies` | Liste |
| POST | `/api/dependencies` | Creer |
| POST | `/api/dependencies/batch` | Creer en lot |
| DELETE | `/api/dependencies/{id}` | Supprimer |

### Notifications et messages

| Methode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/notifications` | Liste notifications |
| GET | `/api/notifications/unread-count` | Non lues |
| PUT | `/api/notifications/{id}/read` | Marquer lu |
| POST | `/api/private-messages` | Envoyer message |
| GET | `/api/private-messages/inbox` | Boite reception |
| GET | `/api/private-messages/sent` | Envoyes |
| GET | `/api/private-messages/unread-count` | Non lus |
| PUT | `/api/private-messages/{id}/read` | Marquer lu |
| POST | `/api/contact` | Formulaire contact |

### Autres

| Methode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/stats` | Statistiques dashboard |
| GET | `/api/search?q=` | Recherche globale |
| GET | `/api/technologies` | Technologies |
| GET | `/api/operating-systems` | Systemes d'exploitation |
| GET | `/api/messages` | Messages de contact |

---

## Guide de developpement

### Commandes utiles

```bash
# Installer les dependances
npm install

# Lancer en mode developpement
npm run dev

# Build de production
npm run build

# Preview du build de production
npm run preview
```

### Ajouter une nouvelle page

1. Creer le fichier dans `src/pages/MaPage.jsx`
2. Ajouter la route dans `src/App.jsx` :

```jsx
import MaPage from './pages/MaPage.jsx'

<Routes>
  <Route path="/react/ma-page" element={<MaPage />} />
</Routes>
```

### Ajouter un composant reutilisable

Placer le fichier dans `src/components/` et l'importer dans les pages.

### Consommer l'API

Utiliser la fonction `apiFetch` depuis `utils/api.js` :

```javascript
import { apiFetch } from '../utils/api.js'

// GET
const res = await apiFetch('/api/applications')
const data = await res.json()

// POST
const res = await apiFetch('/api/applications', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Mon App', code: '001' })
})
```

### Transformer les donnees

Les fonctions de transformation sont dans `utils/api.js` :

```javascript
import { transformApplication, transformApplicationList, transformUser } from '../utils/api.js'

// Transformer une liste d'applications
const apps = transformApplicationList(apiResponse).applications

// Transformer un utilisateur
const user = transformUser(apiResponse)
```

### Structure d'une page type

```jsx
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileModal from '../components/ProfileModal.jsx'
import { transformUser, apiFetch, clearAuthToken } from '../utils/api.js'
import { logoUrl } from '../utils/assets.js'

function MaPage() {
  const navigate = useNavigate()
  const [authUser, setAuthUser] = useState(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [toast, setToast] = useState({ msg: '', type: 'success' })

  useEffect(() => {
    const str = localStorage.getItem('authUser')
    if (!str) { navigate('/react/login'); return }
    try {
      setAuthUser(transformUser(JSON.parse(str)))
    } catch {
      localStorage.removeItem('authUser')
      navigate('/react/login')
    }
  }, [])

  // ... logique de la page

  return (
    <div className="app-layout">
      {/* Topbar */}
      {/* Sidebar */}
      {/* Contenu */}
      {profileOpen && (
        <ProfileModal
          isOpen={profileOpen}
          user={authUser}
          onClose={() => setProfileOpen(false)}
          onLogout={() => { clearAuthToken(); localStorage.removeItem('authUser'); navigate('/react/login') }}
        />
      )}
      {toast.msg && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: '', type: 'success' })} />}
    </div>
  )
}

export default MaPage
```

### Graphique de dependances (DependencyGraph)

Le composant `DependencyGraph` dans `DashboardPage.jsx` affiche un graphique radial SVG :
- L'application selectionnee est au centre
- Les applications dependantes sont positionnees en cercle
- Les fleches indiquent le sens de la dependance
- Les labels montrent le type de relation

---

## Deploiement

### Build de production

```bash
cd react/
npm run build
```

Le build est genere dans `react/dist/` avec le base path `/react/`.

### Deploiement Docker

Le frontend peut etre construit et lance via Docker. Utiliser le fichier `docker-compose.full.yml` a la racine du projet (inclus Keycloak + Backend + Frontend).

```bash
# Depuis la racine du projet
docker compose -f docker-compose.full.yml up --build
```

> **Pas besoin de Docker Hub.** L'image est construite localement.

Le Dockerfile multi-stage :
1. **Stage 1** : `node:20-alpine` - Installe les deps et build avec `npm run build`
2. **Stage 2** : `nginx:alpine` - Sert les fichiers statiques avec proxy vers le backend

Le fichier `nginx.conf` gere :
- Le routing SPA pour `/react/`
- Le proxy `/api/` vers le backend:8600
- Le proxy `/uploads/` vers le backend:8600

### Integration avec le backend

En production, le backend sert les fichiers statiques du frontend via :
- `WebConfig.java` mappe `/uploads/**` vers le repertoire de fichiers
- Le frontend devra etre configure pour etre servi par le backend ou un serveur web (nginx)

### Configuration nginx (exemple)

```nginx
server {
    listen 80;
    server_name rae.gov.mr;

    # Frontend React (fichiers statiques)
    location /react/ {
        alias /var/www/rae/front/react/dist/;
        try_files $uri $uri/ /react/index.html;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:8600;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Uploads
    location /uploads/ {
        proxy_pass http://localhost:8080;
    }

    # Keycloak
    location /auth/ {
        proxy_pass http://localhost:8080;
    }
}
```

---

## FAQ et troubleshooting

### Le frontend ne se connecte pas au backend

**Cause** : Le proxy Vite n'est pas configure ou le backend ne tourne pas.

```
Verifier que le backend tourne sur http://localhost:8600
Verifier que vite.config.js contient le proxy /api -> localhost:8600
```

### Erreur Keycloak "Invalid token"

```
- Verifier que Keycloak tourne sur http://localhost:8080
- Verifier que le realm 'rae' existe
- Verifier que le client 'rae-frontend' est cree
- Vider le localStorage du navigateur
```

### La page blanche apres le build

```
- Verifier que le base path dans vite.config.js est correct
- En dev : base '/'
- En prod : base '/react/dist/'
```

### Les styles ne s'appliquent pas

```
- Verifier que rae.css est importe dans index.html
- Verifier que la police Inter est chargee depuis Google Fonts
- Verifier que les CSS variables sont definies dans :root
```

### Le logout ne fonctionne pas

```
- Verifier que keycloak.logout() est appele
- Verifier que le redirectUri est correct
- Vider le localStorage manuellement si necessaire
```

### Les images/logos ne s'affichent pas

```
- Les logos sont servis via /uploads/logos/{filename}
- Verifier que le backend est accessible
- Verifier que le repertoire d'uploads existe et est accessible
```

### Erreur "Session expiree" frequente

```
- Le token Keycloak expire normalement
- La fonction updateToken(30) rafraichit automatiquement
- Verifier que Keycloak est accessible
- Verifier les headers de securite du backend
```

---

## Notes techniques

- L'application utilise `react-router-dom` v6 avec les flags `v7_startTransition` et `v7_relativeSplatPath` pour la compatibilite future
- Le mode `StrictMode` est active en developpement
- Les styles sont un melange de CSS global (`rae.css`) et de styles inline React
- La police Inter est chargee depuis Google Fonts
- Le favicon est le logo RIM (`nnn.svg`)
- Le theme color est le vert mauritanien `#006233`
- Les icons sont des SVG inline (pas de bibliotheque d'icons)
- Les modales de confirmation et les toasts sont des composants reutilisables definis dans chaque page
