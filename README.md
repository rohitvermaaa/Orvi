# Orvi

Run npm ci after cloning, then npm run dev -- --port 5178. Open http://localhost:5178. Use the same browser profile and origin to retain web data. The sample list is replaced when you create a habit. Guest mode stays local. Hosted web builds can use Google sign-in and Firestore. Sign in from Account and copy guest habits from the same browser origin. Localhost, LAN and hosted origins have separate storage. Cloud data is cached on device. Use trusted devices.

Run npm test for schedule checks. With the dev server running and Edge installed, run node smoke.mjs for browser checks.

Run npm run build for the installable web app. Serve dist over HTTPS for offline use after the first visit. Run npx cap sync after each production build. Open with npx cap open android in Android Studio or npx cap open ios on macOS with Xcode. Configure signing before installing.

Weeks start Monday. Weekly goals require 1–7 distinct dates, even in a partial week. Extra days count as optional check-ins. Month totals count successful dates first and assign outstanding targets to the last open days. Archived habits can be restored from Manage. Restoring reopens their original schedule including the archived interval.
## Firebase

Use the unbilled Spark plan only. Do not link a Cloud Billing account. Use standard Hosting, Google Auth and one default Standard Firestore database. No Functions or App Hosting. Deploy rules before sharing the app. Manage the Google sign-in provider and support address in the Firebase console. The CLI scripts use the active login by default. Optionally set ORVI_FIREBASE_ACCOUNT in your shell to select an account for configure.ps1 and check the active login in status.cjs. Run configure.ps1 after registering a Firebase web app, then npm run build. Without the production configuration the app stays guest-only. The native shells currently use guest mode.

For local integration testing copy emulator.example to .env.emulator and use a demo project, with Java 25 on PATH. Run npx firebase emulators:start --project demo-orvi --only "auth,firestore", then npm run dev -- --mode emulator --host 127.0.0.1 --port 5182 and node sync-test.mjs. The emulator mode uses demo credentials only. Run node smoke.mjs against the guest dev server on port 5178.
