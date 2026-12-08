import { android } from './env';
import { sharedConfig } from './wdio.shared.conf';

const APPIUM_PORT = 4723;

/**
 * Test install / uninstall: KHÔNG đặt `appium:app` hay `appium:appPackage`,
 * vì Appium sẽ tự cài app khi mở session. Việc cài/gỡ do spec tự gọi.
 */
export const config: WebdriverIO.Config = {
  ...sharedConfig,
  specs: ['../test/homeassistant-lifecycle/**/*.spec.ts'],

  port: APPIUM_PORT,
  // allowInsecure: cho phép `mobile: shell` để đọc versionCode (spec update).
  services: [
    [
      'appium',
      {
        args: {
          address: '127.0.0.1',
          port: APPIUM_PORT,
          allowInsecure: 'uiautomator2:adb_shell',
        },
      },
    ],
  ],

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': android.deviceName,
      ...(android.avd ? { 'appium:avd': android.avd } : {}),
      'appium:avdLaunchTimeout': 180_000,
      'appium:avdReadyTimeout': 180_000,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 240,
    },
  ],
};
