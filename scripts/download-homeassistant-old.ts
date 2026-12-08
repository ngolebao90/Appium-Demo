/**
 * Tải bản Home Assistant (Android, F-Droid "minimal") CŨ HƠN bản trong apps/homeassistant.apk
 * để test update. Lưu vào apps/homeassistant-old.apk.
 *
 *   npm run ha:android:download:old
 *
 * CHƯA ĐƯỢC KIỂM CHỨNG với F-Droid thật. Nếu API đổi, tải tay một bản cũ ở
 * https://f-droid.org/packages/io.homeassistant.companion.android.minimal/ (mục "Versions")
 * rồi lưu thành apps/homeassistant-old.apk.
 */
import { createWriteStream, mkdirSync } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const PACKAGE = 'io.homeassistant.companion.android.minimal';
const API = `https://f-droid.org/api/v1/packages/${PACKAGE}`;
const OUT = path.resolve(import.meta.dirname, '..', 'apps', 'homeassistant-old.apk');

interface PackageInfo {
  suggestedVersionCode?: number;
  packages: { versionName: string; versionCode: number }[];
}

const res = await fetch(API);
if (!res.ok) throw new Error(`F-Droid API trả về ${res.status} cho ${API}`);
const info = (await res.json()) as PackageInfo;

const codes = [...new Set(info.packages.map((p) => p.versionCode))].sort((a, b) => b - a);
if (codes.length < 2) {
  throw new Error(`F-Droid chỉ liệt kê ${codes.length} bản, cần ít nhất 2 để có bản cũ hơn.`);
}

// codes[0] là bản mới nhất (khớp apps/homeassistant.apk); lấy bản kế trước.
const oldCode = codes[1];
const url = `https://f-droid.org/repo/${PACKAGE}_${oldCode}.apk`;
console.log(`Bản mới nhất: ${codes[0]}. Tải bản cũ hơn: ${oldCode}\n  ${url}`);

const file = await fetch(url);
if (!file.ok || !file.body) throw new Error(`Tải thất bại (${file.status}) từ ${url}`);

mkdirSync(path.dirname(OUT), { recursive: true });
await pipeline(Readable.fromWeb(file.body as never), createWriteStream(OUT));
console.log(`Đã lưu: ${OUT}`);
console.log('Lưu ý: apps/homeassistant.apk phải là bản mới nhất, nếu không test update sẽ so sai version.');
