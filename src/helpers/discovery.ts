import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { driver } from '@wdio/globals';
import { ROOT } from '../../config/env';

/**
 * Lưu ảnh chụp màn hình và page source (XML) vào artifacts/discovery/<android|ios>/<name>.{png,xml}
 * để lấy id/text thật khi viết page object.
 */
export async function dumpScreen(name: string): Promise<void> {
  const platform = driver.isAndroid ? 'android' : 'ios';
  const dir = path.join(ROOT, 'artifacts', 'discovery', platform);
  mkdirSync(dir, { recursive: true });

  writeFileSync(path.join(dir, `${name}.xml`), await driver.getPageSource());
  await driver.saveScreenshot(path.join(dir, `${name}.png`));
  console.log(`Đã lưu: ${path.join(dir, name)}.{png,xml}`);
}
