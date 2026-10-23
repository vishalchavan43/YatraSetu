# Stage 1: Build Spring Boot executable JAR with Maven & Java 21
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /workspace/backend

COPY pom.xml ./
RUN mvn dependency:go-offline -B

COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Minimal non-root Java 21 JRE runtime
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S yatrasetu && adduser -S yatrasetu -G yatrasetu

COPY --from=build /workspace/backend/target/yatrasetu-backend-*.jar /app/app.jar
RUN chown -R yatrasetu:yatrasetu /app

USER yatrasetu

EXPOSE 8080

HEALTHCHECK --interval=20s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://127.0.0.1:8080/actuator/health | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
