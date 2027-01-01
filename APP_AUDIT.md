# APEX FIT — Technical & UX Audit

> Read-only snapshot generated from the workspace source tree (~20,322 lines of app code across `src/` and `server.ts`, plus ~1,295 lines of rules/config). No secrets, API keys, or private credentials are included in this document.

---

## 1. App Overview

**APEX FIT** is a mobile-first, dark-theme (`#000000` background, `#22C55E` green accent) fitness, nutrition, and daily-activity Progressive Web App (PWA) with Capacitor configuration for Android APK packaging. It focuses on **Indian / West Bengal nutrition** and **guided bodyweight/dumbbell home workouts**.

### Target Users
- Beginners and intermediate fitness users (primarily in India / West Bengal) who want personalized workout schedules, regional meal planning, calorie/macro tracking, and hands-free workout coaching.
- Android users who optionally sync steps and sleep via Google Health Connect, plus web/PWA users who log manually or test in Guest/Beta mode.

### Main User Workflow
1. **Splash & Sign-in** (`SplashScreen` → `LoginScreen`): Google sign-in (popup with redirect fallback) or Guest/Beta mode (Anonymous Firebase Auth with local fallback UID `beta_guest_local`).
2. **Onboarding Wizard** (`OnboardingWizard`): Multi-step questionnaire (body metrics, goal, pace, equipment, injuries, diet type, activity level, weekly workout days, avatar style).
3. **Deterministic Targets & Plan Generation**: Client computes BMR, TDEE, safe calorie floor, macros, and water target (`calculations.ts`), then calls `POST /api/plan/generate` (or falls back to `localPlanBuilder.ts` for offline/local beta users).
4. **Permissions Screen** (`PermissionsScreen`): Optional, one-by-one prompts for Camera, Photos, Notifications, Exact Alarms, Activity Recognition, and Health Connect (never requests Location).
5. **5-Tab Main Shell** (`App.tsx`):
   - **Home**: Daily calorie/macro/water summary, compact **Today's Plan** preview card, Activity rings (Steps & Sleep with Health Connect or manual entry + isolated sample-data preview), Day-7 check-in, and access to Help / Support.
   - **Workout**: Workout plan viewer (`PlanView`), Exercise Library with animated 2D figures (`ExerciseFigure` / `ExerciseGif`) and anatomical `MuscleMap`, Custom Plan builder (`CustomPlanSection`), and guided **Workout Mode** (`WorkoutTab` + `RestScreen`) with timestamp-based timers, auto-advance, MET calorie summary, and TTS voice coaching (`workoutFeedbackService.ts`).
   - **Food**: Searchable/filterable 110-item West Bengal food database (`westBengalFoods.json`), custom food creation, meal logging, and AI meal photo scanner (`FoodScannerModal` → `POST /api/food/scan`).
   - **Coach**: AI fitness/nutrition chat (`CoachTab` → `POST /api/coach/chat`) grounded in the user's profile, targets, and daily log.
   - **Profile**: Edit onboarding answers & regenerate plan, Workout & voice settings (voice style/gender/speed/language/picker, auto-end set, auto-start next set, default rest), Reminders (`RemindersScreen`), Permissions, Phone Verification (`PhoneVerifyScreen`), Beta Feedback (`FeedbackSheet`), Support/UPI Donation (`SupportScreen`), Help/FAQ (`HelpScreen`), and account deletion.

---

## 2. Tech Stack & Dependencies

