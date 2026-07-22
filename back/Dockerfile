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

# Creer un utilisateur non-root
RUN groupadd -r rae && useradd -r -g rae rae

# Copier le JAR
COPY --from=build /app/target/*.jar app.jar

# Propriete
RUN chown -R rae:rae /app
USER rae

EXPOSE 8600

ENTRYPOINT ["java", "-jar", "app.jar"]
