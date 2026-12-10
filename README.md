# APEX FIT

Personal fitness, West Bengal nutrition tracker, AI meal photo scanner, and AI coaching mobile-first web app (PWA + Capacitor Android ready).

## Features
- Pure black (`#000000`) mobile-first UI designed for 360–430px phone screens with large touch targets.
- Google Sign-In via Firebase Authentication and private per-user Firestore storage.
- 20-question onboarding flow with editable review summary.
- Deterministic Mifflin-St Jeor BMR, TDEE, BMI, safe calorie floor, macro, water, and timeline calculations in code.
- Server-side Gemini API proxy (`server.ts`) for custom workout & Bengali meal plans, plate photo scanning, and multilingual (English / বাংলা / हिन्दी) AI coaching.
- Local 110-item West Bengal Food Nutrition dataset cached offline for poor-connectivity resilience.
- Live Workout Mode with set counter, rest timer (sound + vibration), and workout history.
- PWA manifest + Workbox service worker + Capacitor configuration for Android APK builds.

---

## 1. Environment Variables (`GEMINI_API_KEY`)
Copy `.env.example` to `.env` (or configure secrets in your hosting environment):
```bash
GEMINI_API_KEY="your-gemini-api-key"
APP_URL="https://your-app-url"
```
All Gemini API calls run exclusively on the Express backend (`/api/plan/generate`, `/api/food/scan`, `/api/coach/chat`) so `GEMINI_API_KEY` is never exposed to browser code.

---

## 2. Firebase Setup
1. Firebase configuration is stored in `firebase-applet-config.json`.
2. Enable **Google** sign-in provider in Firebase Authentication.
3. Add your web domain (and `localhost` / Capacitor origin) to **Authentication → Settings → Authorized domains**.
4. Deploy `firestore.rules` to your Firebase project:
   ```bash
   firebase deploy --only firestore:rules
   ```

---

## 3. Run & Build Locally
```bash
npm install
npm run dev       # Starts Express + Vite dev server on port 3000
npm run build     # Builds production client & PWA service worker into dist/
NODE_ENV=production npm start
```

---

## 4. Packaging as an Android APK (Capacitor)
1. Build the production web bundle:
   ```bash
   npm run build
   ```
2. Install Capacitor CLI & Android runtime (one time):
   ```bash
   npm install @capacitor/core @capacitor/android
   npm install -D @capacitor/cli
   npx cap add android
   ```
3. Sync web assets & `capacitor.config.ts` into the Android project:
   ```bash
   npx cap sync android
   ```
4. **Configure Required Android Permissions & Health Connect** in `android/app/src/main/AndroidManifest.xml` (see ready-to-copy reference in `capacitor/AndroidManifest.xml`):
   - `CAMERA` (scan meals)
   - `READ_MEDIA_IMAGES` / `READ_EXTERNAL_STORAGE` (gallery picker)
   - `POST_NOTIFICATIONS` (Android 13+ workout, water, meal & weight reminders)
   - `SCHEDULE_EXACT_ALARM` (Android 12+ exact reminder timing)
   - `ACTIVITY_RECOGNITION` (optional daily step counter)
   - `android.permission.health.READ_STEPS` & `android.permission.health.READ_SLEEP` (Health Connect watch sync)
   - Health Connect privacy rationale `<intent-filter>` (`androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE` and `android.intent.action.VIEW_PERMISSION_USAGE` activity-alias for Android 14+) and `<package android:name="com.google.android.apps.healthdata" />`
   - `VIBRATE` and `RECEIVE_BOOT_COMPLETED` (reschedule reminders after phone restart)
   - `<queries><intent><action android:name="android.intent.action.VIEW" /><data android:scheme="upi" /></intent></queries>` (Android 11+ UPI app detection)
   - Install Google **Health Connect** on Android test devices (or enable it under Android 14+ System Settings) and ensure your watch app (Samsung Health, Fitbit, Garmin, or Zepp) is syncing Steps and Sleep to Health Connect.
   - Do **not** add any location permissions.
5. Set `server.url` in `capacitor.config.ts` to your deployed HTTPS backend URL if calling `/api/*` from the native APK, or configure your API base URL.
6. Open in Android Studio and build your signed APK / AAB:
   ```bash
   npx cap open android
   ```
   In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

## 5. Enabling Firebase Phone Authentication (Optional Verification)
1. In **Firebase Console → Authentication → Sign-in method**, enable **Phone**.
2. Add your web preview/production domain (and `localhost`) under **Authentication → Settings → Authorized domains** so `RecaptchaVerifier` succeeds in browsers and WebViews.
3. For Android APK builds, add your debug & release **SHA-1** and **SHA-256** fingerprints under **Project Settings → Your Android App** and enable **Play Integrity API** in Google Cloud Console so Firebase verifies OTP requests natively without extra CAPTCHA prompts.
4. For QA without sending real SMS messages, add test numbers (e.g. `+91 9999999999` → code `123456`) under **Phone → Phone numbers for testing**.
5. Verified numbers link directly to the user's existing Google account via `linkWithPhoneNumber` (no second account is created).

---

## 6. Testing the UPI Deep Link on a Real Android Device
1. Install the Android APK (or open the HTTPS web app on an Android phone with **GPay, PhonePe, Paytm, or BHIM** installed).
2. Open **Profile → Support APEX FIT**.
3. Optionally select an amount chip (`Rs 10`, `Rs 20`, `Rs 50`, `Rs 100`, or `Custom`) and tap **Pay with UPI app**.
4. Verify the UPI app opens with payee `9749567023@fam` and the selected `&am=<amount>` parameter (or shows the friendly fallback notice with QR + Copy UPI ID on devices without a UPI app).
5. Cancel or complete the flow in the UPI app and switch back to APEX FIT to verify the **"Did you complete the payment?"** bottom sheet and the **Thank you for supporting APEX FIT** screen appear once.

