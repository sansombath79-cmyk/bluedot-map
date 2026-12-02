# Blue Dot EV — Mobile Deployment Guide (Android & iOS)

This guide covers building, signing, and publishing **Blue Dot EV** (`com.bluedotev.laos`) using Capacitor 6 for **Android (Google Play Console)** and **iOS (TestFlight / App Store)**, as well as store privacy and location disclosures.

---

## 1. Prerequisites

- **Common**: Node.js 20+, `npm`, and the web build in `dist/` (`npm run build`).
- **Android**:
  - [Android Studio](https://developer.android.com/studio) (latest stable) with Android SDK & Platform-Tools.
  - JDK 17 (bundled with Android Studio or installed separately).
  - A [Google Play Console](https://play.google.com/console) developer account.
- **iOS (macOS required)**:
  - macOS with [Xcode](https://developer.apple.com/xcode/) 15+ and Xcode Command Line Tools.
  - [CocoaPods](https://cocoapods.org/) (`sudo gem install cocoapods` or `brew install cocoapods`).
  - An [Apple Developer Program](https://developer.apple.com/programs/) membership.

---

## 2. Build & Sync Web Assets to Native Projects

Whenever web source files (`src/`, `public/`, `index.html`) or Capacitor plugins change, rebuild the Vite bundle and sync both native platforms:

```bash
cd app
npm run build
npx cap sync
```

Or use the combined script:

```bash
npm run cap:sync
```

> **Note**: `npx cap sync` copies `dist/` into `android/app/src/main/assets/public` and `ios/App/App/public`, and updates native plugin dependencies.

---

## 3. Android APK / AAB Signing (Google Play Console)

Google Play requires apps to be uploaded as a signed **Android App Bundle (`.aab`)**.

### 3.1 Generate an Upload Keystore (One-Time)

Keep this keystore and its passwords backed up securely—losing it prevents future app updates unless Play App Signing key reset is requested.

```bash
keytool -genkey -v \
  -keystore bluedot-ev-upload.keystore \
  -alias bluedot-upload \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

> Do **not** commit `.keystore` or `keystore.properties` files to version control.

### 3.2 Option A: Generate Signed Bundle via Android Studio (Recommended)

1. Open the Android project:
   ```bash
   npx cap open android
   ```
2. Wait for Gradle sync to complete.
3. Select **Build > Generate Signed Bundle / APK...**
4. Choose **Android App Bundle** (for Play Store) or **APK** (for direct sideload testing).
5. Select your `bluedot-ev-upload.keystore`, enter the keystore password, key alias (`bluedot-upload`), and key password.
6. Choose the **release** build variant and click **Create**.
7. The signed `.aab` is output to `android/app/release/app-release.aab`.

### 3.3 Option B: Gradle CLI Release Build

Configure `signingConfigs` in `android/app/build.gradle` (referencing a git-ignored `keystore.properties`), then run:

```bash
cd android
./gradlew bundleRelease    # Outputs app/build/outputs/bundle/release/app-release.aab
./gradlew assembleRelease  # Outputs app/build/outputs/apk/release/app-release.apk
```

### 3.4 Upload to Google Play Console

1. In Google Play Console, create the app (**Blue Dot EV**, package `com.bluedotev.laos`).
2. Complete **App content** (Privacy Policy URL, Data Safety, Target Audience, Ads declaration).
3. Upload `app-release.aab` to **Testing > Internal testing** first to verify GPS, map tiles, and offline station caching on physical devices.
4. Promote the verified release to **Production**.

---

## 4. iOS TestFlight & App Store (Xcode on macOS)

iOS builds must be compiled and archived on macOS using Xcode.

### 4.1 Install Pods & Open Workspace

```bash
cd app
npx cap sync ios
npx cap open ios
```

> Always open `ios/App/App.xcworkspace` (not `.xcodeproj`) so CocoaPods dependencies are linked.

### 4.2 Signing & Capabilities

1. In Xcode's left navigator, select the **App** target.
2. Under **Signing & Capabilities**:
   - Check **Automatically manage signing**.
   - Select your Apple Developer **Team**.
   - Confirm **Bundle Identifier** is `com.bluedotev.laos`.
3. Verify **Deployment Info** targets iOS 13.0+ (or your chosen minimum).

### 4.3 Archive & Upload to App Store Connect / TestFlight

1. Set the build destination to **Any iOS Device (arm64)** (not a Simulator).
2. Increment **Version** (`MARKETING_VERSION`) and **Build** (`CURRENT_PROJECT_VERSION`) as needed.
3. Select **Product > Archive**.
4. Once the Organizer window opens, select the archive and click **Distribute App**.
5. Choose **App Store Connect > Upload** and follow the prompts.
6. In [App Store Connect](https://appstoreconnect.apple.com/):
   - Wait for processing (usually 5–15 minutes), then add internal/external testers in **TestFlight**.
   - When ready for public release, attach the build to an App Store version, complete metadata & screenshots, and submit for App Review.

---

## 5. Store Privacy & Location Disclosures

Both Google Play and Apple App Store strictly review location permissions and data handling.

### 5.1 Declared Permissions

- **Android (`android/app/src/main/AndroidManifest.xml`)**:
  - `android.permission.INTERNET` — Required to load map tiles, OSRM road routing, and Firebase Realtime Database station updates.
  - `android.permission.ACCESS_NETWORK_STATE` — Required to detect offline/online state and fall back to cached station data.
  - `android.permission.ACCESS_COARSE_LOCATION` & `android.permission.ACCESS_FINE_LOCATION` — Required to center the map on the user's current position and calculate distance/route telemetry to nearby EV chargers.
- **iOS (`ios/App/App/Info.plist`)**:
  - `NSLocationWhenInUseUsageDescription`: Explains in English and Thai why foreground location is needed (finding nearby EV charging stations in Laos and planning routes).
  - `NSLocationAlwaysAndWhenInUseUsageDescription`: Explains why location access is requested during active EV charging navigation.

### 5.2 Google Play Data Safety & Apple App Privacy Guidelines

- **Location Data**:
  - **Collected?**: Approximate and Precise Location are accessed on-device via `@capacitor/geolocation` to center the map and compute routes.
  - **Shared with third parties?**: Route origin/destination coordinates are sent to the routing service (OSRM) solely to compute driving directions; location is **not** sold or used for advertising/tracking.
  - **Ephemeral vs. Stored**: Coordinates are used ephemerally for map centering and route calculation.
- **App Tracking Transparency (ATT)**: Not required unless you add third-party analytics/ad SDKs.
- **Play Store Location Permission Declaration**: Because the app only needs foreground location while planning/navigating, do **not** declare background location access in Play Console unless you later add background turn-by-turn tracking.