| Layer | Technology / Package | Notes |
| --- | --- | --- |
| **Frontend** | `react` 19.0.1, `react-dom` 19.0.1, `typescript` 7.0.2, `vite` 8.3.0 | Single-page React app built with Vite; path alias `@/*`. |
| **Styling & Motion** | `tailwindcss` 4.3.3 (`@tailwindcss/vite`), `lucide-react` 0.546.0, `motion` 12.23.24 | Pure black theme (`#000000`), Inter/sans stack + 4 bundled weights of `@fontsource/noto-sans-bengali`. |
| **PWA / Offline** | `vite-plugin-pwa` 2.0.0 (`virtual:pwa-register`), Workbox | Service worker registered immediately in `src/main.tsx`; `devOptions.enabled: true`. |
| **Backend** | `express` 4.21.2, `dotenv` 17.2.3, `tsx` 4.21.0 | `server.ts` mounts Vite middleware in dev and serves `dist/` SPA in production. |
| **AI / External API** | `@google/genai` 3.8.0 (server-side only via `GEMINI_API_KEY`) | Model `'gemini-4-hydrogen'`, `ThinkingLevel.LOW`, structured JSON schemas. |
| **Auth & Database** | `firebase` 13.4.0 (Auth + Cloud Firestore) | Persistent multi-tab Firestore cache + `localStorage` caches. Server verifies ID tokens via `identitytoolkit.googleapis.com/v1/accounts:lookup`. |
| **Native / Mobile** | `@capacitor/core` 9.1.1, `@capacitor/app` 9.0.2, `@capacitor/camera` 9.0.0, `@capacitor/haptics` 9.0.0, `@capacitor/local-notifications` 9.0.0, `@capacitor-community/keep-awake` 8.0.1, `@capacitor-community/text-to-speech` 8.0.2 | Config in `capacitor.config.ts` (`com.apexfit.app`). No `/android` folder committed yet; reference manifest in `capacitor/AndroidManifest.xml`. |
| **Utilities** | `qrcode` 1.5.4 | Generates UPI payment QR code in `SupportScreen.tsx`. |
| **Linting / Build** | `eslint` 10.16.0, `@firebase/eslint-plugin-security-rules` 0.0.2, `esbuild` 0.25.0, `autoprefixer` 10.4.21 | `npm run lint` executes `tsc --noEmit`. ESLint config checks Firestore security rules. |

### Backend API Routes (`server.ts`)
- `GET /api/health` — Public health check returning `{ ok: true }`.
- `POST /api/plan/generate` — Auth-gated; generates structured weekly workout plan, daily West Bengal meals, and tips.
- `POST /api/food/scan` — Auth-gated; accepts base64 image (~6 MB / 8.5M chars limit) and returns matched/estimated dishes & macros.
- `POST /api/coach/chat` — Auth-gated; conversational coach grounded in user profile/targets/todayLog.
- `POST /api/activity/coach` — Auth-gated; analyzes real steps/sleep days and returns coaching insights (deterministic fallback on AI failure).

---

## 3. Project File Structure

