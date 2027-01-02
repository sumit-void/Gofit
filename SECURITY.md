# Security

## Report a problem

Please use **Security → Report a vulnerability** on GitHub rather than a public issue.

## What GoFit protects

Your runs (so, where you live), body, food and habits. They stay on your phone. GoFit has no server and no analytics.

| Leaves the phone | To | When |
| --- | --- | --- |
| The map area on screen | OpenStreetMap | When a map is open |
| The food name or barcode | USDA, Open Food Facts | When you search online or scan |
| The plate photo or sentence | Google Gemini, with your own key | When you ask for it |
| A backup | Your own Google Drive, in a folder only GoFit can read | When you turn it on |
| A version check | GitHub | When the app opens, at most once a day, or when you ask |

## Audit, January 2027 (version 1.6.0)

**Fixed**

| Problem | Risk | Fix |
| --- | --- | --- |
| A damaged or hostile backup file was stored as it was, and could crash the app on every start | Medium | Every field is checked by [`cleanBackup`](src/lib/store/cleanBackup.ts) |
| After about 14 months of heavy use, saved data could pass the 2 MB Android can read back, and the app would open empty | High (data loss) | Data is kept in small monthly parts |
| Restoring a backup left the old runs' routes, which are location data, on the phone | Medium | They are deleted |
| A full phone made saving fail without a word | Medium | The app says so, and saves once there is room |
| The updater accepted any HTTPS address | Low, the checksum and signature were already checked | Only github.com, with a size limit |
| A link could open the food screens with a made-up day or meal | Low | Checked against real values |
| 10 known holes in packages, 4 of them high. All in build tools or code the app doesn't use | Low | Updated, now 0 |
| Android's own backup was allowed. It only held encrypted preferences | Low | Turned off |
| Workflows used movable version tags | Low | Pinned to exact commits |
| A database function in the optional `supabase/` schema had no fixed search path | Low, not in use | Fixed |

**Checked and fine**

- No key or password in the code or its history.
- The Gemini key is in the phone's encrypted storage, is sent only in a header, and is never in a backup.
- An update is installed only if its SHA-256 matches the release, and Android refuses one signed with another key.
- Other apps can't read GoFit's files. The update folder is the only one shared with the installer.
- Screens opened by links come from a fixed list.

**Known and accepted**

- `gofit://quick/run` opened from a website starts the visible countdown to a run. Nothing is sent, and you can cancel.
- Someone with your unlocked phone can open GoFit, and a backup file you save yourself isn't encrypted.
- `src/lib/supabase.ts` isn't used. Before using it, move its session to encrypted storage.
- An independent expert has not reviewed the app, and it was not attacked on a real phone.

Every Monday the [Security workflow](.github/workflows/security.yml) looks for new holes in packages and for keys in the code.
