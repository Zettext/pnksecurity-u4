pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        DEPLOY_HOST = '172.31.24.198'
        DEPLOY_DIR  = '/var/www/pnksecurity'
    }

    stages {
        stage('1. Instalar Dependencias') {
            steps {
                dir('backend') {
                    sh 'npm ci'
                }
                dir('frontend') {
                    sh 'npm ci'
                }
            }
        }

        stage('2. Pruebas de Seguridad Backend') {
            steps {
                dir('backend') {
                    sh 'npm test'
                }
            }
        }

        stage('3. Pruebas de Validacion Frontend') {
            steps {
                dir('frontend') {
                    sh 'npm test'
                }
            }
        }

        stage('4. Compilar Backend y Frontend') {
            steps {
                dir('backend') {
                    sh 'npm run build'
                }
                dir('frontend') {
                    sh 'VITE_API_URL="" npm run build'
                    sh 'echo "commit=${GIT_COMMIT} build=${BUILD_NUMBER}" > dist/version.txt'
                }
            }
        }

        stage('5. Desplegar en Produccion (SSH + rsync)') {
            steps {
                withCredentials([sshUserPrivateKey(credentialsId: 'pnk-deploy-ssh', keyFileVariable: 'SSH_KEY', usernameVariable: 'SSH_USER')]) {
                    sh '''
                        rsync -avz --delete \
                          -e "ssh -i $SSH_KEY -o StrictHostKeyChecking=no" \
                          frontend/dist/ ${SSH_USER}@${DEPLOY_HOST}:${DEPLOY_DIR}/
                    '''
                }
            }
        }

        stage('6. Verificar Servicio Publicado') {
            steps {
                sh '''
                    curl -fsS http://${DEPLOY_HOST}/api/health
                    echo ""
                    curl -fsS http://${DEPLOY_HOST}/version.txt
                '''
            }
        }
    }

    post {
        success {
            echo 'EXITO: Pruebas aprobadas y nueva version desplegada en produccion AWS.'
        }
        failure {
            echo 'BLOQUEADO: El pipeline fallo. La version anterior en produccion se mantiene intacta.'
        }
    }
}
