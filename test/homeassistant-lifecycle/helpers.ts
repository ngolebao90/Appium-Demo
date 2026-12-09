import { copyFileSync, mkdtempSync, openSync, readSync, closeSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { driver, expect } from '@wdio/globals';
import { homeAssistant } from '../../config/env';

/** Giá trị trả về của driver.queryAppState(). */
export const AppState = {
  NOT_INSTALLED: 0,
  NOT_RUNNING: 1,
  RUNNING_IN_BACKGROUND_SUSPENDED: 2,
  RUNNING_IN_BACKGROUND: 3,
  RUNNING_IN_FOREGROUND: 4,
} as const;

export const platform = (): 'android' | 'ios' => (driver.isAndroid ? 'android' : 'ios');

export const appId = (): string => homeAssistant[platform()].id;

/** File app "tốt" của nền tảng hiện tại (lazy: chỉ báo thiếu file khi thật sự dùng). */
export const goodAppPath = (): string =>
  driver.isAndroid ? homeAssistant.android.apkRequired : homeAssistant.ios.app;

/** Gỡ app nếu đang có. Dùng ở before/after để mỗi spec bắt đầu từ trạng thái sạch. */
/** Android báo 0 (NOT_INSTALLED); iOS simulator luôn báo 1 (NOT_RUNNING) dù app không tồn tại. */
export async function expectNotInstalled(id = appId()): Promise<void> {
  expect(await driver.isAppInstalled(id)).toBe(false);
  if (driver.isAndroid) expect(await driver.queryAppState(id)).toBe(AppState.NOT_INSTALLED);
}

export async function ensureUninstalled(id = appId()): Promise<void> {
  if (await driver.isAppInstalled(id)) {
    await driver.removeApp(id);
  }
}

export async function waitForState(id: string, expected: number, message: string): Promise<void> {
  await driver.waitUntil(async () => (await driver.queryAppState(id)) === expected, {
    timeout: 30_000,
    interval: 1_000,
    timeoutMsg: message,
  });
}

/**
 * Android: đọc versionCode/versionName đang cài bằng `dumpsys package`.
 * Cần Appium chạy với `--allow-insecure uiautomator2:adb_shell` (đã đặt trong config lifecycle Android).
 */
export async function getAndroidVersion(id = appId()): Promise<{ code: number; name: string }> {
  const out = String(
    await driver.execute('mobile: shell', { command: 'dumpsys', args: ['package', id] }),
  );
  const code = /versionCode=(\d+)/.exec(out)?.[1];
  const name = /versionName=(\S+)/.exec(out)?.[1];
  if (!code) throw new Error(`Không đọc được versionCode của ${id} từ dumpsys:\n${out.slice(0, 500)}`);
  return { code: Number(code), name: name ?? '' };
}

/** Chạy một thao tác dự kiến thất bại; trả về lỗi, hoặc ném lỗi nếu thao tác lại thành công. */
export async function expectRejection(action: () => Promise<unknown>, what: string): Promise<Error> {
  try {
    await action();
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
  throw new Error(`${what}: mong đợi bị từ chối nhưng thao tác lại thành công`);
}

/** Thư mục tạm riêng cho file giả, tự nằm ngoài project. */
export const makeTempDir = (): string => mkdtempSync(path.join(os.tmpdir(), 'ha-lifecycle-'));

/** Tạo file có đuôi .apk nhưng nội dung là rác (không phải APK thật). */
export function makeGarbageFile(dir: string, fileName: string): string {
  const file = path.join(dir, fileName);
  writeFileSync(file, 'this is not a real application package');
  return file;
}

/** Tạo bản APK bị cắt cụt: chép `bytes` byte đầu của file thật. */
export function makeTruncatedCopy(source: string, dir: string, fileName: string, bytes = 100_000): string {
  const file = path.join(dir, fileName);
  const fd = openSync(source, 'r');
  try {
    const buffer = Buffer.alloc(bytes);
    const read = readSync(fd, buffer, 0, bytes, 0);
    writeFileSync(file, buffer.subarray(0, read));
  } finally {
    closeSync(fd);
  }
  return file;
}

/** Chép file sang tên khác (dùng khi cần cùng nội dung nhưng sai đuôi). */
export function copyAs(source: string, dir: string, fileName: string): string {
  const file = path.join(dir, fileName);
  copyFileSync(source, file);
  return file;
}