```text
.
├── .env.example                          # Environment variable template (GEMINI_API_KEY, optional SMS/URL vars; no secrets)
├── .gitignore                            # Git ignore rules
├── README.md                             # Setup, Capacitor Android build, Phone Auth, and UPI testing guide
├── bun.lock                              # Lockfile
├── capacitor.config.ts                   # Capacitor app config (appId: com.apexfit.app, webDir: dist)
├── capacitor/
│   └── AndroidManifest.xml               # Reference Android permissions, Health Connect aliases, and UPI queries
├── eslint.config.js                      # Flat ESLint config running @firebase/eslint-plugin-security-rules
├── firebase-applet-config.json           # Firebase web project config (values intentionally omitted)
├── firebase-blueprint.json               # Firestore schema blueprint
├── firestore.rules                       # 605-line strict ownership/email_verified/size-bounded security rules
├── firestore.rules.test.ts               # Security rules test file (27 lines)
├── index.html                            # HTML entry point and meta tags
├── metadata.json                         # App metadata (name, description, capabilities)
├── package.json                          # Scripts and dependencies (named "react-example")
├── security_spec.md                      # Data invariants and "Dirty Dozen" threat test cases
├── server.ts                             # 645-line Express server: Vite/static serving, auth middleware, 4 Gemini API routes
├── tsconfig.json                         # TypeScript config (ES2022, bundler resolution, noEmit)
├── vite.config.ts                        # Vite + React + Tailwind v4 + vite-plugin-pwa config
├── dev-dist/                             # Generated dev-mode Workbox service worker artifacts (sw.js, workbox-*.js)
├── public/
│   ├── apple-touch-icon.png              # iOS home screen icon
│   ├── pwa-192x192.png                   # PWA icon (192x192)
│   ├── pwa-512x512.png                   # PWA icon (512x512)
│   ├── pwa-maskable-512x512.png          # Maskable PWA icon (512x512)
│   └── assets/
│       ├── avatars/
│       │   ├── female-back.webp          # Compressed female avatar asset (34 KB)
│       │   └── male-back.webp            # Compressed male avatar asset (87 KB)
│       └── aistudio/                     # 13 MB total uploaded/scratch assets (see Section 5)
│           ├── ae5333b9-...png           # App logo used by SplashScreen (45 KB)
│           ├── IMG_be6406b8-...jpg       # Uploaded image asset (19 KB)
│           ├── upi_1796751593457_...png  # Uploaded UPI graphic (70 KB)
│           ├── file_...27a35c4e.png      # Large PNG asset (2.9 MB)
│           ├── file_...fc7102f4.png      # Large PNG asset (3.0 MB)
│           ├── West_Bengal_Food_...pdf   # Reference nutrition guide PDF (6.9 MB)
│           ├── ExerciseFigure_24360d52.tsx # Unused draft copy (13 KB)
│           └── ExerciseFigure_24360d52.txt # Unused draft copy (13 KB)
└── src/
    ├── main.tsx                          # React root entry; imports Noto Sans Bengali font weights & registers SW
    ├── index.css                         # Tailwind v4 import and base dark-theme rules (41 lines)
    ├── types.ts                          # Shared TypeScript interfaces/types for app state & Firestore docs (332 lines)
    ├── firebase.ts                       # Firebase app, Auth, and Firestore init with persistent cache + connection test (122 lines)
    ├── App.tsx                           # Main state coordinator, auth listener, workspace loader, 5-tab shell (952 lines)
    ├── assets/
    │   └── images/
    │       ├── female_manga_back_...jpg  # Uncompressed source avatar JPEG (472 KB)
    │       └── male_manga_back_...jpg    # Uncompressed source avatar JPEG (633 KB)
    ├── components/
    │   ├── ActivityDetailScreens.tsx     # Steps/Sleep detail views, Health Connect rationale, manual modals (1,408 lines)
    │   ├── CoachTab.tsx                  # AI Coach chat UI with suggested prompts (214 lines)
    │   ├── CustomPlanSection.tsx         # Custom workout CRUD, reorder, and muscle-map preview modal (396 lines)
    │   ├── ErrorBoundary.tsx             # Global React error boundary parsing JSON Firestore errors (51 lines)
    │   ├── ExerciseFigure.tsx            # Procedural 2D SVG articulated exercise animator for 31 exercises (104 lines)
    │   ├── ExerciseGif.tsx               # Wrapper displaying cached animated GIF with ExerciseFigure SVG fallback (64 lines)
    │   ├── FeedbackSheet.tsx             # Beta feedback submission modal + external form link (553 lines)
    │   ├── FoodScannerModal.tsx          # Camera/gallery meal capture, AI scan trigger, portion editor (480 lines)
    │   ├── FoodTab.tsx                   # West Bengal food search/filter, custom foods, meal logger (687 lines)
    │   ├── HelpScreen.tsx                # FAQ accordion & developer YouTube/Instagram links (147 lines)
    │   ├── HomeTab.tsx                   # Dashboard, Today's Plan card, Activity rings, Day-7 check-in (1,187 lines)
    │   ├── LoginScreen.tsx               # Google sign-in, redirect recovery, Guest/Beta entry (220 lines)
    │   ├── MuscleMap.tsx                 # Front/back inline SVG anatomical diagram highlighting primary/secondary muscles (366 lines)
    │   ├── OnboardingWizard.tsx          # Multi-step onboarding / plan-edit wizard (1,194 lines)
    │   ├── PWAControls.tsx               # Install prompt hook/button (incl. iOS guide) & offline banner (162 lines)
    │   ├── PermissionPromptCard.tsx      # Individual permission rationale modal & deferred banner (221 lines)
    │   ├── PermissionsScreen.tsx         # Onboarding & settings checklist for 6 app permissions (214 lines)
    │   ├── PhoneVerifyScreen.tsx         # Optional Firebase phone OTP linking flow (397 lines)
    │   ├── PlanView.tsx                  # Weekly workout & daily meal plan viewer (421 lines)
    │   ├── ProfileTab.tsx                # Settings, workout/voice controls, navigation links, account deletion (913 lines)
    │   ├── ProgressRing.tsx              # Reusable SVG circular progress ring (59 lines)
    │   ├── RemindersScreen.tsx           # Workout, water, meal, and weight reminder scheduling UI (525 lines)
    │   ├── RestScreen.tsx                # Quiet rest countdown timer with +/- adjustments & "Next up" form card (640 lines)
    │   ├── SplashScreen.tsx              # Initial animated logo screen (27 lines)
    │   ├── SupportScreen.tsx             # Voluntary UPI donation screen with QR code & deep link (496 lines)
    │   └── WorkoutTab.tsx                # Guided workout state machine, set timer, voice orchestration, library, summary (1,537 lines)
    ├── data/
    │   ├── exerciseCatalog.ts            # Exercise metadata catalog, VALID_EXERCISE_IDS, fuzzy matcher (421 lines)
    │   ├── exerciseGuide.ts              # Offline how-to, mistake→fix cues, seconds-per-rep, MET values (395 lines)
    │   ├── foods.ts                      # West Bengal food filters, search helpers, offline cache (185 lines)
    │   ├── muscleMap.ts                  # Muscle labels and per-exercise primary/secondary mappings (180 lines)
    │   └── westBengalFoods.json          # Static nutrition database (110 foods, 112 lines)
    ├── services/
    │   ├── apiService.ts                 # Authenticated fetch wrapper for the 4 /api/* endpoints (217 lines)
    │   ├── authService.ts                # Google popup/redirect sign-in, anonymous/local beta guest, error formatting (321 lines)
    │   ├── firestoreService.ts           # Firestore CRUD, offline localStorage fallback, account wipe (1,096 lines)
    │   ├── healthConnectService.ts       # Health Connect / StepCounter plugin bridges & step plan math (508 lines)
    │   ├── localPlanBuilder.ts           # Offline deterministic fallback workout & meal plan generator (235 lines)
    │   ├── permissionsService.ts         # Cross-platform permission checks/requests & deferral tracking (468 lines)
    │   ├── remindersService.ts           # Capacitor local notifications + web setTimeout fallback (326 lines)
    │   └── workoutFeedbackService.ts     # TTS voice queue, presets, watchdogs, haptics, chimes, wake lock (827 lines)
    └── utils/
        ├── calculations.ts               # BMR, TDEE, macros, water targets, date key utilities (166 lines)
        └── exerciseGif.ts                # Offscreen canvas renderer & client-side animated GIF encoder (573 lines)
```

