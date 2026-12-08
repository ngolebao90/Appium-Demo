# Home Assistant Companion

App điều khiển nhà thông minh. Bạn tự chạy server Home Assistant bằng Docker, nên không có rủi ro tài khoản.
Các bước dưới đây CHƯA được chạy thử; nếu một bước lỗi, dán log để sửa.

## 1. Server (cần Docker Desktop)

```bash
npm run ha:server:up
```
Đợi vài phút (lần đầu tải image), mở http://localhost:8123 và làm màn hình chào (onboarding): tạo tài khoản,
đặt tên nhà, vị trí. Đây là phần làm tay một lần; dữ liệu được lưu trong volume Docker nên không phải làm lại.
Ghi lại tên đăng nhập, mật khẩu và điền vào `.env` (`HA_USER`, `HA_PASSWORD`).
Tắt: `npm run ha:server:down`.

Trong app, nhập địa chỉ server:
- Android emulator: `http://10.0.2.2:8123`
- iOS simulator: `http://localhost:8123`
App có thể tự tìm server (mDNS) nhưng trên emulator thường không thấy, hãy nhập tay.

## 2. Android

Dùng bản "minimal" (không cần Google services) từ kho F-Droid chính thức:

```bash
npm run ha:android:download
```
Tên file chứa số phiên bản (hiện là `..._25506.apk`) nên sẽ cũ dần. Nếu link 404, vào trang
https://f-droid.org/packages/io.homeassistant.companion.android.minimal/ lấy link mới.
Chạy khảo sát: `npm run ha:discover:android`

## 3. iOS (phải tự build)

1. Làm theo README của `home-assistant/iOS` (cài dependency, file cấu hình) trong `~/homeassistant-ios`
   cho đến khi mở được dự án bằng Xcode.
2. `npm run ha:ios:build`. Scheme mặc định `App-Debug` (phỏng đoán);
   script in danh sách scheme thật, đổi bằng `HA_IOS_SCHEME`.
3. Chạy khảo sát: `npm run ha:discover:ios`. Bundle id in ra mà khác `io.robbie.HomeAssistant` thì đặt `HA_IOS_ID`.

## 4. Test install / uninstall / update / negative

Không cần server Home Assistant, chỉ cần máy ảo và file app:

```bash
npm run ha:lifecycle:android            # chạy tất cả spec lifecycle
npm run ha:lifecycle:android:negative   # chỉ các case lỗi (@negative)
npm run ha:lifecycle:ios
npm run ha:lifecycle:ios:negative
```

| Spec (`test/homeassistant-lifecycle/`) | Nội dung |
| --- | --- |
| `install-uninstall.spec.ts` | chưa cài, cài, mở, đóng, cài lại cùng bản, gỡ, cài lại |
| `update.spec.ts` | cài bản cũ, nâng cấp, mở sau khi nâng cấp, nâng cấp khi đang chạy, hạ cấp bị từ chối. **Chỉ Android** |
| `negative.spec.ts` | đường dẫn sai, file rác, file rỗng, APK cắt cụt, cài lỗi khi app đã có, gỡ app chưa cài, gỡ hai lần, bundle id sai, mở/đóng app chưa cài |

Test update cần thêm bản cũ; thiếu thì spec update tự bỏ qua (skip):

```bash
npm run ha:android:download      # bản mới  -> apps/homeassistant.apk
npm run ha:android:download:old   # bản cũ hơn -> apps/homeassistant-old.apk
```
Đường dẫn bản cũ đổi được bằng `HA_ANDROID_APK_OLD` trong `.env`.

Các config `*.lifecycle.conf.ts` cố ý KHÔNG đặt `appium:app`; nếu đặt, Appium tự cài app khi mở session
và test "chưa cài" sẽ sai. Config Android còn bật `allowInsecure: uiautomator2:adb_shell` để spec update đọc được versionCode.

## 5. Xử lý lỗi thường gặp

- `failed to connect to the docker API ... docker.sock`: Docker chưa chạy. Mở `open -a Docker`, đợi `docker ps` chạy được,
  rồi `npm run ha:server:up`. Test install/uninstall không cần Docker.
- `ha:android:download` báo `curl: (22) ... 404`: số phiên bản trong tên file đã cũ, lấy link mới ở trang F-Droid (mục 2).
  Lệnh đã dùng `curl -f` nên sẽ báo lỗi thay vì lưu trang HTML thành file `.apk`.
- `App file not found`: chưa có file app, chạy `npm run ha:android:download` hoặc `npm run ha:ios:build`.

## 6. Bước tiếp theo

`ha:discover:*` lưu ảnh + page source màn hình đầu vào `artifacts/discovery/<android|ios>/`.
Gửi file `.xml` đó, mình sẽ viết page object và spec: nhập địa chỉ server, đăng nhập, danh sách thiết bị/thực thể,
màn hình cài đặt, đăng xuất.
