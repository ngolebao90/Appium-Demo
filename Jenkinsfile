pipeline {
    agent any

    options {
        // Không bao giờ treo vô hạn: build iOS lần đầu có thể lâu, nên để 90 phút.
        timeout(time: 90, unit: 'MINUTES')
        // Chỉ có một emulator/simulator và một cổng Appium (4723), không chạy song song hai build.
        disableConcurrentBuilds()
    }

    environment {
        ANDROID_HOME = "/Users/beheo/Library/Android/sdk"
        ANDROID_SDK_ROOT = "/Users/beheo/Library/Android/sdk"
        ANDROID_AVD = "Pixel_9_Pro"
        JAVA_HOME = "/Applications/Android Studio.app/Contents/jbr/Contents/Home"

        // File .env không nằm trong git nên Jenkins không có nó: đặt biến ở đây.
        // Sửa cho khớp: xcrun simctl list devices available
        IOS_DEVICE_NAME = "iPhone 17"
        IOS_PLATFORM_VERSION = "27.2"
        HA_IOS_ID = "io.robbie.HomeAssistant.dev"

        PATH = "/opt/homebrew/bin:/opt/homebrew/sbin:/Users/beheo/Library/Android/sdk/platform-tools:/Users/beheo/Library/Android/sdk/emulator:${env.PATH}"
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
                            # Build mất rất lâu: bỏ qua nếu workspace đã có bản build.
                            # Muốn build lại thì xóa thư mục apps/HomeAssistant.app trong workspace.
                            if [ ! -d apps/HomeAssistant.app ]; then
                                npm run ha:ios:build
                            else
                                echo "apps/HomeAssistant.app đã có, bỏ qua bước build"
                            fi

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

                            echo "===== Find Simulator: $IOS_DEVICE_NAME (iOS $IOS_PLATFORM_VERSION) ====="

                            SIMULATOR_UDID=$(xcrun simctl list devices available -j | python3 -c '
import json
import os
import sys

name = os.environ.get("IOS_DEVICE_NAME", "iPhone 17")
version = os.environ.get("IOS_PLATFORM_VERSION", "").replace(".", "-")

for runtime, devices in json.load(sys.stdin)["devices"].items():
    if version and not runtime.endswith("iOS-" + version):
        continue
    for device in devices:
        if device["isAvailable"] and device["name"] == name:
            print(device["udid"])
            sys.exit(0)

sys.exit("Simulator %s (iOS %s) not found." % (name, version))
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
                        // Trước đây dùng "adb wait-for-device" mà không ai bật emulator nên treo vô hạn.
                        // Giờ: bật AVD nếu chưa có máy nào, đợi tối đa 10 phút cho tới khi boot xong.
                        timeout(time: 10, unit: 'MINUTES') {
                            sh '''
                                echo "===== Android Environment ====="

                                adb version
                                adb start-server
                                adb devices

                                if ! adb devices | grep -q "emulator-.*device$"; then
                                    echo "Chưa có máy ảo nào chạy, bật AVD: $ANDROID_AVD"
                                    JENKINS_NODE_COOKIE=dontKillMe nohup emulator -avd "$ANDROID_AVD" \
                                        -no-snapshot -no-audio -no-boot-anim > emulator.log 2>&1 &
                                fi

                                adb wait-for-device

                                echo "===== Wait for Android boot ====="
                                until [ "$(adb shell getprop sys.boot_completed | tr -d '\\r')" = "1" ]; do
                                    sleep 5
                                done

                                adb devices
                            '''
                        }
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

                    rm -rf allure-results artifacts
                    mkdir -p allure-results
                '''
            }
        }

        stage('Run Appium Tests') {
            steps {
                timeout(time: 40, unit: 'MINUTES') {
                    sh "npm run ha:${params.SUITE}:${params.PLATFORM}"
                }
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

            // Ảnh chụp + page source khi test fail (artifacts/), log emulator, và kết quả Allure.
            archiveArtifacts(
                artifacts: 'allure-results/**, artifacts/**, logs/**, emulator.log',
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