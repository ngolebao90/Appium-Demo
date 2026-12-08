import { driver } from '@wdio/globals';
import { homeAssistant } from '../../config/env';
import { dumpScreen } from '../../src/helpers/discovery';

/** Bước khảo sát: mở app, lưu màn hình đầu để lấy id/text thật. Chưa kiểm tra gì. */
describe('Home Assistant discovery', () => {
  it('captures the first screen', async () => {
    await driver.pause(5_000);
    await dumpScreen('01-launch');

    const url = driver.isAndroid ? homeAssistant.androidServerUrl : homeAssistant.iosServerUrl;
    console.log(`Server URL to type in the app: ${url}`);
  });
});
