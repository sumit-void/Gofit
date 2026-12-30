# Next update

Feature list being collected. Nothing here is built yet.

## 1. Live activity in the notification area

While a run or workout is active and the app is in the background, show live info outside the app.

- **Run:** time, distance, pace, goal progress, with Pause and Resume buttons
- **Gym:** workout time, current exercise and set, rest countdown, with Skip rest
- **Phones with an island or status-bar chip** (for example Samsung's Now Bar): show it there
- **All other phones:** a live ongoing notification with the same info
- Tapping it opens the active run or workout; it disappears when the session ends

To check before building: which Android and One UI versions let third-party apps use the Now Bar (Android 16 Live Updates is the likely route), and what each needs. The run notification today is fixed text, and gym workouts have none.

## 2. Reminders that learn the user's schedule

- No reminders at first; learn quietly for 1 to 2 weeks
- Learn usual times for breakfast, lunch, dinner, water, runs and gym, with weekdays and weekends separate
- Then remind at those times, for example "It's about your lunch time"
- Skip a reminder if it's already logged, and keep adjusting as habits change
- Only remind about things with enough history to be sure of the time
- Ask before turning on, with a switch per type and quiet hours
- All learning stays on the phone

## 3. Automatic step and walk tracking

Count everyday walking all day without opening the app, like Samsung Health or Google Fit.

- Steps, walking distance, calories and active minutes for each day, counted in the background
- Ignore cars, buses, trains, bikes and other transport
- Runs stay manual; steps taken during a recorded run must not be counted twice
- Daily step goal, hourly and weekly charts, history, and steps in the Move ring, streaks and coach
- Survives restarts and app closes, with low battery use

To check before building: two routes, possibly combined. Health Connect can read steps the phone already records, including past days. The phone's own step sensor works without other apps. Compare battery use, accuracy, permissions, and how Samsung's battery saver treats each.

## 4. Many widgets, for home screen and lock screen

Version 1.1.0 has two home-screen widgets: Today (plan and progress) and Water.

- **New home-screen widgets:** steps, activity rings, streak, start run, next workout, calories and protein, weekly summary, last run with map
- **Sizes:** small, medium and large where it makes sense, resizable
- **Style:** match the app, with dark, light and see-through backgrounds
- **Lock screen:** steps, rings, water and start run, on phones that allow it

To check before building: which One UI versions accept lock-screen widgets from other apps. Where they don't, use the live notification from item 1 on the lock screen.

## 5. Check for updates inside the app

A "Check for updates" button in Profile that gets new versions without finding and reinstalling an APK by hand.

- Shows the current version, what's new, download progress, then restarts into the new version
- Also checks quietly once a day and shows a small notice; never interrupts a run or workout
- **Most updates** (screens, coach rules, fixes): downloaded and applied inside the app
- **Updates that change native parts** (new permissions, widgets, sensors): the app downloads the new APK and opens Android's install prompt; data is kept

To check before building: Expo's update service (EAS Update) and its free limits against self-hosting. Needs an Expo account owned by the user. Only works from the first version that includes it.

## 6. Google login with cloud backup

Optional. The app keeps working with no account.

- Sign in with Google from the first screen or Profile, next to the current Back up and Restore buttons
- Saves everything automatically: runs with routes, workouts, meals, water, measurements, goals, coach settings
- New phone: install, sign in with the same account, and all data comes back
- Works offline and syncs later; shows the last backup time; handles two phones without losing data
- Sign out, and delete my cloud data

To decide before building: a private app folder in the user's own Google Drive (fits "stored in my Google account", no server to run) or Supabase (better for live sync and future social features). Needs a Google Cloud project owned by the user, and a privacy policy.

## Do first: permanent signing key

Releases are signed with a shared debug key today. Google login and safe updates both need a private key that never changes. Switching keys means one last uninstall and reinstall, so users should back up first. The key must be stored safely by the owner and never committed.
