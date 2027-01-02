#!/usr/bin/env bash
# Checks that an APK is the one you meant to ship: version, signature, permissions and libraries.
set -euo pipefail
apk=$(realpath "${1:?Usage: scripts/verify-apk.sh file.apk}")
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK folder}"
tools=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
ok=0; changes=$(mktemp); trap 'rm -f "$changes"' EXIT
check() { if [[ "$2" == "$3" ]]; then echo "ok    $1: $2"; else echo "FAIL  $1: got '$2', expected '$3'"; ok=1; fi; }

badging=$("$tools/aapt2" dump badging "$apk")
check version "$(sed -n "s/.*versionName='\([^']*\)'.*/\1/p" <<<"$badging" | head -1)" "$(node -p "require('./app.json').expo.version")"
check "version code" "$(sed -n "s/.*versionCode='\([^']*\)'.*/\1/p" <<<"$badging" | head -1)" "$(node -p "require('./app.json').expo.android.versionCode")"
# The public fingerprint of the GoFit key. Android refuses an update signed with any other.
check signer "$("$tools/apksigner" verify --print-certs "$apk" | sed -n "s/.*certificate SHA-1 digest: //p" | head -1)" 60eabf4bc09ed815c7365b158d44e3638066ea8f
"$tools/aapt2" dump permissions "$apk" | sed -n "s/^uses-permission: name='\([^']*\)'.*/\1/p" | sort -u | diff scripts/permissions.txt - >"$changes" \
  && echo "ok    permissions: $(wc -l < scripts/permissions.txt)" || { echo "FAIL  permissions changed. If that is intended, update scripts/permissions.txt:"; cat "$changes"; ok=1; }
libs=$(unzip -l "$apk" | grep -c 'lib/arm64-v8a/.*\.so' || true)
(( libs > 0 )) && echo "ok    libraries: $libs" || { echo "FAIL  no arm64 libraries"; ok=1; }
echo "size  $(du -h "$apk" | cut -f1)"; echo "sha256 $(sha256sum "$apk" | cut -d' ' -f1)"
exit $ok
