<div align="center">

<img src="assets/logo/logo-512.png" width="120" alt="GoFit logo: a G with a mountain peak inside" />

# GoFit

**A fitness tracker that also coaches you.** It logs your runs, lifts and meals, then uses them to decide what you should do next.

[![CI](https://github.com/sumit-void/Gofit/actions/workflows/ci.yml/badge.svg)](https://github.com/sumit-void/Gofit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E.svg)](LICENSE)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)

[**Download the Android app**](https://github.com/sumit-void/Gofit/releases)

<img src="docs/screenshots/home.png" width="30%" alt="Home screen with today's plan and activity rings" />
<img src="docs/screenshots/run.png" width="30%" alt="Live run with street map, pace and goal bar" />
<img src="docs/screenshots/map.png" width="30%" alt="Finished route coloured by pace" />

<img src="docs/screenshots/coach.png" width="30%" alt="Coach suggesting the next run" />
<img src="docs/screenshots/gym.png" width="30%" alt="Workout with suggested weight and reps" />
<img src="docs/screenshots/food.png" width="30%" alt="Food log with a protein suggestion" />

</div>

## Why

Most trackers tell you what you did. If you run the same 5 km every week, or have been stuck on 10 kg dumbbells for a month, they just draw a flat line. GoFit notices, and tells you to run 5.5 km or pick up the 12s.

It works offline and needs no account. Your data stays on your phone unless you choose to back it up to your own Google Drive.

## What it does

**Food**
- Say, type or snap a meal. "Do roti aur ek katori dal" is understood on the phone, with no internet
- Plate photos and unusual dishes are estimated by Gemini with your own free key, kept encrypted on the phone and out of backups
- Check and adjust every amount before it is saved
- A calendar of your days, and a food persona built from your last 30
- Diet and allergy warnings based on usual recipes

**Coach**
- Holds you to a promise: your days, your time, your reason, in a friendly or tough voice
- Counts promises kept in a row, where rest days and sick days never break the row
- "Just 10 minutes" on hard days, and "Don't miss twice" after a slip
- Picks today's session from your goal, training days and history
- Suggests three next runs (longer, faster, easy) and tracks the goal live
- Sets your weight and reps for every exercise, with the reason
- Adjusts calories from your real food log and weight trend

**Running**
- Records with the screen off, with live map, splits, pace and climb
- Auto-pause, voice updates and vibration every kilometre
- **Knows a run from a ride.** Footsteps and speed together spot a train, bus or scooter, pause the run and leave that part out. One tap undoes a wrong guess
- Records faster than any human has run are never counted
- Finds your best 1K, 5K and 10K inside longer runs
- Pan, zoom and colour any route by pace
- Guided intervals that buzz at every change, from presets or your own
- GPX export for Strava, Garmin and Komoot

**Gym and food**
- 70 exercises, custom templates, warm-up sets, rest timer that buzzes with the screen off
- 270+ foods with a large Indian section, barcode scanning, online search
- Suggestions that respect vegetarian and egg-only diets

**Everywhere**
- Live run and workout in the notification area, with Pause, Skip rest and Set done. A floating island shows it over other apps on any phone. Android 16's status-bar chip and Samsung's Now Bar are supported where the phone allows it
- All-day step counting, with the app closed
- Reminders learned from your own routine, after two quiet weeks
- Strength, pace and weight charts
- Ten Android widgets in dark, light and see-through
- Simple mode for beginners, Advanced mode for every stat

## How the coach decides

The rules are plain, tested functions in [`src/lib/coach.ts`](src/lib/coach.ts). There is no black box, and every suggestion explains itself.

| Decision | Rule | Based on |
| --- | --- | --- |
| Run distance | About 10% beyond the longest run of the last 30 days, then a speed session | [Frandsen et al., 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110): in 5,205 runners, bigger single-run jumps went with more injuries |
| Lifting weight | Add reps up to the top of the range, then add weight. Repeat after one miss, drop 10% after two | Double progression, as in [Liftosaur](https://www.liftosaur.com/docs/docs) |
| Protein | 1.6 g per kg while losing fat or building muscle | [Morton et al., 2018](https://pubmed.ncbi.nlm.nih.gov/28698222/) |
| Calories | Formula first, then corrected from intake and weight trend after two weeks | Energy balance, about 7,700 kcal per kg |

It won't set a calorie deficit for anyone under 18 or already underweight. GoFit gives general training suggestions, not medical advice.

## Engineering notes

- **GPS filtering** ([`runEngine.ts`](src/lib/runEngine.ts)). Raw GPS adds distance while you stand still and invents hills. Fixes are checked for accuracy, plausible speed and drift, and tests replay noisy simulated runs to hold the error under 4%.
- **Runs survive a locked phone.** Location comes from an Android foreground service, and a run in progress is saved as it goes, so a crash or restart can be resumed.
- **Storage that lasts for years.** Android can't read back a stored value above 2 MB, which a year of meals comes close to. [`storage.ts`](src/lib/store/storage.ts) keeps one small part per month and writes only what changed, all or nothing. Logging a meal writes 85 KB instead of 1.1 MB. Tests cover five years of data, a full phone, a damaged part and the move from the old format.
- **Nothing from outside is trusted.** Backup files are [checked field by field](src/lib/store/cleanBackup.ts) before they replace your data. What was audited, fixed and accepted is in [SECURITY.md](SECURITY.md).
- **Two phones, one history.** Cloud backup [merges by entry](src/lib/merge.ts) instead of overwriting, and remembers deletions so removed items don't return.
- **Updates are verified.** The app only installs a release whose SHA-256 matches the one GitHub publishes, and Android rejects any APK not signed with the same key.
- **Android's live-update rule changed.** Android 16.0 only promotes a colorized notification and later releases refuse one. Native tests check both against the real framework code.
- **Ride detection that forgives itself.** [`ride.ts`](src/lib/ride.ts) is a pure function over GPS fixes and the phone's step counter. It rewinds to where the ride began, and keeps the untouched version until you save. Tests play whole journeys through it: crawling trains, station stops, metro tunnels, sprinters, late sensors.
- **A small native module.** [`modules/gofit-native`](modules/gofit-native) covers what no library did: live notifications, the Recording API for steps, installs and Drive sign-in.
- **Derived, not stored.** Streaks, records and badges are computed from history, so deleting a run always leaves them correct.

## Run it yourself

```bash
git clone https://github.com/sumit-void/Gofit.git
cd Gofit
npm install
npx expo start --web        # quick look in a browser
npx expo run:android        # full app; needs Android Studio
```

```bash
npm run check               # everything below, side by side
npm run typecheck
npm run lint
npm test                    # coach, GPS, storage and backup tests
npm run e2e:build && npm run e2e   # whole flows in a browser, with fake GPS and a fast clock
npx expo prebuild --platform android && cd android
./gradlew :gofit-native:testDebugUnitTest   # island and live notification on Android 11, 16 and 17 (needs Java 17 and 21)
```

Online food search uses a shared demo key with low limits. For your own, get a free [USDA key](https://fdc.nal.usda.gov/api-key-signup) and set `EXPO_PUBLIC_USDA_API_KEY` in `.env`.

## Built with

Expo and React Native, TypeScript, Expo Router, Zustand, React Native SVG, Vitest and Playwright.

```
src/app          screens (file-based routes)
src/components   UI kit, maps, run and coach components
src/lib          coach, GPS engine, stats
src/lib/store    app data: one file per area, plus storage
src/widgets      Android home-screen widgets
modules          native Android module (Kotlin)
tests            unit tests with simulated runs
e2e              browser tests
scripts          checks, and building and verifying the APK
.claude/skills   step-by-step guides for Claude Code: check, build-apk, add-food, security-audit
```

## Roadmap

- [ ] Read past steps and heart rate from Health Connect
- [ ] Import GPX files
- [ ] Friends and shared challenges
- [ ] iOS testing

Issues and pull requests are welcome.

## Credits

Maps © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Food data from [Open Food Facts](https://world.openfoodfacts.org) (ODbL) and [USDA FoodData Central](https://fdc.nal.usda.gov). GoFit is not affiliated with Strava.

[MIT License](LICENSE)
