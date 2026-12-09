# Imagen propia del servicio de base de datos (Entrega 3).
# Parte de la imagen oficial de PostgreSQL 16 e incorpora el esquema y el usuario de la aplicación,
# para que el pipeline construya y etiquete las imágenes de los DOS servicios de la Entrega 1.
FROM postgres:16-alpine

ARG REVISION=local
LABEL org.opencontainers.image.title="gestor-tareas-db" \
      org.opencontainers.image.description="PostgreSQL 16 con el esquema y el usuario del gestor de tareas" \
      org.opencontainers.image.revision="$REVISION"

# Los scripts se ejecutan una sola vez, cuando el volumen de datos está vacío.
# Ya no se montan desde el equipo: viajan dentro de la imagen y quedan versionados con ella.
COPY init/ /docker-entrypoint-initdb.d/
