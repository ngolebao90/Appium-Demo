import { existsSync } from 'node:fs';
import path from 'node:path';

/** Project root (the folder that contains package.json). */
export const ROOT = path.resolve(import.meta.dirname, '..');

// Load .env if present (built into Node 22, no dotenv needed).
const envFile = path.join(ROOT, '.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const str = (key: string, fallback: string): string => process.env[key]?.trim() || fallback;
const optional = (key: string): string | undefined => process.env[key]?.trim() || undefined;

/**
 * Resolve an app path and fail early with a helpful message.
 * Evaluated lazily so an Android run does not require the iOS app (and vice versa).
 */
function appPath(envKey: string, defaultFile: string): string {
  const resolved = path.resolve(ROOT, str(envKey, path.join('apps', defaultFile)));
  if (!existsSync(resolved)) {
    throw new Error(
      `App file not found: ${resolved}\n` +
        `  -> run "npm run apps:download", or set ${envKey} in your .env file.`,
    );
  }
  return resolved;
}

export const android = {
  deviceName: str('ANDROID_DEVICE_NAME', 'Android Emulator'),
  avd: optional('ANDROID_AVD'),
  get app(): string {
    return appPath('ANDROID_APP', 'native-demo-app.apk');
  },
};

export const ios = {
  deviceName: str('IOS_DEVICE_NAME', 'iPhone 17'),
  platformVersion: str('IOS_PLATFORM_VERSION', '27.1'),
  deviceNameDual: str('IOS_DEVICE_NAME_DUAL', 'iPhone Dual'),
  platformVersionDual: str('IOS_PLATFORM_VERSION_DUAL', '27.2'),
  get app(): string {
    return appPath('IOS_APP', 'native-demo-app-ios-simulator.zip');
  },
};

/**
 * Firefox, used by the install / uninstall lifecycle tests.
 * Android: an .apk file. iOS: a simulator build (.app folder or .zip), which you must build yourself.
 */
export const firefox = {
  android: {
    id: str('FIREFOX_ANDROID_ID', 'org.mozilla.firefox'),
    get app(): string {
      return appPath('FIREFOX_ANDROID_APK', 'firefox.apk');
    },
  },
  ios: {
    // "Fennec" is the scheme used for local builds. Verify yours (see docs/FIREFOX.md).
    id: str('FIREFOX_IOS_ID', 'org.mozilla.ios.Fennec'),
    get app(): string {
      return appPath('FIREFOX_IOS_APP', 'Firefox-iOS.app');
    },
  },
};

/** Nextcloud: server cục bộ + app. Địa chỉ server khác nhau theo nền tảng. */
export const nextcloud = {
  user: str('NEXTCLOUD_USER', 'admin'),
  password: str('NEXTCLOUD_PASSWORD', 'Test-Password-123'),
  // Android emulator thấy máy Mac qua 10.0.2.2; iOS simulator dùng chung mạng với Mac.
  androidServerUrl: str('NEXTCLOUD_URL_ANDROID', 'http://10.0.2.2:8080'),
  iosServerUrl: str('NEXTCLOUD_URL_IOS', 'http://localhost:8080'),
  android: {
    id: str('NEXTCLOUD_ANDROID_ID', 'com.nextcloud.client'),
    /** File .apk nếu có; để trống/không có thì dùng bản đã cài sẵn trên máy ảo (ví dụ từ Play Store). */
    get apk(): string | undefined {
      const file = path.resolve(ROOT, str('NEXTCLOUD_ANDROID_APK', 'apps/nextcloud.apk'));
      return existsSync(file) ? file : undefined;
    },
  },
  ios: {
    id: str('NEXTCLOUD_IOS_ID', 'com.nextcloud.iNextcloud'),
    get app(): string {
      return appPath('NEXTCLOUD_IOS_APP', 'Nextcloud.app');
    },
  },
};

/** Home Assistant Companion: server cục bộ + app. */
export const homeAssistant = {
  androidServerUrl: str('HA_URL_ANDROID', 'http://10.0.2.2:8123'),
  iosServerUrl: str('HA_URL_IOS', 'http://localhost:8123'),
  user: str('HA_USER', 'tester'),
  password: str('HA_PASSWORD', 'Test-Password-123'),
  android: {
    // Bản "minimal" (không cần Google services) từ F-Droid, chạy tốt trên emulator.
    id: str('HA_ANDROID_ID', 'io.homeassistant.companion.android.minimal'),
    get apk(): string | undefined {
      const file = path.resolve(ROOT, str('HA_ANDROID_APK', 'apps/homeassistant.apk'));
      return existsSync(file) ? file : undefined;
    },
    /** Giống `apk` nhưng bắt buộc phải có file (dùng cho test install/uninstall). */
    get apkRequired(): string {
      return appPath('HA_ANDROID_APK', 'homeassistant.apk');
    },
    /** Bản CŨ hơn, dùng cho test update. Không có thì spec update tự bỏ qua. */
    get apkOld(): string | undefined {
      const file = path.resolve(ROOT, str('HA_ANDROID_APK_OLD', 'apps/homeassistant-old.apk'));
      return existsSync(file) ? file : undefined;
    },
  },
  ios: {
    id: str('HA_IOS_ID', 'io.robbie.HomeAssistant'),
    get app(): string {
      return appPath('HA_IOS_APP', 'HomeAssistant.app');
    },
  },
};
