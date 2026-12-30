# Still — Fasting & Meal Tracker

A clean, minimal, ad-free Progressive Web App (PWA) for tracking intermittent fasting and daily meals. Built with zero external dependencies and structured to drop straight into **Apache Cordova** for Android packaging.

## Features

- **Preset fasting protocols** — `12:12`, `14:10`, `16:8`, `18:6`, `20:4`, `OMAD` (23:1), `36h` Monk Fast, and **Custom** (1–168 hours).
- **Live circular progress timer** — Smooth SVG progress ring with fasting/eating window states, tap-to-toggle **Remaining / Elapsed** readout, editable start time, end-fast notes, and subtle fasting stage cues.
- **Simple daily meal log** — Food name (required), optional calories (kcal) and protein (g), time, optional notes, day switcher, daily totals (with optional goal bars), edit, and delete with **Undo**.
- **History & 7-day chart** — Streak tracking, total/average/longest fasts, a 7-day bar chart, and a full fast log.
- **Local-only persistence & CSV export** — Everything stays in `localStorage`. Export **All data**, **Meals**, or **Fasts** to RFC 4180 CSV (UTF-8 BOM for Excel/Sheets) plus JSON backup/restore.
- **Offline PWA** — Includes `manifest.webmanifest`, service worker (`sw.js`), and crisp PNG icons.
- **Light & dark themes** — Follows system preference or toggles manually.
- **Cordova-ready** — Web assets live in `www/`, use relative `./` paths, avoid ES module `file://` CORS issues, and isolate platform behavior inside `www/js/platform.js`.

## Project Structure

```text
fasting-tracker/
├── config.xml                  # Cordova Android config template
├── package.json                # Convenience dev/build scripts
├── README.md
└── www/                        # Ready-to-serve PWA & Cordova web root
    ├── index.html
    ├── styles.css
    ├── manifest.webmanifest
    ├── sw.js                   # Offline SW (auto-skipped in Cordova/file://)
    ├── js/
    │   ├── protocols.js        # Fasting presets & stage milestones
    │   ├── storage.js          # localStorage, date utils, CSV/JSON builders
    │   ├── platform.js         # Web/PWA & Cordova bridge
    │   └── app.js              # UI state, timer, meals, history, settings
    └── icons/
        ├── icon.svg
        ├── icon-192.png
        ├── icon-512.png
        ├── icon-maskable-512.png
        └── apple-touch-icon.png
```

## Run Locally (PWA)

Because Service Workers require `localhost` or HTTPS, serve `www/` with a local HTTP server:

```bash
cd fasting-tracker
python -m http.server 8080 --directory www
```

Open `http://localhost:8080` in your browser. On mobile Chrome/Safari you can install it directly to your home screen ("Add to Home Screen" / "Install app").

## Package as an Android App with Capacitor (Recommended)

The repository is pre-configured with **Capacitor** (`capacitor.config.json`) and an `android/` project containing all 6 native plugins:

- `@capacitor/app` (hardware back button & app resume)
- `@capacitor/status-bar` (light/dark status bar color sync)
- `@capacitor/haptics` (tactile feedback)
- `@capacitor/local-notifications` (real OS-level scheduled alarms for fast start, goal achieved, stage milestones, meal reminder, and hydration)
- `@capacitor/filesystem` + `@capacitor/share` (native Android share sheet for CSV & JSON exports)

### After updating anything in `www/`
```powershell
cd C:\Users\Lenovo\.gemini\antigravity\scratch\fasting-tracker
npx cap sync android
```

### Build / Run in Android Studio
1. Make sure `ANDROID_HOME` points to the SDK **root** (e.g., `C:\Users\Lenovo\AppData\Local\Android\Sdk`, not a `\sources\android-34` subfolder).
2. Open the Android project:
   ```powershell
   npx cap open android
   ```
3. Wait for Gradle sync to finish, then click **Run** (or **Build → Build Bundle(s) / APK(s) → Build APK(s)**).

### Future Health Connect (Android) / Apple Health (iOS)
`www/js/platform.js` already includes stub adapter methods (`isHealthAvailable`, `requestHealthPermission`, `readStepsForRange`). To add direct OS health sync later, install a Capacitor Health Connect / HealthKit plugin and wire those three functions — no UI rewrite needed.

## Package as an Android App with Apache Cordova (Legacy Alternative)

1. **Install prerequisites**: Node.js, Android Studio (SDK + build tools), Java JDK 17, and Cordova CLI:
   ```bash
   npm install -g cordova
   ```
2. **Uncomment `cordova.js`** in `www/index.html` (kept commented for zero 404 warnings in PWA mode):
   ```html
   <script src="cordova.js"></script>
   ```
3. **Add the Android platform and optional plugins**:
   ```bash
   cd fasting-tracker
   cordova platform add android
   cordova plugin add cordova-plugin-statusbar
   # Optional — native CSV file saving & share sheet on Android:
   cordova plugin add cordova-plugin-file
   cordova plugin add cordova-plugin-x-socialsharing
   ```
4. **Build the APK**:
   ```bash
   cordova build android
   ```
   The debug APK is output to `platforms/android/app/build/outputs/apk/debug/app-debug.apk`.

### Notes on Cordova Integration

- `www/js/platform.js` automatically detects `window.cordova` / `file://` and skips Service Worker registration in WebViews.
- Android hardware back button closes open modals first, returns to the Timer tab, then exits.
- `exportTextFile()` uses standard browser downloads on Web/PWA and automatically switches to `cordova-plugin-file` (+ `cordova-plugin-x-socialsharing` if installed) in Cordova Android builds.
- Status bar color updates dynamically when switching between light and dark themes (with `cordova-plugin-statusbar`).
