import { driver, expect } from '@wdio/globals';
import { homeAssistant } from '../../config/env';
import {
  AppState,
  appId,
  ensureUninstalled,
  expectRejection,
  getAndroidVersion,
  waitForState,
} from './helpers';

/**
 * Update (nâng cấp) Home Assistant: cài bản cũ, rồi cài đè bản mới.
 *
 * Chỉ chạy trên Android, vì cần hai bản APK khác version:
 *   - apps/homeassistant.apk      : bản mới (npm run ha:android:download)
 *   - apps/homeassistant-old.apk  : bản cũ  (npm run ha:android:download:old)
 * Thiếu bản cũ thì spec tự bỏ qua (skip), không báo lỗi.
 * iOS: không có sẵn bản build cũ để so sánh, nên bỏ qua.
 */
describe('Home Assistant update @lifecycle', function () {
  this.timeout(300_000);

  let id: string;
  let newApk: string;
  let oldApk: string;

  before(async function () {
    if (!driver.isAndroid) return this.skip();
    const old = homeAssistant.android.apkOld;
    if (!old) return this.skip();

    id = appId();
    newApk = homeAssistant.android.apkRequired;
    oldApk = old;
    await ensureUninstalled(id);
  });

  after(async () => {
    if (driver.isAndroid) await ensureUninstalled();
  });

  it('hai file APK có version khác nhau (bản cũ < bản mới)', async () => {
    await driver.installApp(oldApk);
    const oldVersion = await getAndroidVersion(id);

    await driver.installApp(newApk, { replace: true });
    const newVersion = await getAndroidVersion(id);

    expect(newVersion.code).toBeGreaterThan(oldVersion.code);
    await ensureUninstalled(id);
  });

  it('cài bản cũ thành công và ghi nhận đúng versionCode', async () => {
    await driver.installApp(oldApk);

    expect(await driver.isAppInstalled(id)).toBe(true);
    const { code } = await getAndroidVersion(id);
    expect(code).toBeGreaterThan(0);
  });

  it('nâng cấp lên bản mới: version tăng và app vẫn còn được cài', async () => {
    const before = await getAndroidVersion(id);

    await driver.installApp(newApk, { replace: true });

    const after = await getAndroidVersion(id);
    expect(after.code).toBeGreaterThan(before.code);
    expect(await driver.isAppInstalled(id)).toBe(true);
  });

  it('mở được app sau khi nâng cấp', async () => {
    await driver.activateApp(id);

    await waitForState(id, AppState.RUNNING_IN_FOREGROUND, `${id} không mở được sau khi nâng cấp`);
  });

  it('nâng cấp khi app đang chạy vẫn thành công', async () => {
    await driver.activateApp(id);
    const before = await getAndroidVersion(id);

    await driver.installApp(newApk, { replace: true });

    expect((await getAndroidVersion(id)).code).toBe(before.code);
    expect(await driver.isAppInstalled(id)).toBe(true);
  });

  it('[negative] hạ cấp (cài bản cũ đè bản mới) bị từ chối và giữ nguyên bản mới', async () => {
    const before = await getAndroidVersion(id);

    // Android không cho downgrade bản release: INSTALL_FAILED_VERSION_DOWNGRADE.
    await expectRejection(() => driver.installApp(oldApk, { replace: true }), 'hạ cấp');

    expect((await getAndroidVersion(id)).code).toBe(before.code);
    expect(await driver.isAppInstalled(id)).toBe(true);
  });

  it('[negative] cài đè khi không truyền replace: không làm mất app đang có', async () => {
    const before = await getAndroidVersion(id);

    // Có thể thành công hoặc bị từ chối tùy driver, nhưng app phải còn và version không giảm.
    await driver.installApp(newApk, { replace: false }).catch(() => undefined);

    expect(await driver.isAppInstalled(id)).toBe(true);
    expect((await getAndroidVersion(id)).code).toBeGreaterThanOrEqual(before.code);
  });

  it('gỡ cài đặt sau khi nâng cấp thành công', async () => {
    await driver.removeApp(id);

    expect(await driver.isAppInstalled(id)).toBe(false);
  });
});
