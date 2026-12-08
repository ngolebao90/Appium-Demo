#!/usr/bin/env bash
# Build Home Assistant Companion (iOS) cho SIMULATOR và copy vào ./apps/HomeAssistant.app
#   bash scripts/build-homeassistant-ios.sh
# Làm theo README của home-assistant/iOS trong ~/homeassistant-ios trước. Scheme: HA_IOS_SCHEME.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${HA_IOS_SRC:-$HOME/homeassistant-ios}"
SCHEME="${HA_IOS_SCHEME:-App-Debug}"
WANT_ID="${HA_IOS_ID:-io.robbie.HomeAssistant}"

[ -d "$SRC" ] || git clone https://github.com/home-assistant/iOS "$SRC"
cd "$SRC"

if   [ -d HomeAssistant.xcworkspace ]; then TARGET=(-workspace HomeAssistant.xcworkspace)
elif [ -d HomeAssistant.xcodeproj ];   then TARGET=(-project HomeAssistant.xcodeproj)
else echo "Không thấy .xcworkspace hoặc .xcodeproj trong $SRC. Làm theo README của repo." >&2; exit 1; fi

echo "Schemes có trong project:"
xcodebuild -list "${TARGET[@]}" | sed -n '/Schemes:/,$p'

# KHÔNG truyền -sdk: project có target watchOS, ép SDK iPhone simulator sẽ gây lỗi
# "Multiple commands produce ... Shared.framework". Chỉ dùng -destination.
xcodebuild "${TARGET[@]}" \
  -scheme "$SCHEME" \
  -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$SRC/build" \
  CODE_SIGNING_ALLOWED=NO \
  -skipMacroValidation -skipPackagePluginValidation \
  build

# Chọn .app của iPhone: ưu tiên đúng bundle id, nếu không có thì lấy app đầu tiên.
APP=""
FIRST=""
while IFS= read -r candidate; do
  [ -n "$FIRST" ] || FIRST="$candidate"
  id="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$candidate/Info.plist" 2>/dev/null || true)"
  if [ "$id" = "$WANT_ID" ]; then APP="$candidate"; break; fi
done < <(find "$SRC/build/Build/Products" -maxdepth 2 -name '*.app' -path '*-iphonesimulator/*')
APP="${APP:-$FIRST}"
[ -n "$APP" ] || { echo "Không tìm thấy file .app sau khi build" >&2; exit 1; }

mkdir -p "$ROOT/apps"
rm -rf "$ROOT/apps/HomeAssistant.app"
cp -R "$APP" "$ROOT/apps/HomeAssistant.app"
echo "Đã copy: apps/HomeAssistant.app (từ $APP)"
echo "Bundle id (đặt HA_IOS_ID trong .env nếu khác):"
/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$ROOT/apps/HomeAssistant.app/Info.plist"
