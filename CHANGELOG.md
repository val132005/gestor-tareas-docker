# Historial de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Cada entrega del módulo
**Énfasis Profesional I (Integración Continua)** corresponde a una versión del proyecto.

## [3.0.0] — Entrega 3 (semanas 7 y 8) — 2026-12-08

### Agregado
- **Travis CI** (`.travis.yml`): etapa de pruebas unitarias con cobertura y etapa de imágenes `app` y `db`,
  contenedores y prueba de comunicación, con contraseñas aleatorias en cada build.
- **CodeShip Pro** (`codeship-services.yml`, `codeship-steps.yml`): diseño de la integración. CloudBees retiró
  CodeShip en enero de 2026, por lo que no puede activarse; queda como base para migrar a CloudBees Unify.
- **Imagen propia de PostgreSQL** (`db/Dockerfile`): incorpora el esquema y el usuario de la aplicación.
- **Cobertura de pruebas** (`npm run test:coverage`, reporte `lcov`) en Jenkins (artefacto del build),
  GitHub Actions (resumen y artefacto) y Travis CI; envío opcional a Codecov con el secreto `CODECOV_TOKEN`.
- Módulo `app/src/estadisticas.js` y endpoint `GET /api/tareas/resumen` (total, completadas, pendientes,
  porcentaje y siguiente tarea). Proviene de la práctica de ramas y resolución de conflictos con dos desarrolladores.
- Pruebas de la API sin base de datos (`app/test/api.test.js`) y de estadísticas: 18 pruebas en total.
- Este `CHANGELOG.md`.

### Cambiado
- Los pipelines construyen las imágenes de los **dos** servicios (`docker compose build --pull`) y las etiquetan
  por ejecución: `b<build>-<commit>` en Jenkins, `gha-<run>` en GitHub Actions y `travis-<build>` en Travis CI.
  Ambas imágenes llevan la etiqueta OCI `org.opencontainers.image.revision` con el commit (observación de la Entrega 2).
- `docker-compose.yml`: el servicio `db` se construye desde `./db`; ya no monta `./db/init` desde el equipo.
- La interfaz muestra el porcentaje de avance usando `/api/tareas/resumen`.
- `scripts/prueba-comunicacion.sh` consulta también el resumen calculado con datos de PostgreSQL.

## [2.0.0] — Entrega 2 (semana 5) — 2026-11-22

### Agregado
- Jenkins en contenedores (`jenkins/`): controlador LTS con JDK 21 y motor Docker-in-Docker con TLS.
- Configuration as Code (`jenkins/casc/jenkins.yaml`): usuario, seguridad, credencial *Secret file* y job.
- `Jenkinsfile` declarativo: secretos, pruebas, construcción, contenedores, `docker network inspect` y comunicación.
- Disparo automático por *Poll SCM* (cada 2 minutos) y *GitHub hook trigger* preparado.

### Corregido
- Contraseñas fuera de `docker-compose.yml` y `.env.example` sin claves (observación de la Entrega 1).
- Mensaje de la etapa *Verificar secretos* y limpieza en `post { cleanup }` (commit `780f3a5`).

## [1.0.1] — 2026-11-08

### Cambiado
- GitHub Actions: `actions/checkout` y `actions/setup-node` actualizados a v7 (Node.js 24) (commit `fbfa08c`).

## [1.0.0] — Entrega 1 (semana 3) — 2026-11-08

### Agregado
- Gestor de tareas: API REST en Node.js 20 y Express con interfaz web (contenedor `tareas-app`).
- PostgreSQL 16 con usuario de permisos mínimos (contenedor `tareas-db`).
- `docker-compose.yml` con red `red_tareas`, volumen `datos_postgres`, healthchecks y endurecimiento.
- Prueba de comunicación `scripts/prueba-comunicacion.sh` y workflow de GitHub Actions (commit `c93e5bd`).
