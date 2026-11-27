pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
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
                    sh 'npm run build'
                }
            }
        }

        stage('5. Artefactos Listos para Despliegue') {
            steps {
                echo 'Pipeline validado: todas las pruebas y compilaciones pasaron correctamente.'
                archiveArtifacts artifacts: 'backend/dist/**, frontend/dist/**', fingerprint: true
            }
        }
    }

    post {
        success {
            echo 'EXITO: Build validado y listo para despliegue seguro en AWS.'
        }
        failure {
            echo 'BLOQUEADO: El pipeline fallo en pruebas o compilacion. Publicacion cancelada.'
        }
    }
}
