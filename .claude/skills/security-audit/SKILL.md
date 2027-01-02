---
name: security-audit
description: Check GoFit for security and privacy problems. Use when asked for a security review, before a release that touches permissions, links, backups, updates or sign-in, or when the weekly Security workflow fails.
---

# Security audit

Read `SECURITY.md` first. It lists what was checked, what was decided and why. Report only what is new or no longer true.

1. `scripts/find-secrets.sh` and `npm audit`. For each hole, find out if the code reaches the phone (`npm ls <package>`): a build tool matters less than something in the app. Fix with an update or an `overrides` entry, never with `npm audit fix --force`, which downgrades Expo.
2. Follow everything that comes from outside to where it is used:
   - **Links** (`gofit://`, `src/app/**` with `useLocalSearchParams`): any website can open one. It may show a screen, never delete, send or change data.
   - **Backup files and Google Drive**: only through `cleanBackup`. A new saved field must be added there, and to the "loses no field" test.
   - **Answers from USDA, Open Food Facts, Gemini and GitHub**: treat as text and numbers. Check the type before saving.
3. **Updates**: only from github.com over HTTPS, with a matching SHA-256, signed with our key. Keep all three.
4. **Location, health and the Gemini key** must not reach logs, URLs or a third party. Map tiles reveal the rough area; that is documented.
5. **Android**: after a prebuild, look at every `exported="true"` in the merged manifest, and compare permissions with `scripts/permissions.txt`.

For each finding give: what an attacker does, what they get, how likely it is, and the fix. Try it before you call it real. Update `SECURITY.md` and add a test for every fix.
