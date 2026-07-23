# ============================================
# Frontend RAE - Multi-stage Docker Build
# ============================================

# --- Stage 1 : Build React avec Node ---
FROM node:20-alpine AS build
WORKDIR /app

# Copier les fichiers de dependances d'abord (cache)
COPY package.json package-lock.json ./
RUN npm ci

# Copier le code source et builder
COPY . .
RUN npm run build

# --- Stage 2 : Serveur nginx ---
FROM nginx:alpine

# Copier la config nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copier les fichiers du build
COPY --from=build /app/dist /usr/share/nginx/html/react

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
