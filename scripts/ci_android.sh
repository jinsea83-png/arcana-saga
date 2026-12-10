#!/usr/bin/env bash
# 아르카나 사가 — GitHub Actions(ubuntu-latest) 안드로이드 디버그 APK 빌드 스크립트
#
# 워크플로(.github/workflows/android-apk.yml)는 이 스크립트만 호출한다.
# 빌드 절차가 바뀌면 이 파일만 고치면 되고(푸시하면 자동 재빌드), 워크플로 파일은 건드릴 필요가 없다.
#
# 사용:
#   API_BASE=https://내서버/api bash scripts/ci_android.sh
#   (API_BASE 를 비우면 기본 주소 사용)
set -euo pipefail

cd "$(dirname "$0")/.."          # 저장소 루트
ROOT="$(pwd)"
: "${API_BASE:=https://arcana-saga.onrender.com/api}"
export API_BASE
echo "== 저장소 루트: $ROOT"
echo "== API_BASE: $API_BASE"

# ---------------------------------------------------------------- 1) Android SDK
# ★ android-actions/setup-android@v3 는 요즘 러너에서 `sdkmanager tools` 가
#   "Failed to find package 'tools'" 로 실패한다. 러너 이미지에 SDK가 이미 있으므로 직접 쓴다.
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
if [ ! -d "$SDK" ]; then
  SDK="/usr/local/lib/android/sdk"
fi
export ANDROID_HOME="$SDK"
export ANDROID_SDK_ROOT="$SDK"
echo "== ANDROID_HOME: $ANDROID_HOME"
echo "-- platforms:";   ls "$SDK/platforms"   2>/dev/null || true
echo "-- build-tools:"; ls "$SDK/build-tools" 2>/dev/null || true

SDKM="$(ls "$SDK"/cmdline-tools/*/bin/sdkmanager 2>/dev/null | head -1 || true)"
if [ -n "$SDKM" ]; then
  echo "== sdkmanager: $SDKM"
  yes 2>/dev/null | "$SDKM" --licenses >/dev/null 2>&1 || true
  # Capacitor 6 기준 필요 패키지 — 이미 있으면 즉시 끝나고, 없을 때만 내려받는다.
  for pkg in "platform-tools" "platforms;android-34" "build-tools;34.0.0"; do
    yes 2>/dev/null | "$SDKM" "$pkg" >/dev/null 2>&1 || echo "-- (건너뜀) $pkg"
  done
else
  echo "-- sdkmanager 를 찾지 못했습니다. 러너 기본 SDK로 진행합니다."
fi

# ---------------------------------------------------------------- 2) Capacitor www + 의존성
cd "$ROOT/mobile"
echo "== www 생성"
python3 scripts/build_www.py --api "$API_BASE"

echo "== npm install"
npm install --no-audit --no-fund

# ---------------------------------------------------------------- 3) Android 프로젝트
echo "== Android 플랫폼 생성/동기화"
if [ ! -d android ]; then
  npx cap add android
fi
npx cap sync android

# ---------------------------------------------------------------- 3-1) 런처 아이콘
# assets/app-icon.png → mipmap-* (ic_launcher / round / foreground + adaptive xml)
echo "== 런처 아이콘 적용"
python3 -m pip install --quiet --disable-pip-version-check pillow \
  || pip3 install --quiet --disable-pip-version-check pillow || true
if python3 "$ROOT/scripts/apply_android_icons.py" --res "$ROOT/mobile/android/app/src/main/res"; then
  echo "-- 아이콘 리소스 확인"
  ls -la "$ROOT/mobile/android/app/src/main/res/mipmap-xxxhdpi"
  ls -la "$ROOT/mobile/android/app/src/main/res/mipmap-anydpi-v26"
else
  echo "!! 런처 아이콘 적용 실패"; exit 1
fi

# sdk.dir 를 명시해 두면 ANDROID_HOME 이 무시되는 상황에서도 안전하다.
if [ ! -f android/local.properties ]; then
  printf 'sdk.dir=%s\n' "$ANDROID_HOME" > android/local.properties
fi

# ---------------------------------------------------------------- 4) APK 빌드
echo "== assembleDebug"
cd android
chmod +x gradlew
./gradlew assembleDebug --no-daemon --stacktrace

echo "== 결과물"
ls -la app/build/outputs/apk/debug/
test -n "$(ls app/build/outputs/apk/debug/*.apk 2>/dev/null || true)" || {
  echo "!! APK 가 생성되지 않았습니다."; exit 1;
}
