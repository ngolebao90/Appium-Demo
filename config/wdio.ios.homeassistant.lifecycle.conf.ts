import { ios } from './env';
import { sharedConfig } from './wdio.shared.conf';

const APPIUM_PORT = 4723;

/**
 * Danh sách simulator, ngăn cách bằng dấu phẩy (IOS_DEVICE_NAMES trong .env).
 * Không đặt thì dùng IOS_DEVICE_NAME như trước. Mỗi thiết bị chạy lần lượt (maxInstances = 1).
 */
const deviceNames = (process.env.IOS_DEVICE_NAMES ?? ios.deviceName)
  .split(',')
  .map((name) => name.trim())
  .filter(Boolean);

/**
 * Test install / uninstall: KHÔNG đặt `appium:app` hay `appium:bundleId`,
 * session mở ở màn hình Home của simulator, spec tự cài/gỡ app.
 */
export const config: WebdriverIO.Config = {
  ...sharedConfig,
  specs: ['../test/homeassistant-lifecycle/**/*.spec.ts'],

  port: APPIUM_PORT,
  services: [['appium', { args: { address: '127.0.0.1', port: APPIUM_PORT } }]],

  capabilities: deviceNames.map((deviceName, index) => ({
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:deviceName': deviceName,
    'appium:platformVersion': ios.platformVersion,
    // Mỗi simulator một cổng WebDriverAgent riêng để không đụng nhau.
    'appium:wdaLocalPort': 8100 + index,
    'appium:connectHardwareKeyboard': true,
    'appium:autoAcceptAlerts': false,
    'appium:wdaLaunchTimeout': 240_000,
    'appium:newCommandTimeout': 240,
  })),
};