---

## 4. Core Features & Data Flow

### State Architecture
There is no external state library (Redux/Zustand). `src/App.tsx` (`MainApp`) owns all workspace state via `useState`/`useCallback`/`useEffect` and prop-drills slices and mutation handlers down into the 5 tabs and sub-screens. On sign-in, `loadUserWorkspace(uid)` loads `userDoc`, then parallel-fetches 8 collections via `Promise.all` (`plan`, `todayLog`, `recentLogs`, `workoutHistory`, `coachMessages`, `customFoods`, `activityDays`, `customWorkouts`) before running `syncWatchActivityForUser`.

### Persistence Layers
1. **Cloud Firestore** (primary for signed-in Google users):
   - `/users/{uid}` (profile, targets, preferences, reminders, onboarding flag)
   - Subcollections: `plans`, `dailyLogs`, `activity`, `customWorkouts`, `workoutSessions`, `customFoods`, `coachMessages`
   - Write-only `/beta_feedback/{feedbackId}`
2. **`localStorage` Fallbacks**: Per-UID offline/local caches inside `firestoreService.ts`, offline food DB cache (`foods.ts`), deferred-permission flags (`permissionsService.ts`), and local beta guest sessions (`beta_guest_local`).
3. **Sample Data Isolation**: Activity preview/sample records are tagged `source: 'sample'` and excluded from Firestore saves, AI coach context, and baseline goal averages (starter goals are used until 3 real days exist).

