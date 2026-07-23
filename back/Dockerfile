# ============================================
# Backend RAE - Multi-stage Docker Build
# ============================================

# --- Stage 1 : Build avec Maven ---
FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /app

# Copier le pom.xml d'abord (cache des dependances)
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copier le code source et compiler
COPY src ./src
RUN mvn clean package -DskipTests -B

# --- Stage 2 : Image de production ---
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

# Installer gosu pour switch d'utilisateur propre
RUN apt-get update && apt-get install -y gosu && rm -rf /var/lib/apt/lists/*

# Creer un utilisateur non-root
RUN groupadd -r rae && useradd -r -g rae rae

# Copier le JAR
COPY --from=build /app/target/*.jar app.jar

# Script d'entree : corrige permissions volume, puis lance app en tant que rae
RUN printf '#!/bin/sh\nmkdir -p /app/uploads/logos\nchown -R rae:rae /app/uploads\nexec gosu rae java -jar /app/app.jar\n' > /app/entrypoint.sh && chmod +x /app/entrypoint.sh

RUN chown -R rae:rae /app && chmod +x /app/entrypoint.sh

EXPOSE 8600

ENTRYPOINT ["/bin/sh", "/app/entrypoint.sh"]
