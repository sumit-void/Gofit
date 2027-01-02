#!/usr/bin/env bash
# Builds the signed APK for real phones, checks it, and leaves it in the project folder as GoFit-<version>.apk.
# Needs the Android SDK, JDK 17 and credentials/keystore.properties (never committed).
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK folder}"
[[ -f credentials/keystore.properties ]] || { echo "credentials/keystore.properties is missing. An APK signed with another key can't update the installed app."; exit 1; }
version=$(node -p "require('./app.json').expo.version")

CI=1 npx expo prebuild --platform android --no-install
# One build at a time: two Gradle builds can run the machine out of memory.
(cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a)
cp android/app/build/outputs/apk/release/app-release.apk "GoFit-$version.apk"
scripts/verify-apk.sh "GoFit-$version.apk"