### Workout Mode State Machine (`WorkoutTab.tsx` + `RestScreen.tsx` + `workoutFeedbackService.ts`)
- Phases: `get-ready` → `countdown` (3-2-1) → `set` → `rest` → `finished`.
- All countdowns compute remaining time from wall-clock timestamps (`setTargetEndMsRef`, `countdownEndMsRef`) so brief screen locks or tab backgrounding stay accurate.
- Set durations derive from `exerciseGuide.ts` (`reps * secondsPerRep + 5s setup`, or planned seconds for timed exercises). Calories use `MET * weightKg * hours` (Cardio 8, Strength 4.5, Core 3.5).
- Voice cues run through a single serialized queue in `workoutFeedbackService.ts` using `@capacitor-community/text-to-speech` natively and `window.speechSynthesis` on web, with a 1500 ms watchdog and `en-US` fallback retry. Haptics use `@capacitor/haptics`; wake lock uses `@capacitor-community/keep-awake` with Screen Wake Lock API fallback. Default voice preset is **male, fast, motivational**.

### AI Data Flow
Client (`apiService.ts`) attaches the Firebase ID token as `Authorization: Bearer <token>`. Express (`server.ts`) verifies it via Firebase Identity Toolkit REST lookup, calls `@google/genai` with `GEMINI_API_KEY` and strict JSON response schemas, sanitizes exercise IDs against `VALID_EXERCISE_IDS`, and returns validated JSON to the client.

---

## 5. Current Issues & Limitations

### Critical / High-Risk
1. **Broken production `start` script (`package.json`)**: `"build"` only runs `vite build` (does not transpile `server.ts`), and `"start": "node server.ts"` relies on native Node TS stripping—which can fail on `.ts` extensions, `type` imports, or older Node versions.
2. **Auth mismatch for Anonymous / Guest users (`firestore.rules` vs `authService.ts` vs `server.ts`)**: `firestore.rules` enforces `request.auth.token.email_verified == true` for all user writes, so Anonymous Firebase Guest accounts silently fail Firestore writes (caught by offline fallback in `firestoreService.ts`) and diverge from `localStorage`. Conversely, `verifyFirebaseUser` in `server.ts` does **not** check `email_verified`, so anonymous tokens can invoke paid Gemini API routes.
3. **13 MB of unoptimized/unused assets (`public/assets/aistudio/`, `src/assets/images/`)**: Includes a 6.9 MB PDF, two ~3 MB PNGs, unused `.tsx`/`.txt` drafts, and duplicate source JPEGs (1.1 MB) alongside WebP avatars (`121 KB`). With `vite-plugin-pwa` precaching, large files bloat install size or exceed Workbox limits.
4. **Effect loop / redundant listener churn (`src/App.tsx`, lines 351–387)**: The reminders + Capacitor `appStateChange` `useEffect` lists `activityDays` and `todayLog` in its dependency array, causing `rescheduleAllReminders()` and native listener teardown/re-registration on every water/meal/step log update.

### Functional Bugs & UX Gaps
5. **Duplicate "Today's Workout" card (`HomeTab.tsx`)**: A compact **Today's Plan** preview was added at the top, while a second Today's Workout card remains lower on the screen. Also, `todaysWorkout` selects `workoutHistory.length % plan.weeklyWorkouts.length`, ignoring the actual weekday or custom schedule.
6. **Custom foods hidden under non-"All" filters (`FoodTab.tsx`)**: Custom user foods are filtered out whenever any chip other than `'All'` is selected (`food.isCustom ? false : ...`).
7. **Dead `foodNameDisplay` / `bengaliName` code & unused Bengali fonts**: Display is locked to English (`'en'`), yet `src/main.tsx` still bundles 4 weights of `@fontsource/noto-sans-bengali` and multiple files (`types.ts`, `FoodTab.tsx`, `PlanView.tsx`, `FoodScannerModal.tsx`, `server.ts`) still carry dead language-switching branches.
8. **Placeholder feedback form URL (`FeedbackSheet.tsx`)**: Links to a placeholder Google Form URL (`.../1FAIpQLSf_APEXFIT_BETA_FEEDBACK/viewform`).
9. **Web reminders unreliable (`remindersService.ts`)**: Browser fallback relies on `window.setTimeout`, which stops firing whenever the tab or PWA is closed.
10. **Native watch/step plugins unimplemented in repo (`healthConnectService.ts`)**: Calls `registerPlugin('HealthConnect')` and `registerPlugin('StepCounter')`, but no Android native project/plugin source exists yet in this repository. `openHealthConnectAppOrInstall` also uses `window.open`, which can be blocked in embedded WebViews/iframes.
11. **Voice picker & TTS edge cases (`ProfileTab.tsx`, `workoutFeedbackService.ts`)**: Native `<select>` renders awkwardly on some dark Android WebViews; `isLegacyUntouchedDefaults` can silently override users who explicitly keep `gentle` + `normal` if `voiceGender` is `undefined`; Web `SpeechSynthesis` behavior remains inconsistent across browsers/WebViews.
12. **Stale `messages` snapshot in `CoachTab.tsx`**: Passes the pre-append `messages` array to `sendCoachMessage` (mitigated because `server.ts` appends `message` separately) and lacks a prominent offline/guest-mode notice before sending.

