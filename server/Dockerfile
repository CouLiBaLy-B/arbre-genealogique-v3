# Contexte de build attendu : racine du dépôt (pour inclure `shared/`).
#   docker build -f server/Dockerfile -t genealogy-server .
FROM node:22-alpine
WORKDIR /app/server

# Dépendances backend
COPY server/package.json ./
RUN npm install

# Code partagé (résolu via l'alias @shared -> ../shared) puis backend
COPY shared /app/shared
COPY server .

RUN npx prisma generate

EXPOSE 4000
# Applique les migrations puis démarre l'API.
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start"]
