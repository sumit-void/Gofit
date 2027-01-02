---
name: build-apk
description: Build, check and hand over a signed GoFit APK for a new version. Use when asked for an APK, a release, a new version, or an update that can be installed on the phone.
---

# Build a GoFit APK

1. Run the `check` skill. Don't build on a failure.
2. Raise the version in three files: `expo.version` and `expo.android.versionCode` in `app.json`, `version` in `package.json`, and both places at the top of `package-lock.json`. Android refuses an update whose `versionCode` didn't go up.
3. Run `ANDROID_HOME=... JAVA_HOME=<jdk 17> scripts/build-apk.sh`. It takes 6 to 8 minutes, so run it in the background. Never run two Gradle builds at once.
4. The script ends with `scripts/verify-apk.sh`. Every line must say `ok`:
   - **signer**: a different key can't update the installed app, and people would lose their data by reinstalling. Stop if it fails.
   - **permissions**: a new one needs a reason the user can understand. Update `scripts/permissions.txt` only when it is intended.
5. Give the user the APK and its SHA-256, and say what was not tried on a real phone.

Publishing on GitHub is the owner's step: see `docs/owner-setup.md`.

## Never

- Commit, print or upload anything from `credentials/`, or put the key in GitHub secrets.
- Edit files in `android/`. They are generated; change `app.json` or `plugins/`.
