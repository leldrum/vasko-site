# Étape 1 : build Angular + pré-rendu des pages publiques (aucun Node en production)
FROM node:22-alpine AS build
WORKDIR /app
# Dates des concerts calculées à l'heure de Paris pendant le pré-rendu
ENV TZ=Europe/Paris
# Un seul processus de pré-rendu : le build tient dans 1,5 Go (2 Go avec 2 processus)
ENV NG_BUILD_MAX_WORKERS=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Valeur différente à chaque build (CI) : le pré-rendu relit toujours les concerts de l'API
ARG CACHE_BUST=local
# Construit le site, le sitemap.xml et les en-têtes de sécurité (empreintes des scripts inline)
RUN npm run build

# Étape 2 : nginx sert les fichiers générés
FROM nginx:alpine
RUN rm /etc/nginx/conf.d/default.conf && mkdir -p /etc/nginx/snippets
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/vasko-site/nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist/vasko-site/browser /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
