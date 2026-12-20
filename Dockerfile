# Étape 1 : build Angular (navigateur + serveur)
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# Étape 2 : serveur Node (rendu serveur Angular + fichiers statiques)
FROM node:22-alpine
ENV NODE_ENV=production \
    TZ=Europe/Paris \
    PORT=80
# tzdata : heures des concerts à l'heure de Paris pendant le rendu serveur
# libcap-setcap : autorise node à écouter le port 80 sans tourner en root
RUN apk add --no-cache tzdata libcap-setcap \
    && setcap 'cap_net_bind_service=+ep' /usr/local/bin/node \
    && apk del libcap-setcap
WORKDIR /app
COPY --from=build --chown=node:node /app/dist/vasko-site ./dist/vasko-site
USER node
EXPOSE 80
CMD ["node", "dist/vasko-site/server/server.mjs"]
