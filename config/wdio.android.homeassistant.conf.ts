import { android, homeAssistant } from './env';
import { sharedConfig } from './wdio.shared.conf';

const APPIUM_PORT = 4723;
const apk = homeAssistant.android.apk;

export const config: WebdriverIO.Config = {
  ...sharedConfig,
  specs: ['../test/homeassistant/**/*.spec.ts'],

  port: APPIUM_PORT,
  services: [['appium', { args: { address: '127.0.0.1', port: APPIUM_PORT } }]],

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': android.deviceName,
      ...(android.avd ? { 'appium:avd': android.avd } : {}),
      'appium:avdLaunchTimeout': 180_000,
      'appium:avdReadyTimeout': 180_000,
      ...(apk ? { 'appium:app': apk } : { 'appium:appPackage': homeAssistant.android.id }),
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 240,
    },
  ],
};
