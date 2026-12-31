# NQI Meal Prep — guide de lancement et de mise en ligne

Ce projet est le site complet de **NQI Meal Prep** (Casablanca) : page d'accueil, configurateur de plats,
panier, commandes, espace gérant et notifications WhatsApp. Tout tourne dans **une seule application**
(Next.js + PostgreSQL), sans service propriétaire.

- En local (sur ce PC) : `http://localhost:3000` — espace gérant : `http://localhost:3000/admin`
- En production : un VPS (4 vCPU / 4 Go suffisent) avec Docker, et un nom de domaine pour le HTTPS.

---

## 1. Lancer le site sur ce PC (Windows)

### a. Démarrer PostgreSQL

La base de données est un service Windows. Si le site affiche une erreur de connexion à la base,
ouvre **PowerShell en administrateur** et tape :

```powershell
Start-Service postgresql-x64-18
```

### b. Vérifier le fichier `.env`

À la racine du projet, le fichier `.env` contient les réglages locaux : adresse de la base
(`DATABASE_URL`), clé de session (`AUTH_SECRET`), compte administrateur (`ADMIN_EMAIL`,
`ADMIN_PASSWORD`) et les clés WhatsApp (vides pour l'instant).

### c. Lancer l'application

Dans un terminal, à la racine du projet (`C:\Users\mehditech\nqi`) :

```powershell
npm.cmd run dev
```

Puis ouvre ton navigateur sur **http://localhost:3000**.

- **Espace gérant** : http://localhost:3000/admin
- **E-mail** : `admin@nqi.ma`
- **Mot de passe** : celui indiqué dans `ADMIN_PASSWORD` du fichier `.env` (par défaut `NqiAdmin2026!`).
  Change-le dès la première connexion via **Mon compte**.

> Pense à changer aussi `NqiLocalDb2026Kp7x` (mot de passe de la base locale) si tu partages ce PC.

### d. Commandes utiles

| Commande | À quoi ça sert |
| --- | --- |
| `npm.cmd run dev` | Lance le site en mode développement (rechargement automatique). |
| `npm.cmd run build` | Compile la version de production. |
| `npm.cmd run test` | Lance les tests automatiques (prix, horaires, WhatsApp…). |
| `npm.cmd run db:seed` | (Re)crée les données de départ sans écraser tes modifications. |
| `npm.cmd run db:studio` | Ouvre un explorateur visuel de la base (Prisma Studio). |

> Sur ce PC, PowerShell bloque parfois les raccourcis `npm` / `npx` : utilise `npm.cmd` et `npx.cmd`.

---

## 2. Mettre le site en ligne sur un VPS

Prérequis : un VPS **Ubuntu 24.04** (ou 22.04), 4 vCPU et 4 Go de RAM, avec un accès `ssh`.
Les exemples utilisent `root@IP-DU-VPS` — remplace par ton IP.

### Étape 1 — Installer Docker sur le VPS

Connecte-toi en SSH (`ssh root@IP-DU-VPS`) puis colle ces commandes, l'une après l'autre :

```bash
# Docker + le module Docker Compose
curl -fsSL https://get.docker.com | sh

# Vérifier que tout est installé
docker --version
docker compose version
```

### Étape 2 — Copier le projet sur le VPS

Depuis **ce PC** (dans un terminal PowerShell, à la racine du projet), envoie les fichiers du site
(sans `node_modules`, `.next`, ni secrets locaux) :

```powershell
# Crée le dossier sur le VPS et envoie le projet
ssh root@IP-DU-VPS "mkdir -p /opt/nqi"
scp -r Dockerfile docker-compose.yml Caddyfile .dockerignore .env.example package.json package-lock.json next.config.ts tsconfig.json postcss.config.mjs eslint.config.mjs prisma prisma7.config.ts public src scripts root@IP-DU-VPS:/opt/nqi/
```

> Si tu préfères passer par Git, clone simplement ton dépôt dans `/opt/nqi`
> (les fichiers `node_modules` et `.next` ne doivent pas être copiés).

### Étape 3 — Créer le fichier de configuration du serveur

Toujours en SSH sur le VPS :

```bash
cd /opt/nqi
cp .env.example .env

# Générer deux secrets solides (copie-les dans .env)
openssl rand -base64 32   # -> AUTH_SECRET
openssl rand -hex 24      # -> POSTGRES_PASSWORD
```

Ouvre ensuite `.env` pour le remplir :

```bash
nano .env
```

Renseigne au minimum :

| Variable | Valeur |
| --- | --- |
| `POSTGRES_PASSWORD` | le mot de passe généré (lettres et chiffres uniquement) |
| `AUTH_SECRET` | la clé générée |
| `ADMIN_EMAIL` | `admin@nqi.ma` (ou ton e-mail) |
| `ADMIN_PASSWORD` | un mot de passe fort pour la première connexion |
| `DOMAIN` | laisse vide pour l'instant (ou ton domaine, voir étape 5) |
| `NEXT_PUBLIC_SITE_URL` | `https://ton-domaine.ma` (ou laisse par défaut pour commencer) |

Dans `nano` : `Ctrl+O` puis `Entrée` pour enregistrer, `Ctrl+X` pour quitter.

### Étape 4 — Démarrer le site

```bash
cd /opt/nqi
docker compose up -d --build
```

La première construction prend 5 à 10 minutes (téléchargement de Node, des dépendances, des polices
et compilation). Ensuite :

```bash
docker compose ps          # db, app et caddy doivent être « Up » (migrate se termine puis s'arrête)
docker compose logs -f app # suivre les journaux (Ctrl+C pour quitter)
```

Ce qui se passe automatiquement à chaque démarrage :

1. `db` démarre PostgreSQL 18 et conserve les données dans un volume (`pgdata`).
2. `migrate` crée les tables (migrations Prisma) puis insère les données de départ (carte, offres,
   zones, textes, FAQ, compte admin). **Il ne réécrit jamais ce qui a été modifié dans l'admin.**
3. `app` démarre le site Next.js.
4. `caddy` publie le site sur les ports 80 et 443.

À ce stade, le site est accessible sur **http://IP-DU-VPS**. Vérifie :

- la page d'accueil s'affiche ;
- `http://IP-DU-VPS/admin` demande bien une connexion ;
- connecte-toi avec `ADMIN_EMAIL` / `ADMIN_PASSWORD`, puis **change le mot de passe** dans
  **Mon compte** ;
- passe une commande test sur le site : elle doit apparaître dans **Commandes**.

### Étape 5 — Brancher le nom de domaine (HTTPS automatique)

1. Chez ton fournisseur de domaine (ex. Hostinger, OVH, Namecheap…), dans la **zone DNS** :
   - ajoute un enregistrement **A** pour `@` (le domaine nu) vers `IP-DU-VPS` ;
   - ajoute un enregistrement **A** pour `www` vers `IP-DU-VPS` (optionnel).
2. Attends la propagation DNS (de quelques minutes à quelques heures).
3. Sur le VPS, modifie `.env` :
   - `DOMAIN=nqi.ma` (ton domaine, sans `https://` ni `www`) ;
   - `NEXT_PUBLIC_SITE_URL=https://nqi.ma` (avec `https://`).
4. Relance :

```bash
docker compose up -d --build
```

Caddy demande alors tout seul le certificat HTTPS (Let's Encrypt) et redirige `http://` vers `https://`.
Vérifie que les ports **80** et **443** sont ouverts (pare-feu du VPS ou du fournisseur).
`www.nqi.ma` fonctionne aussi ; pour le forcer vers `nqi.ma`, ajoute dans `Caddyfile` :

```
www.nqi.ma {
	redir https://nqi.ma{uri} permanent
}
```

puis `docker compose up -d caddy`.

> **Important** : le domaine est aussi utilisé dans les balises SEO (Google, partage WhatsApp).
> Après avoir changé `NEXT_PUBLIC_SITE_URL`, il faut reconstruire (`--build`), car cette valeur est
> intégrée au moment de la compilation.

---

## 3. WhatsApp : les 3 notifications automatiques

Après chaque commande, l'application tente d'envoyer 3 modèles WhatsApp approuvés :
**Cuisine** (détail des repas à préparer), **Livreur** (adresse, créneau, montant à encaisser — ou
indiqué « payé à l'avance » quand la commande contient une offre) et **Gérant** (récapitulatif
complet).

- **Sans clés API**, rien ne bloque : la commande est enregistrée, les 3 messages sont conservés au
  statut « Non configuré » et visibles dans la fiche de la commande.
- **Avec les clés API**, les messages partent tout seuls. En cas d'échec (numéro invalide, modèle non
  approuvé, panne réseau…), la commande reste intacte ; l'erreur est affichée dans la fiche et le
  bouton **Relancer l'envoi** permet de réessayer.

### Mise en place

1. Crée un compte **Meta Business** et un compte **WhatsApp Business** avec un numéro dédié à NQI
   (un numéro qui n'est pas déjà utilisé sur l'application WhatsApp classique).
2. Dans **WhatsApp Manager → Modèles de messages**, crée les 3 modèles en français, catégorie
   *Utilitaire*. L'onglet **WhatsApp** de l'espace gérant affiche, pour chaque modèle, la liste exacte
   des variables (`{{1}}`, `{{2}}`…) et un exemple de texte à recopier.
   Noms par défaut : `nqi_cuisine`, `nqi_livreur`, `nqi_gerant` (tu peux les changer dans l'admin).
3. Dans **Meta for Developers → ton application → WhatsApp → Configuration de l'API**, récupère
   l'**identifiant du numéro de téléphone** et génère un **jeton d'accès permanent** (utilisateur
   système).
4. Ajoute-les dans `.env` sur le VPS, puis relance l'application :

```bash
nano .env        # WHATSAPP_ACCESS_TOKEN=... et WHATSAPP_PHONE_NUMBER_ID=...
docker compose up -d app
```

5. Dans l'admin, onglet **WhatsApp** : vérifie les **numéros** de l'équipe (déjà renseignés :
   cuisine `07 22 45 53 54`, livreur `06 63 72 20 63`, gérant `06 60 73 32 25`), le nom exact des
   modèles et leur code langue (`fr` ou `fr_MA`). Tu peux les modifier à tout moment.
6. Passe une commande test et vérifie les statuts dans la fiche de la commande.

> Les variables envoyées ne contiennent **jamais de retour à la ligne** : ils sont remplacés par des
> espaces (exigence de l'API WhatsApp).

---

## 4. Exploitation courante

### Voir les journaux

```bash
cd /opt/nqi
docker compose logs -f app     # application
docker compose logs -f caddy   # certificats, erreurs HTTP
docker compose logs migrate    # migrations + seed du dernier démarrage
```

### Mettre à jour le site (nouvelle version du code)

```bash
cd /opt/nqi
# récupérer les nouveaux fichiers (git pull, ou scp depuis ton PC)
docker compose up -d --build
```

Les migrations de base de données et le seed sont rejoués automatiquement par le service `migrate`.
Les commandes, réglages et textes existants sont conservés.

### Sauvegarder

```bash
cd /opt/nqi
# Base de données (fichier .sql lisible)
docker compose exec -T db pg_dump -U nqi nqi > sauvegarde-db-$(date +%F).sql

# Photos envoyées depuis l'admin (volume Docker)
docker run --rm -v nqi_uploads:/data -v "$PWD":/backup alpine \
  tar czf /backup/sauvegarde-uploads-$(date +%F).tar.gz -C /data .
```

> Le vrai nom du volume dépend du dossier : vérifie-le avec `docker volume ls`.
> Sauvegarde aussi le fichier `.env` (en lieu sûr) : il contient tes secrets.

### Restaurer une sauvegarde de la base

```bash
cat sauvegarde-db-2026-12-30.sql | docker compose exec -T db psql -U nqi -d nqi
```

### Arrêter / redémarrer

```bash
docker compose restart app        # redémarrer seulement l'application
docker compose up -d              # appliquer un changement de .env
docker compose down               # arrêter la pile (les données sont conservées)
```

> ⚠️ **N'utilise jamais `docker compose down -v`** : l'option `-v` supprime les volumes, donc la base
> de données et les photos.

---

## 5. Dépannage

| Symptôme | Que faire |
| --- | --- |
| Le site ne répond pas | `docker compose ps` puis `docker compose logs app`. Vérifie que `migrate` s'est terminé sans erreur : `docker compose logs migrate`. |
| `migrate` échoue | Vérifie `POSTGRES_PASSWORD` (lettres et chiffres uniquement) et que `db` est bien « healthy » : `docker compose ps`. |
| Erreur HTTPS / certificat | Le DNS n'est pas encore propagé ou les ports 80/443 sont fermés. Vérifie avec `docker compose logs caddy`. |
| Le port 80 est déjà utilisé | Un autre site (Apache/Nginx) tourne sur le VPS : `ss -tlnp | grep :80` puis arrête-le. |
| Le build manque de mémoire | Ajoute un fichier d'échange (swap) de 2 Go : `fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile`. |
| Les commandes en ligne sont refusées | Vérifie l'onglet **Réglages** (commandes en ligne ouvertes) et les **heures limites** (onglet **Livraison & horaires**). Les commandes manuelles ne sont jamais bloquées. |
| Les notifications WhatsApp restent « Non configuré » | Les clés `WHATSAPP_ACCESS_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` sont absentes ou l'application n'a pas été relancée après modification du `.env` (`docker compose up -d app`). |

---

## 6. Où modifier quoi ?

Tout le contenu se gère depuis l'espace gérant (**/admin**), sans toucher au code :

| Onglet | Ce que tu peux modifier |
| --- | --- |
| **Commandes** | Liste, filtres par statut et par date, fiche détaillée, statuts, annulation, relance WhatsApp, **Nouvelle commande manuelle** (téléphone, comptoir). |
| **Carte & suppléments** | Protéines (famille, prix, photo, visible/masqué), accompagnements (dont « Sans féculent »), légumes, suppléments (prix, photo, visible/masqué). Suppression = archivage réversible ; les commandes passées ne changent jamais. |
| **Offres** | Formules affichées sur la page d'accueil : repas, composition pré-remplie, prix calculé (somme des plats) ou forfaitaire, livraison offerte ou non, mention de réservation (ex. « Paiement à l'avance »), photo. |
| **Livraison & horaires** | Zones et frais (ajoutés au total, y compris pour les offres), livraison offerte à partir de X repas, heures limites MIDI / SOIR. |
| **Textes & FAQ** | Tous les textes et photos de la page d'accueil, les quartiers desservis, les questions fréquentes. |
| **WhatsApp** | Numéros, noms de modèles et codes langue des 3 destinataires ; état des clés API ; documentation des variables. |
| **Réglages** | Prix de base, nombre maximum de suppléments, heures limites, ouverture/fermeture des commandes en ligne, WhatsApp public, Instagram, mention livraison. |
| **Mon compte** | Changement du mot de passe de l'administrateur connecté. |

Les prix sont stockés **en centimes** (40 DH = 4000) et toujours recalculés côté serveur à la
validation d'une commande : un panier modifié dans le navigateur ne peut pas fausser le total.
Chaque commande fige les noms, prix, légumes et totaux dans la base (`pricingSnapshot`).

---

## 7. Structure du projet

```
prisma/
  schema.prisma        Modèle de données (19 tables)
  migrations/          Historique SQL des migrations
  seed.ts              Données de départ (idempotent)
src/
  app/
    (site)/            Site public : accueil, /commander, /commande/[token]
    admin/             Espace gérant : /admin/login puis panneau /admin/*
    actions/           Server Actions (commande, admin, connexion)
    api/               Upload/serve des photos, Auth.js
  components/          Composants d'interface (panier, configurateur, admin…)
  lib/                 Règles pures et testées : prix, horaires, téléphone, WhatsApp, validation
  server/              Accès base : catalogue, commandes, WhatsApp, auth
  generated/prisma/    Client Prisma généré (ne pas modifier à la main)
public/
  brand/               Logo NQI (PNG)
  photos/              Photos réelles des plats (WebP)
tests/                 Tests automatiques (Vitest)
Dockerfile             Image de production (multi-étapes)
docker-compose.yml     Pile VPS : db + migrate + app + caddy
Caddyfile              Reverse proxy + HTTPS automatique
```

## 8. Règles métier en vigueur (modifiables dans l'admin)

- **Prix de base** : 40 DH = 1 protéine + 1 accompagnement (200 g de glucides) + légumes sautés.
  Supplément de prix : bœuf **+15 DH**.
- **Suppléments** : poulet 10 DH, cheval 10 DH, bœuf 15 DH, riz 5 DH, pommes de terre 5 DH,
  patate douce 5 DH — **4 maximum par plat**.
- **Offres** (prix calculé = somme des plats au prix de la carte, **plus les frais de livraison de
  la zone**) : Découverte 3 repas (2 poulet + 1 bœuf) à partir de **135 DH** ; Menu de la semaine
  5 repas (2 poulet + 2 cheval + 1 bœuf) à partir de **215 DH** ; NQI Partage 10 repas (4 poulet +
  4 cheval + 2 bœuf) à partir de **430 DH**. Les suppléments ajoutés s'ajoutent au prix, et la
  livraison (10, 15 ou 20 DH selon la zone) s'ajoute au total. Modifiable dans l'onglet **Offres**.
- **Horaires (heure de Casablanca)** : livraison **MIDI** → commande jusqu'à **21:00 la veille** ;
  livraison **SOIR** → commande jusqu'à **14:00 le jour même**. Les commandes manuelles saisies par
  l'équipe ne sont pas bloquées par ces limites.
- **Zones** : 0–3 km = 10 DH, 3–6 km = 15 DH, 6–9 km = 20 DH, au-delà de 9 km : nous contacter.
- **Paiement** : les plats à l'unité se paient **à la livraison** (espèces) ; toutes les **offres**
  se paient **à l'avance**. Aucun paiement en ligne, aucun abonnement.
- **WhatsApp équipe** : cuisine `07 22 45 53 54`, livreur `06 63 72 20 63`, gérant `06 60 73 32 25`
  (modifiables dans l'onglet **WhatsApp**).
- **Téléphone** : les numéros marocains sont normalisés au format international `+212 6 12 34 56 78`.
