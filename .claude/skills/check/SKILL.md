---
name: check
description: Run every GoFit check (types, lint, unit tests, browser tests) and fix what fails. Use before saying any change to GoFit is done, before a commit, or when asked to test the app.
---

# Check GoFit

1. Run `scripts/check.sh`. It runs types, lint, unit tests and browser tests side by side, in about a minute. While you are still editing, `scripts/check.sh --fast` skips the browser.
2. If Kotlin in `modules/gofit-native` changed, also run its tests (needs Java 17 and 21):
   ```bash
   CI=1 npx expo prebuild --platform android --no-install
   cd android && ./gradlew :gofit-native:testDebugUnitTest
   ```
3. If a screen changed, look at it. Passing tests don't show a button that is cut off. Build with `npm run e2e:build`, serve with `node e2e/serve.mjs dist 8124`, and take a screenshot at 393 × 851.

## When something fails

- Find the cause in the app first. Change a test only when the behaviour was meant to change, and say so.
- Every bug you fix gets a test that fails without the fix.
- Put the test where it is cheapest: logic in `tests/`, whole flows in `e2e/`, Android behaviour in `modules/gofit-native/android/src/test`.

## Test tools

- `tests/helpers.ts` makes runs and workouts. `simulate()` plays noisy GPS through the real run engine.
- `tests/mocks/asyncStorage.ts` is a fake phone storage. It refuses values over 2 MB like Android does, and `stats.failWrites` makes the phone "full".
- `e2e/app.ts` fakes GPS, clock and vibration. `app.clock(20)` makes time run 20 times faster. `app.open({...})` starts with saved data in the 1.5 format, so seeded tests also cover the upgrade.

Browser tests can't show widgets, the island, background GPS or real vibration. Say that those are untested on a phone.
