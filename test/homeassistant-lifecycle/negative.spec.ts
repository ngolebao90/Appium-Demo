import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { driver, expect } from '@wdio/globals';
import {
  AppState,
  appId,
  ensureUninstalled,
  expectRejection,
  goodAppPath,
  makeGarbageFile,
  makeTempDir,
  makeTruncatedCopy,
} from './helpers';

/**
 * Các trường hợp lỗi (negative) khi cài / gỡ / mở Home Assistant.
 * Mọi case đều kiểm tra thêm: sau khi thất bại, trạng thái máy ảo không bị thay đổi.
 */
describe('Home Assistant install / uninstall negative cases @lifecycle @negative', function () {
  this.timeout(300_000);

  let id: string;
  let goodPath: string;
  let tempDir: string;

  before(async () => {
    id = appId();
    goodPath = goodAppPath();
    tempDir = makeTempDir();
    await ensureUninstalled(id);
  });

  after(async () => {
    await ensureUninstalled(id);
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    // Mỗi case bắt đầu từ trạng thái "chưa cài", trừ case nào tự cài.
    await ensureUninstalled(id);
  });

  describe('cài đặt', () => {
    it('đường dẫn không tồn tại bị từ chối', async () => {
      const missing = path.join(tempDir, 'khong-ton-tai', driver.isAndroid ? 'x.apk' : 'X.app');

      await expectRejection(() => driver.installApp(missing), 'cài từ đường dẫn không tồn tại');

      expect(await driver.isAppInstalled(id)).toBe(false);
    });

    it('file rác đuôi đúng định dạng bị từ chối', async () => {
      // Android: .apk giả. iOS: .zip giả (không phải gói .app).
      const garbage = makeGarbageFile(tempDir, driver.isAndroid ? 'garbage.apk' : 'garbage.zip');

      await expectRejection(() => driver.installApp(garbage), 'cài file rác');

      expect(await driver.isAppInstalled(id)).toBe(false);
    });

    it('file rỗng bị từ chối', async () => {
      const empty = path.join(tempDir, driver.isAndroid ? 'empty.apk' : 'empty.zip');
      writeFileSync(empty, '');

      await expectRejection(() => driver.installApp(empty), 'cài file rỗng');

      expect(await driver.isAppInstalled(id)).toBe(false);
    });

    it('file app bị cắt cụt (tải dở) bị từ chối', async function () {
      // Với iOS, goodPath là thư mục .app: không cắt cụt được, nên bỏ qua.
      if (!driver.isAndroid) return this.skip();

      const truncated = makeTruncatedCopy(goodPath, tempDir, 'truncated.apk');

      await expectRejection(() => driver.installApp(truncated), 'cài APK bị cắt cụt');

      expect(await driver.isAppInstalled(id)).toBe(false);
    });

    it('một lần cài lỗi không ảnh hưởng đến lần cài đúng ngay sau đó', async () => {
      const garbage = makeGarbageFile(tempDir, driver.isAndroid ? 'garbage2.apk' : 'garbage2.zip');
      await expectRejection(() => driver.installApp(garbage), 'cài file rác');

      await driver.installApp(goodPath);

      expect(await driver.isAppInstalled(id)).toBe(true);
    });

    it('cài lỗi khi app đã có sẵn: app cũ vẫn còn nguyên', async () => {
      await driver.installApp(goodPath);
      const garbage = makeGarbageFile(tempDir, driver.isAndroid ? 'garbage3.apk' : 'garbage3.zip');

      await expectRejection(
        () => driver.installApp(garbage, driver.isAndroid ? { replace: true } : undefined),
        'cài đè bằng file rác',
      );

      expect(await driver.isAppInstalled(id)).toBe(true);
    });
  });

  describe('gỡ cài đặt', () => {
    it('gỡ app chưa cài không làm hỏng gì', async () => {
      expect(await driver.isAppInstalled(id)).toBe(false);

      // Tùy driver: trả về false hoặc ném lỗi. Cả hai đều chấp nhận, miễn không đổi trạng thái.
      const removed = await driver.removeApp(id).catch(() => false);

      if (driver.isAndroid) expect(removed).toBeFalsy(); // iOS luôn trả true
      expect(await driver.isAppInstalled(id)).toBe(false);
    });

    it('gỡ hai lần liên tiếp: lần hai không thành công nhưng không làm hỏng gì', async () => {
      await driver.installApp(goodPath);

      await driver.removeApp(id);
      const second = await driver.removeApp(id).catch(() => false);

      if (driver.isAndroid) expect(second).toBeFalsy(); // iOS luôn trả true
      expect(await driver.isAppInstalled(id)).toBe(false);
    });

    it('gỡ app có bundle id sai không ảnh hưởng đến Home Assistant', async () => {
      await driver.installApp(goodPath);

      const removed = await driver.removeApp('com.khong.ton.tai.xyz').catch(() => false);

      if (driver.isAndroid) expect(removed).toBeFalsy(); // iOS luôn trả true
      expect(await driver.isAppInstalled(id)).toBe(true);
    });
  });

  describe('thao tác trên app chưa cài', () => {
    it('isAppInstalled trả về false', async () => {
      expect(await driver.isAppInstalled(id)).toBe(false);
    });

    it('queryAppState báo NOT_INSTALLED', async function () {
      if (!driver.isAndroid) return this.skip(); // iOS luôn trả 1 cho app không tồn tại
      expect(await driver.queryAppState(id)).toBe(AppState.NOT_INSTALLED);
    });

    it('mở (activateApp) app chưa cài bị từ chối', async () => {
      await expectRejection(() => driver.activateApp(id), 'mở app chưa cài');

      expect(await driver.isAppInstalled(id)).toBe(false);
    });

    it('đóng (terminateApp) app chưa cài không làm app xuất hiện', async () => {
      // Có thể trả về false hoặc ném lỗi; không được tạo ra app.
      await driver.terminateApp(id).catch(() => false);

      expect(await driver.isAppInstalled(id)).toBe(false);
    });
  });
});
