# Orbital — OVH Cloud Resource Manager

Orbital est une reconstruction moderne d’un projet de fin d’études consacré à la gestion des ressources cloud sur OVHcloud. Cette console DevSecOps centralise les profils d’accès OVH, synchronise les zones DNS et fournit un inventaire local modifiable et auditable.

[Voir l’étude de cas portfolio](https://souissimed.github.io/portfolio-mohamed-souissi/projects/orbital/)

![Vue d’ensemble Orbital](docs/screenshots/dashboard.png)

## Fonctionnalités

- Authentification email/mot de passe avec Better Auth et sessions HTTP-only.
- Fournisseur OIDC/Keycloak optionnel avec découverte OpenID Connect et PKCE.
- Profils d’accès OVH avec vérification via `/me` et synchronisation via `/domain/zone`.
- Chiffrement AES-256-GCM des secrets OVH stockés en base.
- CRUD local des zones, enregistrements DNS et serveurs de noms.
- Tableau de bord calculé à partir des ressources et journal d’activité.
- Mode PWA et interface responsive.
- Démonstration publique isolée sans saisie de clés réelles.

## Architecture

```text
Navigateur / Svelte 5
        │
        ▼
SvelteKit + actions serveur
   ├── Better Auth / OIDC
   ├── validation Zod + rate limiting
   ├── Drizzle ORM ──► SQLite
   └── client signé ──► API OVHcloud
```

Les pages protégées appellent exclusivement des actions serveur. Les clés secrètes sont chiffrées avant insertion et ne sont jamais renvoyées au navigateur. Toutes les requêtes et mutations sont limitées à l’utilisateur authentifié.

## Démonstration publique

Avec `DEMO_MODE=true`, Orbital crée un espace fictif distinct pour chaque visiteur. La connexion classique, l’inscription, l’OIDC et la saisie de clés OVH sont désactivés côté serveur. Le CRUD DNS local reste disponible pour permettre une exploration interactive. Les comptes de démonstration de plus de 24 heures sont supprimés automatiquement lors de la création d’un nouvel espace.

Les domaines `.example`, les serveurs de noms et les adresses IP des plages de documentation sont volontairement fictifs.

## Installation locale

Prérequis : Node.js 20+ et pnpm.

```bash
pnpm install
cp .env.example .env
pnpm run db:migrate
pnpm run dev
```

Configuration minimale :

```dotenv
DATABASE_URL=local.db
ORIGIN=http://localhost:5173
BETTER_AUTH_SECRET=une-valeur-aleatoire-longue
CREDENTIAL_ENCRYPTION_KEY=une-autre-valeur-aleatoire-longue
DEMO_MODE=false
```

Pour activer OIDC/Keycloak :

```dotenv
OIDC_DISCOVERY_URL=https://id.example.com/realms/company/.well-known/openid-configuration
OIDC_CLIENT_ID=orbital
OIDC_CLIENT_SECRET=...
```

L’URI de retour est `${ORIGIN}/api/auth/oauth2/callback/company-oidc`.

## Déploiement Railway

Le fichier `railway.toml` configure le build, le démarrage et le contrôle `/health`.

1. Monter un volume persistant sur `/data`.
2. Définir `DATABASE_URL=/data/orbital.db`.
3. Ajouter `ORIGIN`, `BETTER_AUTH_SECRET`, `CREDENTIAL_ENCRYPTION_KEY` et `DEMO_MODE=true`.
4. Générer un domaine public Railway puis reporter son URL exacte dans `ORIGIN`.
5. Configurer une limite de dépenses depuis le tableau de bord Railway.

La commande de production applique les migrations sur le volume avant de lancer le serveur Node.

## Tests

```bash
pnpm run check       # TypeScript et Svelte
pnpm run lint        # Prettier et ESLint
pnpm run test:unit   # Vitest
pnpm run test:e2e    # Playwright
pnpm run build       # build Node de production
```

La couverture inclut la validation, le rate limiting, la durée de vie des espaces de démonstration, le blocage des identifiants OVH en mode public, l’isolation entre visiteurs et le endpoint de santé.

## Limites assumées

- Le mode live vérifie les identifiants et synchronise la liste des zones OVH en lecture seule.
- Les mutations DNS de la console restent dans l’inventaire SQLite local.
- Une écriture réelle sur l’API OVH nécessiterait une confirmation explicite, des permissions minimales et une stratégie d’audit/retour arrière.
- SQLite et le volume unique conviennent à cette démonstration, mais pas à un déploiement horizontal multi-instance.

## Structure

```text
src/routes/(app)       pages protégées et actions serveur
src/lib/server/auth.ts Better Auth et OIDC
src/lib/server/cloud.ts logique métier et fournisseur OVH
src/lib/server/ovh.ts  signature des requêtes OVHcloud
src/lib/server/db      schéma Drizzle/SQLite
drizzle/               migrations versionnées
tests/                  parcours Playwright
```

Projet portfolio de Mohammed Souissi. Aucun droit de réutilisation n’est accordé en l’absence de licence explicite.
