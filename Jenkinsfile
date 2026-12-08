
pipeline {
    agent any

    environment {
        PATH = "/opt/homebrew/bin:/opt/homebrew/sbin:${env.PATH}"

        ANDROID_HOME = "/Users/beheo/Library/Android/sdk"
        ANDROID_SDK_ROOT = "/Users/beheo/Library/Android/sdk"

        PATH = "/opt/homebrew/bin:/opt/homebrew/sbin:/Users/beheo/Library/Android/sdk/platform-tools:/Users/beheo/Library/Android/sdk/emulator:${env.PATH}"
    }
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

        stage('Prepare Mobile App') {
            steps {
                script {
                    if (params.PLATFORM == 'ios') {
                        sh '''
                            echo "===== Build iOS Application ====="

                            chmod +x scripts/build-homeassistant-ios.sh
                            npm run ha:ios:build

                            echo "===== Verify iOS Application ====="

                            test -d apps/HomeAssistant.app

                            /usr/libexec/PlistBuddy \
                                -c 'Print :CFBundleIdentifier' \
                                apps/HomeAssistant.app/Info.plist
                        '''
                    } else {
                        sh '''
                            echo "===== Download Android Application ====="

                            npm run ha:android:download

                            echo "===== Verify Android APK ====="

                            find apps -maxdepth 2 -name '*.apk' -print
                        '''
                    }
                }
            }
        }

        stage('Check Mobile Environment') {
            steps {
                script {
                    if (params.PLATFORM == 'ios') {
                        sh '''
                            echo "===== Xcode Version ====="
                            xcodebuild -version

                            echo "===== Find iPhone Simulator ====="

                            SIMULATOR_UDID=$(xcrun simctl list devices available -j | python3 -c '
import json
import sys

data = json.load(sys.stdin)

for runtime, devices in data["devices"].items():
    for device in devices:
        if device["isAvailable"] and device["name"].startswith("iPhone"):
            print(device["udid"])
            sys.exit(0)

sys.exit("No available iPhone Simulator found.")
')

                            echo "Selected Simulator: $SIMULATOR_UDID"

                            echo "===== Boot Simulator ====="

                            xcrun simctl boot "$SIMULATOR_UDID" || true

                            echo "===== Wait for Simulator ====="

                            xcrun simctl bootstatus "$SIMULATOR_UDID" -b

                            echo "===== Verify Booted Simulator ====="

                            xcrun simctl list devices booted
                        '''
                    } else {
                        sh '''
                            echo "===== Android Environment ====="

                            adb version
                            adb devices
                            adb wait-for-device
                        '''
                    }
                }
            }
        }

        stage('Check Appium Driver') {
            steps {
                sh '''
                    echo "===== Installed Appium Drivers ====="
                    npx appium driver list --installed
                '''
            }
        }

        stage('Clean Allure Results') {
            steps {
                sh '''
                    echo "===== Clean Previous Allure Results ====="

                    rm -rf allure-results
                    mkdir -p allure-results
                '''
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
