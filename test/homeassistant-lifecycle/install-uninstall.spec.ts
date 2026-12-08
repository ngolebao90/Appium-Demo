import { driver, expect } from '@wdio/globals';
import { AppState, appId, ensureUninstalled, goodAppPath, waitForState } from './helpers';

/**
 * Vòng đời cài đặt Home Assistant Companion (Android + iOS dùng chung một spec).
 * Không cần server Home Assistant / Docker.
 *
 * Chạy: npm run ha:lifecycle:android  |  npm run ha:lifecycle:ios
 */
describe('Home Assistant install / uninstall @lifecycle', function () {
  this.timeout(300_000);

  let id: string;
  let appPath: string;

  before(async () => {
    id = appId();
    appPath = goodAppPath();
    await ensureUninstalled(id);
  });

  after(async () => {
    await ensureUninstalled(id);
  });

  it('app chưa được cài trước khi bắt đầu', async () => {
    expect(await driver.isAppInstalled(id)).toBe(false);
    expect(await driver.queryAppState(id)).toBe(AppState.NOT_INSTALLED);
  });

  it('cài đặt thành công', async () => {
    await driver.installApp(appPath);

    expect(await driver.isAppInstalled(id)).toBe(true);
    expect(await driver.queryAppState(id)).toBe(AppState.NOT_RUNNING);
  });

  it('mở được app sau khi cài', async () => {
    await driver.activateApp(id);

    await waitForState(id, AppState.RUNNING_IN_FOREGROUND, `${id} không lên foreground`);
  });

  it('đóng app nhưng app vẫn còn được cài', async () => {
    await driver.terminateApp(id);

    await waitForState(id, AppState.NOT_RUNNING, `${id} chưa dừng hẳn`);
    expect(await driver.isAppInstalled(id)).toBe(true);
  });

  it('cài lại cùng một bản khi app đã có không làm hỏng app', async () => {
    // Android cần replace: true; iOS simulator tự ghi đè.
    await driver.installApp(appPath, driver.isAndroid ? { replace: true } : undefined);

    expect(await driver.isAppInstalled(id)).toBe(true);

    await driver.activateApp(id);
    await waitForState(id, AppState.RUNNING_IN_FOREGROUND, `${id} không mở được sau khi cài lại`);
  });

  it('gỡ cài đặt thành công', async () => {
    await driver.removeApp(id);

    expect(await driver.isAppInstalled(id)).toBe(false);
    expect(await driver.queryAppState(id)).toBe(AppState.NOT_INSTALLED);
  });

  it('cài lại sau khi gỡ vẫn được', async () => {
    await driver.installApp(appPath);

    expect(await driver.isAppInstalled(id)).toBe(true);
  });
});
