// Pipeline de integración continua del gestor de tareas (Entrega 2, semana 5; ajustado en la Entrega 3).
// Jenkins lo lee del repositorio y lo ejecuta con cada push a main:
// secretos -> pruebas y cobertura -> imágenes app y db etiquetadas -> contenedores -> red -> comunicación.
pipeline {
  agent any

  options {
    disableConcurrentBuilds()          // los contenedores usan nombres fijos: un build a la vez
    timestamps()
    timeout(time: 20, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '20'))
  }

  triggers {
    githubPush()                       // webhook de GitHub (cuando Jenkins es accesible desde internet)
    pollSCM('H/2 * * * *')             // revisa GitHub cada 2 minutos y construye si hay un commit nuevo
  }

  environment {
    // La app publica el puerto 3000 en el motor Docker-in-Docker, que Jenkins alcanza como "docker"
    APP_URL = 'http://docker:3000'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        sh 'git log -1 --pretty=format:"Commit %h - %s (%an)"'
        script {
          // Observación de la Entrega 2: cada build etiqueta sus imágenes con su número y su commit
          def commit = sh(returnStdout: true, script: 'git rev-parse --short=7 HEAD').trim()
          env.IMAGE_TAG = "b${env.BUILD_NUMBER}-${commit}"
          env.REVISION = sh(returnStdout: true, script: 'git rev-parse HEAD').trim()
          currentBuild.description = "Imágenes gestor-tareas-app y gestor-tareas-db :${env.IMAGE_TAG}"
        }
        echo "Etiqueta de las imágenes de este build: ${env.IMAGE_TAG}"
      }
    }

    stage('Verificar secretos') {
      steps {
        // Observación de la Entrega 1: ninguna contraseña puede quedar escrita en el repositorio
        sh '''
          if git ls-files --error-unmatch .env >/dev/null 2>&1; then
            echo "ERROR: el archivo .env está versionado"; exit 1
          fi
          if grep -nE '^[[:space:]]*[A-Z_]*(PASSWORD|SECRET|TOKEN)[A-Z_]*:[[:space:]]*[^[:space:]$]' docker-compose.yml; then
            echo "ERROR: docker-compose.yml tiene una contraseña escrita directamente"; exit 1
          fi
          echo "OK: .env no está versionado y docker-compose.yml toma las contraseñas de variables del .env"
        '''
      }
    }

    stage('Pruebas unitarias y cobertura') {
      agent {
        docker {
          image 'node:20-alpine'
          reuseNode true
        }
      }
      environment {
        npm_config_cache = "${WORKSPACE}/.npm"
      }
      steps {
        dir('app') {
          sh 'node --version && npm --version'
          sh 'npm ci'
          sh 'npm audit --omit=dev --audit-level=high'
          sh 'npm run test:coverage'
        }
      }
      post {
        success {
          // El reporte lcov queda adjunto al build (qué parte del código ejecutan las pruebas)
          archiveArtifacts artifacts: 'app/coverage/lcov.info', fingerprint: true
        }
      }
    }

    stage('Preparar .env desde credenciales') {
      steps {
        // El .env se toma de la credencial "Secret file" de Jenkins; nunca del repositorio
        withCredentials([file(credentialsId: 'gestor-tareas-env', variable: 'ENV_FILE')]) {
          sh 'cp "$ENV_FILE" .env && chmod 600 .env'
        }
      }
    }

    stage('Validar docker-compose.yml') {
      steps {
        sh 'docker compose config --quiet && echo "docker-compose.yml válido"'
      }
    }

    stage('Construir imágenes app y db') {
      steps {
        // Se construyen las imágenes de los DOS servicios (app/Dockerfile y db/Dockerfile)
        sh 'docker compose build --pull'
        sh '''
          docker image ls --filter "reference=gestor-tareas-*:${IMAGE_TAG}" \
            --format "table {{.Repository}}\\t{{.Tag}}\\t{{.ID}}\\t{{.Size}}"
          for img in gestor-tareas-app gestor-tareas-db; do
            echo "$img:${IMAGE_TAG} -> revision $(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' $img:${IMAGE_TAG})"
          done
        '''
      }
    }

    stage('Levantar contenedores') {
      steps {
        sh 'docker compose up -d --no-build --wait --wait-timeout 120'
        sh 'docker compose ps'
      }
    }

    stage('Inspeccionar red') {
      steps {
        // Evidencia de que app y db están en la misma red interna red_tareas
        sh 'docker network inspect red_tareas'
      }
    }

    stage('Prueba de comunicación') {
      steps {
        sh 'bash scripts/prueba-comunicacion.sh'
      }
    }
  }

  post {
    failure {
      sh 'if [ -f .env ]; then docker compose logs --no-color; fi'
    }
    success {
      echo "Pipeline completado: imágenes app y db :${env.IMAGE_TAG} construidas y contenedores comunicados correctamente."
    }
    cleanup {
      // Se ejecuta al final, después de failure/success: apaga todo y borra el .env del workspace.
      // Las imágenes etiquetadas se conservan en el motor dind como historial de builds.
      sh 'if [ -f .env ]; then docker compose down -v --remove-orphans; fi'
      sh 'rm -f .env'
    }
  }
}
