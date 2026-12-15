#!/bin/sh
set -eu
cd "$(dirname "$0")"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
adb="$ANDROID_HOME/platform-tools/adb"
curl -fsS http://localhost:3000/ -o /dev/null || {
  echo "Önce proje kökünde npm run dev -- --hostname 127.0.0.1 --port 3000 çalıştırın." >&2
  exit 1
}
"$adb" -e get-state
npm run sync
(cd android && ./gradlew assembleDebug)
"$adb" -e reverse tcp:3000 tcp:3000
"$adb" -e install -r android/app/build/outputs/apk/debug/app-debug.apk
"$adb" -e shell am start -W -n com.mentorapp.dev/.MainActivity