### Security, Reliability & Performance
13. **No rate limiting, CORS policy, or strict request schema validation (`server.ts`)**: `/api/*` lacks rate limiting and explicit body-shape/size validation for `profile`, `targets`, and `todayLog`. `verifyFirebaseUser` makes an external HTTP round-trip on every request instead of local JWT verification. `/api/plan/generate` returns raw `GEMINI_API_KEY` error text on failure.
14. **Silent offline write failures & partial account deletion (`firestoreService.ts`)**: Offline writes return without surfacing sync-pending state to users. `deleteAllUserDataAndAccount` caps each subcollection delete at `limit(150)` and swallows per-subcollection errors, risking incomplete deletion on active accounts. `testFirestoreConnection()` runs unconditionally on module import (`src/firebase.ts`).
15. **Firestore long polling forced (`src/firebase.ts`)**: `experimentalForceLongPolling: true` increases network latency and overhead compared with the default WebChannel transport.
16. **Hardcoded UPI ID (`SupportScreen.tsx`)**: `9749567023@fam` is embedded in client code with client-only confirmation (expected for voluntary donations, but worth flagging before public release). Also `package.json` uses generic name `"react-example"` and places `eslint`, `@firebase/eslint-plugin-security-rules`, and `@types/qrcode` in `dependencies` instead of `devDependencies`.

### Code Smells / Maintainability
17. **Oversized monolithic files**: `WorkoutTab.tsx` (1,537 lines), `ActivityDetailScreens.tsx` (1,408), `OnboardingWizard.tsx` (1,194), `HomeTab.tsx` (1,187), `firestoreService.ts` (1,096), `App.tsx` (952), `ProfileTab.tsx` (913), `workoutFeedbackService.ts` (827). Difficult to test, reason about, and review.
18. **Minimal automated tests**: Only a 27-line `firestore.rules.test.ts` exists; no unit or integration tests cover calculations, workout timer state transitions, voice queue cancellation, or API sanitization.

---

## 6. Key Code Excerpts

### Main Entry Point (`src/main.tsx`, lines 1–12)
```tsx
import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/500.css';
import '@fontsource/noto-sans-bengali/600.css';
import '@fontsource/noto-sans-bengali/700.css';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
```

### Core Auth & AI API Guard (`server.ts`, lines 54–97)
```ts
async function verifyFirebaseUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in with Google to use AI coaching and planning features.' });
    return;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }
  if (!firebaseConfig.apiKey) {
    res.status(500).json({ error: 'Firebase configuration missing on server.' });
    return;
  }
  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) {
      res.status(401).json({ error: 'Your session expired. Please sign in again.' });
      return;
    }
    const data = (await lookupRes.json()) as { users?: Array<{ localId: string }> };
    if (!data.users || data.users.length === 0) {
      res.status(401).json({ error: 'Unable to verify your account.' });
      return;
    }
    next();
  } catch {
    res.status(401).json({ error: 'Could not verify authentication session.' });
  }
}
```

