# Owner setup

Steps only the project owner can do.

## Turn on Google login

The code is finished. Google just needs to know the app. It takes about 10 minutes and is free.

1. Open [console.cloud.google.com](https://console.cloud.google.com) and create a project called `GoFit`.
2. In **APIs & Services → Library**, find **Google Drive API** and enable it.
3. In **Google Auth Platform**, set the app name, your support email and audience **External**.
4. Under **Data Access**, add the scope `https://www.googleapis.com/auth/drive.appdata`. It only reaches GoFit's own private folder.
5. Under **Clients**, create a client of type **Android**:
   - Package name: `com.gofit.app`
   - SHA-1: `60:EA:BF:4B:C0:9E:D8:15:C7:36:5B:15:8D:44:E3:63:80:66:EA:8F`
6. Under **Audience**, press **Publish app**. Until then, only test users you list can sign in.

No app update is needed. Sign-in starts working a few minutes later.

## Publish an update

The app's "Check for updates" button reads this repository's latest release.

1. Raise `version` and `android.versionCode` in `app.json`, then run `scripts/build-apk.sh`. It builds, signs and checks the APK.
2. On GitHub, open **Releases → Draft a new release**.
3. Create a tag that matches the version, for example `v1.2.0`.
4. Write what's new. This text is shown inside the app.
5. Attach the APK and publish. Leave "pre-release" off.

## The signing key

`credentials/` holds `gofit-release.jks` and `keystore.properties`. It is not in git and must never be.

- Keep two private copies, for example a password manager and a USB drive.
- Every update must be signed with it. If it's lost, nobody can update without uninstalling first.
- To build on a new machine, put the folder back at the project root.
