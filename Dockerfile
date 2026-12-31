# =============================================================================
# NQI Meal Prep — image de production (Next.js 16, sortie « standalone »)
#
# Cibles :
#   - runner : image finale minimale qui sert le site (node server.js)
#   - tools  : code source + CLI Prisma, pour `prisma migrate deploy` et le seed
#   - builder : intermédiaire (compilation Next.js)
# =============================================================================

# --- Dépendances --------------------------------------------------------------
FROM node:22-bookworm-slim AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci

# --- Compilation --------------------------------------------------------------
FROM node:22-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Le client Prisma est généré dans src/generated/prisma (exclu du contexte Docker).
RUN npx prisma generate

# Valeurs FACTICES utilisées uniquement pendant le build (aucune connexion base,
# aucune session signée). Les vraies valeurs arrivent par variables d'environnement
# au démarrage des conteneurs `app` et `migrate`.
ARG DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public"
ARG AUTH_SECRET="build-only-secret-not-used-at-runtime"
ARG NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ENV DATABASE_URL=$DATABASE_URL
ENV AUTH_SECRET=$AUTH_SECRET
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL

# Remarque : next/font télécharge Inter et Tajawal depuis Google Fonts pendant
# le build — le serveur doit donc avoir accès à Internet à ce moment-là.
RUN npm run build

# --- Outils : migrations + seed -----------------------------------------------
FROM builder AS tools
# Par défaut : applique les migrations puis insère les données de départ.
# Le seed est idempotent (il ne réécrit jamais ce qui a été modifié dans l'admin).
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed"]

# --- Image d'exécution --------------------------------------------------------
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV UPLOAD_DIR=/app/uploads

RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs nextjs \
 && mkdir -p /app/uploads \
 && chown -R nextjs:nodejs /app

# Sortie standalone : serveur minimal + node_modules tracés (dont sharp, pg, Prisma).
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