### Primary Workout State Machine Setup (`src/components/WorkoutTab.tsx`, lines 140–178)
```tsx
const [exerciseIdx, setExerciseIdx] = useState(0);
const [currentSetNum, setCurrentSetNum] = useState(1);
const [completedSetsByEx, setCompletedSetsByEx] = useState<Record<number, number>>({});
const [activeSecondsByEx, setActiveSecondsByEx] = useState<Record<number, number>>({});
const [workoutPaused, setWorkoutPaused] = useState(false);

// Countdown (3-2-1) & timestamp-based Set timer refs
const [countdownSeconds, setCountdownSeconds] = useState(3);
const countdownEndMsRef = useRef<number>(0);
const countdownPausedMsRef = useRef<number>(0);
const [setTotalSeconds, setSetTotalSeconds] = useState(30);
const [setSecondsLeft, setSetSecondsLeft] = useState(30);
const [setTimeUpWaiting, setSetTimeUpWaiting] = useState(false);
const setTargetEndMsRef = useRef<number>(Date.now());
const setPausedRemainingMsRef = useRef<number>(0);
const setStartedAtMsRef = useRef<number>(Date.now());

// In-set voice cue scheduling refs
const howToDoneAtMsRef = useRef<number>(0);
const lastMistakeCueAtMsRef = useRef<number>(0);
const mistakeCueCountRef = useRef<number>(0);
const halfwaySpokenRef = useRef<boolean>(false);
const almostThereSpokenRef = useRef<boolean>(false);
const setAutoEndedRef = useRef<boolean>(false);
```

### Reminders Effect with Over-Broad Dependencies (`src/App.tsx`, lines 351–387)
```tsx
useEffect(() => {
  if (!userDoc || !userDoc.onboardingCompleted) return;
  const effectiveReminders =
    userDoc.reminders ?? getDefaultReminderSettings(userDoc.profile);
  rescheduleAllReminders(effectiveReminders);
  // ... registers notification tap listener & Capacitor appStateChange listener
  return () => {
    removeTapListener?.();
    appStateHandle?.remove();
  };
}, [userDoc, user, activityDays, todayLog, syncWatchActivityForUser]);
```

---

## 7. Improvement Priorities (Impact vs. Effort)

| Priority | Improvement | Impact | Effort | Why |
| --- | --- | --- | --- | --- |
| **1** | **Fix production server build & start scripts** (`package.json`, `server.ts`) | High | Low | Compile `server.ts` during `npm run build` (e.g., `esbuild` → `dist/server.js`) and run `node dist/server.js` so production deployments reliably boot. |
| **2** | **Align Guest/Anonymous auth rules & harden `/api/*`** (`firestore.rules`, `server.ts`) | High | Medium | Decide whether anonymous users are local-only or cloud-synced; add rate limiting, strict payload validation, sanitized error responses, and local Firebase JWT verification in `server.ts`. |
| **3** | **Strip unused assets & Bengali fonts** (`public/assets/aistudio/`, `src/assets/images/`, `src/main.tsx`) | High | Low | Removing the 13 MB scratch/PDF folder, duplicate JPGs, and unused `@fontsource/noto-sans-bengali` cuts PWA download size and fixes Workbox precache bloat dramatically. |
| **4** | **Fix `App.tsx` reminders effect & silent Firestore fallbacks** (`App.tsx`, `firestoreService.ts`) | High | Low–Med | Stop re-scheduling notifications on every log edit; use paginated deletion loops without swallowed errors in `deleteAllUserDataAndAccount`; surface an "unsynced local changes" indicator when offline. |
| **5** | **Fix UI bugs: duplicate Today card, custom food filter, placeholder feedback URL** (`HomeTab.tsx`, `FoodTab.tsx`, `FeedbackSheet.tsx`) | Medium–High | Low | Removes confusion on Home, makes custom foods discoverable under filters, and replaces the dead feedback form link. |
| **6** | **Replace forced long polling & disable unconditional connection test** (`src/firebase.ts`) | Medium | Low | Dropping `experimentalForceLongPolling: true` and removing the boot-time `test/connection` read cuts Firestore latency and console permission noise. |
| **7** | **Extract workout state machine & split monolithic components** (`WorkoutTab.tsx`, `ActivityDetailScreens.tsx`, `OnboardingWizard.tsx`, `firestoreService.ts`) | Medium–High | High | Moving the timer/voice machine into a `useWorkoutSession` hook/reducer and splitting >1,000-line files makes the app testable, maintainable, and easier to debug. |
| **8** | **Add core unit tests & replace native `<select>` voice picker** (`tests/`, `ProfileTab.tsx`) | Medium | Medium | Automated tests for `calculations.ts`, `exerciseGuide.ts` timing math, and voice queue cancellation prevent regressions; a custom bottom-sheet voice picker improves dark-mode mobile UX. |
