
pipeline {
    agent any

    environment {
        PATH = "/opt/homebrew/bin:/opt/homebrew/sbin:${env.PATH}"
    }

    parameters {
        choice(
            name: 'PLATFORM',
            choices: ['ios', 'android'],
            description: 'Select mobile platform'
        )

        choice(
            name: 'SUITE',
            choices: ['discover', 'lifecycle'],
            description: 'Select test suite'
        )
    }

    stages {

        stage('Checkout') {
            steps {
                echo 'Checking out Appium project from GitHub'
                checkout scm
            }
        }

        stage('Check Environment') {
            steps {
                sh '''
                    echo "===== Node.js ====="
                    node -v

                    echo "===== NPM ====="
                    npm -v

                    echo "===== Appium ====="
                    npx appium -v
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Check Mobile Environment') {
            steps {
                script {
                    if (params.PLATFORM == 'ios') {
                        sh '''
                            xcodebuild -version
                            xcrun simctl list devices booted
                        '''
                    } else {
                        sh '''
                            adb devices
                        '''
                    }
                }
            }
        }

        stage('Check Appium Driver') {
            steps {
                sh 'npx appium driver list --installed'
            }
        }

        stage('Run Appium Tests') {
            steps {
                sh "npm run ha:${params.SUITE}:${params.PLATFORM}"
            }
        }
    }

    post {
        always {
            script {
                def hasResults = sh(
                    script: "find allure-results -type f -name '*-result.json' 2>/dev/null | grep -q .",
                    returnStatus: true
                ) == 0

                if (hasResults) {
                    allure([
                        includeProperties: false,
                        results: [[path: 'allure-results']]
                    ])
                } else {
                    echo 'No Allure test results found.'
                }
            }

            archiveArtifacts(
                artifacts: 'allure-results/**',
                allowEmptyArchive: true
            )
        }

        success {
            echo 'Appium Automation Pipeline completed successfully!'
        }

        failure {
            echo 'Appium Automation Pipeline failed. Please check Console Output.'
        }
    }
}
