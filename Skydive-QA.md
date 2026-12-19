# Orvi acceptance tests

Test the local build in S:\Orvi. Report findings without editing code, installing packages, deploying or changing Firebase settings. Use a fresh, disposable browser profile for every independent scenario. Never reset a personal profile or use a real Google account.

For guest testing open http://localhost:5178/ and choose Account → Continue as guest. If the server is down, run `npm.cmd run dev -- --port 5178 --strictPort` in the project. Only use Google sign-in in the isolated demo emulator described below. Stop if a real Google login appears.

Use the previous completed Monday–Sunday week for calendar checks. Set the habit start date to that Monday unless specified. Use Calendar to select each past date and tick the habit. Use Progress → Weekly for the corresponding week. Restore the stated starting conditions for each case. Use local dates.

| ID | Steps | Expected |
|---|---|---|
| 01 | Create Walk with Every day. Check Tuesday and inspect Wednesday. | Tuesday stays checked. Wednesday is due and unchecked. |
| 02 | Create Yoga with Pick days, Monday and Thursday. Inspect Monday, Tuesday and Thursday. | Only Monday and Thursday are scheduled. |
| 03 | Create Gym with Weekly goal → 4. Reopen its editor. | 4 is selected, no weekdays are required and the range is 1–7. |
| 04 | Check Gym on Monday, Wednesday and Saturday. | Weekly progress is 3/4, incomplete. |
| 05 | Add Sunday to case 04. | Goal met at 4/4, 100%. |
| 06 | Repeat with Tuesday through Friday instead. | Same result, regardless of spacing. |
| 07 | Add a fifth day to case 05. | All five dates remain checked. Weekly credit stays at 100%. |
| 08 | Undo one of five, then a second. | Four still meets the goal. Three reopens it. |
| 09 | Check, uncheck and recheck the same date. Reload. | Exactly one completion survives. |
| 10 | Set a goal of 1. Check Wednesday. Inspect Thursday. | Wednesday meets the goal. Thursday is optional. |
| 11 | Set a goal of 7. Check six dates, then the last. | Incomplete at six, complete at seven. |
| 12 | Log four days ending Sunday. Inspect the following Monday with no new checks. | A fresh week begins at zero. Earlier progress remains intact. |
| 13 | Start a goal of 4 on Saturday. Log Saturday and Sunday. | The first week shows 2/4. No automatic reduction. |
| 14 | Use a previous week spanning two months. Check four days across the boundary. | One weekly target. The combined monthly credit for that week is four. |
| 15 | Complete a previous week at four. Edit the current target to three. | Current week requires three. Previous week retains four and its checks. |
| 16 | Meet the target in two consecutive completed weeks, then leave the current week open. | Weekly streak keeps the two completed weeks until a week is missed. |
| 17 | Create a goal of 1 with a reminder. Meet it yesterday in the current week. Keep the app open through today's reminder. Use a simulated midweek date if necessary. | No further reminder for that habit this week. Undo the check and verify a later reminder can fire. |
| 18 | With just one weekly habit, meet its goal before today. Use a simulated midweek date if needed. Inspect Today and the Up next widget. | Extra check-ins are optional. No outstanding task for this habit. |
| 19 | Inspect Account as guest and in the emulator as signed in. | No file upload, JSON transfer or file chooser. Reset Orvi is available. |
| 20 | Add a habit, check it, enable dark mode, change widgets and set a reminder. Select Reset Orvi → Cancel. Reload. | All data and preferences survive. |
| 21 | Repeat case 20 and select Reset permanently in the disposable guest profile. Reload. | Empty start screen, no demo habits, old checks, custom widgets or active reminders. Default theme. |
| 22 | Create a new habit immediately after reset. Reload twice. | Only that new habit is present. |
| 23 | Try creation and reset at 320, 390, 768 and 1280 pixels wide, light and dark. | All seven targets, confirmation and Cancel are readable and reachable without horizontal scrolling. |
| 24 | Sign into the same dummy emulator account in two isolated profiles. Add a habit, check it and wait for sync. Reset in one. | Confirmation identifies the correct account. Both sessions become empty and stay signed in. |
| 25 | After case 24, sign out, sign back in and reload. | Old habits and settings do not return. |
| 26 | Seed separate guest, dummy A and dummy B records. Reset A after syncing. Inspect guest and B. | Guest and B keep their records. A is empty. |
| 27 | Take a synced dummy session offline, wait for offline status and try reset. Reconnect. | Reset is blocked or reports failure. No delayed deletion occurs. |
| 28 | Create an archived habit and an active habit with checks in dummy A. Reset after sync. Inspect the emulator records. | Both habit documents are gone. Only the preferences reset marker remains. |

## Local emulator only for signed-in tests

In PowerShell in S:\Orvi, start the existing tools in two terminals. If dependencies are missing or ports conflict, mark the affected cases blocked. Do not substitute production. Use temporary example.com accounts in the local fake Google picker.

Terminal 1

```powershell
$env:Path = (Get-ChildItem node_modules\orvi-java25 -Filter java.exe -Recurse | Select-Object -First 1).DirectoryName + ';' + $env:Path
.\node_modules\.bin\firebase.cmd emulators:start --only "auth,firestore" --project demo-orvi
```

Terminal 2

```powershell
node node_modules/vite/bin/vite.js --mode emulator --port 5182 --strictPort --host 127.0.0.1
```

Confirm .env.emulator points to demo-orvi. Open http://127.0.0.1:5182/ only for signed-in tests. The local auth picker must use port 9099. For case 28 inspect the emulator at http://127.0.0.1:8080/v1/projects/demo-orvi/databases/(default)/documents/users/UID/items replacing UID with the dummy user's ID. Stop only the servers you started when done.

## Return this report

Give pass, fail and blocked totals, then one row per ID with status, expected, actual, device, browser version, viewport and evidence. Include the date, time zone and test URL. For each failure include severity, exact reproduction steps, frequency, screenshot and relevant console error with personal information and tokens removed. Flag data loss or cross-account exposure first. List anything untested as blocked with the reason.
