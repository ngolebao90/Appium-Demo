import { ios } from './env';
import { sharedConfig } from './wdio.shared.conf';

const APPIUM_PORT = 4723;

// iOS simulators only run on macOS with Xcode installed.
export const config: WebdriverIO.Config = {
  ...sharedConfig,
  specs: ['../test/specs/**/*.spec.ts'],

  port: APPIUM_PORT,
  services: [['appium', { args: { address: '127.0.0.1', port: APPIUM_PORT } }]],

  capabilities: [
    {
      platformName: 'iOS',
      'appium:automationName': 'XCUITest',
      'appium:deviceName': ios.deviceName,
      'appium:platformVersion': ios.platformVersion,
      'appium:connectHardwareKeyboard': true,
      'appium:app': ios.app,
      'appium:wdaLaunchTimeout': 240_000,
      'appium:newCommandTimeout': 240,
    },
  ],
};
