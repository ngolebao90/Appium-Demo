import { ios, homeAssistant } from './env';
import { sharedConfig } from './wdio.shared.conf';

const APPIUM_PORT = 4723;

export const config: WebdriverIO.Config = {
  ...sharedConfig,
  specs: ['../test/homeassistant/**/*.spec.ts'],

  port: APPIUM_PORT,
  services: [['appium', { args: { address: '127.0.0.1', port: APPIUM_PORT } }]],

  capabilities: [
    {
      platformName: 'iOS',
      'appium:automationName': 'XCUITest',
      'appium:deviceName': ios.deviceName,
      'appium:platformVersion': ios.platformVersion,
      'appium:app': homeAssistant.ios.app,
      'appium:connectHardwareKeyboard': true,
      'appium:autoAcceptAlerts': false,
      'appium:wdaLaunchTimeout': 240_000,
      'appium:newCommandTimeout': 240,
    },
  ],
};
