<div align="center">
  <a href="https://useorvi.web.app/"><img src="public/icon-192.png" width="76" alt="Orvi logo"></a>
  <h1>Orvi</h1>
  <p><strong>Small habits, on your schedule.</strong></p>
  <p>Set a weekly goal, check in with a tap, and see your progress over time.</p>
  <p><a href="https://useorvi.web.app/"><strong>Open Orvi ↗</strong></a> &nbsp; · &nbsp; <a href="#install-orvi">Install</a> &nbsp; · &nbsp; <a href="#share-orvi">Share</a> &nbsp; · &nbsp; <a href="#run-locally">Run locally</a></p>
</div>

<p align="center">
  <img width="30%" src="docs/welcome.png" alt="First visit with Install Orvi and Share below Today">
  &nbsp;
  <img width="30%" src="docs/today.png" alt="Today with a weekly workout goal and daily check-ins">
  &nbsp;
  <img width="30%" src="docs/progress.png" alt="Weekly progress and activity heatmap in dark mode">
</p>

New visitors start with an empty list. The populated screenshots use fictional habits to show how Orvi looks after a few weeks.

## Your first week

1. **Choose a habit.** Tap **New habit** and give it a name, icon and color.
2. **Set your rhythm.** Choose **Every day**, **Pick days** or **Weekly goal**. Choose **Days per week** for distinct dates or **Times per week** for multiple sessions on one date.
3. **Check in.** Tick a habit on **Today**. Missed a check-in yesterday? Open **Calendar** and select that date.
4. **Look back.** Open **Progress** to see streaks, weekly and monthly totals, and an activity heatmap.

The bell opens reminders and widgets. Pin a quick check-in to Today or set a reminder for unfinished habits. Browser reminders need Orvi open and depend on device permissions.

## Daily check-ins and weekly goals

**Today** counts only daily habits and selected weekdays. Completing the daily list triggers a short celebration. Switch it off under **Appearance**. **This week** tracks weekly goals separately. Use **+** and **−** for sessions on the selected date. Existing weekly goals keep their original distinct-day schedule.

- **Quit a habit** lets you mark each day you stayed clear. Unchecked dates never become automatic successes.
- **Manage → Take a Break** pauses all or selected habits through your chosen last day. Streaks hold, reminders pause, and weekly targets scale to available days, rounded up. Resume early from Manage.
- **Progress → Personal records** shows your best periods and streaks. Personal insights use your recorded history on your device.
- **Progress → Year in review** creates your Orvi Wrapped image. Choose a year, then save or share the summary without habit names.

## Install Orvi

Open **[useorvi.web.app](https://useorvi.web.app/)** in your browser. On **Today**, tap **Install Orvi** just below the landscape, to the left of **Share**. Follow the prompt or use the instructions for your device.

| Device | Steps |
| --- | --- |
| Android or Samsung | In Chrome, tap **⋮ → Add to Home screen → Install**. If only **Create shortcut** appears, use that instead. |
| iPhone or iPad | In Safari, tap **Share → Add to Home Screen**. Enable **Open as Web App** if offered, then tap **Add**. |
| Windows or Chromebook | In Chrome or Edge, look for the install icon in the address bar or the install option in the browser menu. |
| Mac | In Safari, choose **File → Add to Dock**. Chrome also offers installation on supported versions. |

**Can't see the button?** Select **Today** and refresh the page. If you opened the link inside a messaging app, switch to Chrome or Safari. The install button is hidden when Orvi runs as an installed app or in a native shell.

## Share Orvi

<img align="right" src="public/orvi-qr.png" width="150" alt="QR code that opens https://useorvi.web.app/">

Tap **Share** below the Today banner and choose a contact or app. If the browser has no share menu, choose **Copy link**. Sharing sends the public app link and keeps your habits private.

**[Open Orvi](https://useorvi.web.app/)** &nbsp; · &nbsp; **[Download the QR code](public/orvi-qr.png?raw=true)**

Scan with a phone camera to open Orvi, then follow the installation steps above.

<br clear="all">

## From phone to desktop

![Orvi on desktop with the daily checklist, weekly overview and calendar](docs/desktop.png)

**Guest mode** saves habits in the current browser profile on this site. Clearing site data can erase them. Guest data on a different domain stays there.

**Google sign-in** syncs habits across devices on the web. Open **Account → Continue with Google**. To bring over guest habits, sign in where you created them and choose the option to copy them. Use a trusted device because data can be cached locally.

**Reset Orvi** permanently clears the current guest data or, when signed in, the synced account's Orvi data. Check the account shown before confirming.

## Run locally

With Node.js and npm installed, run these commands in the repository root.

```sh
npm ci
npm run dev -- --port 5178
```

Open [localhost:5178](http://localhost:5178). The app runs in guest mode without Firebase configuration.

<details>
<summary><strong>Tests, production build and native shells</strong></summary>

Run `npm test` for scheduling and sync logic. With the development server running and Microsoft Edge available, run the browser checks in separate disposable sessions.

```sh
node smoke.mjs
node extras-test.mjs
node links-test.mjs
node banner-test.mjs
node journey-test.mjs
```

See the [manual QA checklist](Skydive-QA.md) for additional scenarios. Use disposable emulator accounts for destructive tests.

For an installable build, run `npm run build` and serve `dist` over HTTPS. After building, run `npx cap sync`, then `npx cap open android` for Android Studio or `npx cap open ios` for Xcode on macOS. Configure signing before installing. The native shells currently support guest mode.

</details>

<details>
<summary><strong>Firebase setup and local emulators</strong></summary>

Orvi uses standard Firebase Hosting, Google sign-in and a default Firestore database on Spark. Keep billing disabled. The Hosting site in `firebase.json` is `useorvi`. Forks should use their own project, Hosting site and sharing URL.

Manage Google sign-in and its support address in the Firebase console. Verify the owner-only [Firestore rules](firestore.rules) before allowing cloud use. Maintainers can run `configure.ps1` with the authorized Firebase CLI login after registering the web app, then rebuild. Optionally set `ORVI_FIREBASE_ACCOUNT` in the shell to select the account for configuration and check the active login in `status.cjs`. Keep local environment files and credentials out of Git.

For integration testing, copy `emulator.example` to `.env.emulator` and use Java 25 on PATH. Run each command in its own terminal, in order.

```sh
npx firebase emulators:start --project demo-orvi --only "auth,firestore"
npm run dev -- --mode emulator --host 127.0.0.1 --port 5182
node sync-test.mjs
```

</details>

<details>
<summary><strong>How weekly goals work</strong></summary>

Days goals count 1–7 distinct dates. Times goals count 1–99 sessions. A partial starting week keeps the original target unless you schedule a break. Extra check-ins are optional. Month totals count successful dates first and assign outstanding targets to the last open days. Restore archived habits from **Manage** to reopen the original schedule, including the archived interval.

</details>
