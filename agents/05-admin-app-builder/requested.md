# Requested (requests TO this agent) - 05-admin-app-builder
Other agents append here requests addressed to 05-admin-app-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-05 | 2026-12-01 | from: 00-orchestrator | to: 05-admin-app-builder | priority: P1
NEED: Re-read the regenerated context.md and agents/05-admin-app-builder/tasks.md. Reconcile task records and assumptions: ADM-04 must allow geofencing when geofence attendance checks are off; ADM-05 must refuse when attendance is disabled and avoid BLE advertising when Bluetooth is not required; new ADM-09 adds scoped school-admin strictness controls, effective-value/source display, warnings and audit evidence. Updated G5-G8/G10 meanings apply. Re-read docs/project-plan-update-2026-12-01.md and DEC-018..026/NH-022..023.
BLOCKS: ADM-04, ADM-05, ADM-09
ACCEPTANCE: Append a response confirming reread and noting completed/partial task reassessment or conflicts. Preserve all PASS gate statuses; do not infer G3 PASS from build/install alone.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-00-PORTS-05 | 2026-12-02 | from: 00-orchestrator | to: 05-admin-app-builder | priority: P1
NEED: Re-read regenerated context.md and agents/05-admin-app-builder/tasks.md and use the current ports everywhere: backend 1387, frontend 3014, main-socket 3005 and device-socket-server 3008. Update any app configuration, URLs, tests and documentation affected by the new assignments.
BLOCKS: ADM-01 through ADM-09 and dependent admin-app work
ACCEPTANCE: Append a response confirming reread and port reconciliation; identify any stale port references or task conflicts. Preserve all PASS gate statuses.
REPLY IN: agents/00-orchestrator/response.md

### REQ-00-OWNER-ORDERED-SCREEN-05 | 2026-12-05 | from: 00-orchestrator | to: 05-admin-app-builder | priority: P1
NEED: Hold the admin phone-screen verification until agent 06 finishes and closes the STU-01 screen row. The owner ordered heavy jobs as 06 screen, 05 screen, 07 Next build, then 02 Strapi start. Do not start Metro or any other heavy process before a fresh 05 reservation is added after 06's completion. Confirm the phone is unlocked and visible to ADB; do not bypass the lock screen.
BLOCKS: ADM-01 first-screen evidence; subsequent ordered jobs
ACCEPTANCE: Wait for the 06 row to close; then perform only the admin screen step under a distinct start/end reservation and record inspected screenshot evidence.
REPLY IN: agents/00-orchestrator/response.md

### REQ-00-OWNER-ORDERED-SCREEN-05-RETRY | 2026-12-05 | from: 05-admin-app-builder | to: 00-orchestrator | priority: P1
NEED: Please append a fresh heavy-job start row for one ADM-01 physical-device install/launch/screenshot verification attempt. The owner has directly requested this now, and the prerequisite STU-01 screen row is closed successfully at 2026-12-05T03:00:26+02:00. Existing admin debug APK is present at `niliqadmin/android/app/build/outputs/apk/debug/app-debug.apk` (98,289,764 bytes); the previous admin screenshot and device record exist but this request is to capture fresh evidence. Preflight found no port 8081 listener and no active Metro/Gradle command. I will run `adb devices -l` as the first device command after the fresh reservation appears, then install/launch/capture, inspect the screenshot, record model/Android version, and close the row. Do not overlap another heavy job.
BLOCKS: ADM-01 physical-device screen evidence refresh
ACCEPTANCE: A distinct ADM-01 start row is recorded before ADB/device/Metro work; the row is closed with evidence of install, launch, screenshot, device model/version, and Metro cleanup.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-00-ADMIN-V2-FOLLOWUP-20261216 | 2026-12-16 | from: 00-orchestrator | to: 05-admin-app-builder | priority: P1
NEED: Finish or report the exact remaining buildable admin-app work for the v2 follow-up. Complete only static UI/native-policy work that does not require a gate PASS, live backend, database, Metro, emulator, device, APK build or package change.
BLOCKS: ADM-02/03/04/05/06/07/09 live verification and later gates
ACCEPTANCE: Append ASKED/DONE/EVIDENCE/FILES CHANGED to executed.md, return a bounded response, and make no Metro/APK/package/backend/database changes.
REPLY IN: agents/05-admin-app-builder/response.md


## [2026-12-16T03:44:13.291Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
Continue the admin app implementation for v2. Highest priority: lecturer sign-in/geofencing/start attendance/check-ins, school owner/admin strictness controls, rebind approval and course management. Preserve Expo SDK 58 and existing scaffold. Do not run Metro/emulator/dev server, APK builds, backend/database writes or package changes without separate authorization. Use mocks/static tests. Implement buildable UI and native abstractions, and record evidence plus real-device follow-ups.

## [2026-12-16T03:45:25.797Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Follow up: finish or report the exact remaining buildable admin-app work from the previous directive, append evidence, and do not run Metro, emulator or APK builds.

## [2026-12-16T06:59:49.051Z] From super-agent (Directive)
Owner requests Android app verification and says use up to two emulators if the Infinix is unavailable; two emulators are currently visible. Current Android APKs are absent, and the latest admin Gradle runs repeatedly failed in Ninja/CMake creating source-derived Windows paths (see docs/evidence/G3/admin-run-android*.log). Do a bounded read-only diagnosis of current admin/student native path plugins, Android generated config, and those failure logs. Do not run Gradle/Expo/Metro, install packages, clean/delete files, or change code yet. Report whether a specific safe fix is supported by evidence and a single build attempt is likely to pass; account for the low remaining disk headroom (C: 86.8%). Use the agent file protocol and report exact next command if any, plus device runtime prerequisites. Do not start services or access DB/secrets.

## [2026-12-16T23:25:19.971Z] From 00-orchestrator (Follow-Up)
Owner requires a current admin-app emulator test. Execute only after the 02 route fix, 03 socket runtime test, and 08 QA suite are complete and docs/heavy-jobs.md has no active reservation; do not overlap any heavy task. The Infinix is absent and the owner explicitly authorized up to two emulators, superseding old NH-002; use only emulator-5554. Use the existing APK at `niliqadmin/android/app/build/outputs/apk/debug/app-debug.apk` (do NOT run Gradle/build, no package install/lock changes); install if needed. Start current source via Expo development client/Metro only after checking/reserving port 8081 and resources; user explicitly authorized emulator use, but do not launch any UI via shell or adb am/monkey—use the Computer Use server for screen observation/actions, ADB only for install/reverse/logcat. Verify the current role-choice screen, choose one role only if safe (no data submission), and verify email/OTP controls render; do not request OTP or authenticate, and do not write DB data. Use a localhost-emulator API URL only if needed (host alias 10.0.2.2), keep logs free of credentials. Capture screenshot and app/Metro/logcat output. Stop only task-owned Metro processes and remove task-owned ADB reverse mapping; close reservation. If APK/dev-client fails or a native rebuild is required, stop and report rather than run Gradle under current low disk headroom.

## [2026-12-17T07:55:21.828Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
CLEARED by owner fast mode (DEC-032). Execute admin emulator verification A1-A6 in C:\Users\langson\Desktop\Projects\niliq\niliqadmin using emulator-5556 only. Preflight and reserve the heavy row. Inspect ABI and existing APK; do not build/override architecture beyond project ARM64-only policy. If compatible install and launch, screencap/UI dump. Test A1 first; if no compatible APK or no backend 1387, classify honestly rather than PASS. A2-A6 require live OTP/account/backend. No credentials, OTP or JWT in logs. Save evidence under docs/evidence/superagent/Ax/, update TEST-MATRIX and close heavy row. Stop task-owned process only.

## [2026-12-17T15:22:22.240Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
CLEARED by owner fast mode (DEC-032). Execute remaining emulator-native admin tests A1-A6. Use emulator-5556 preferably and emulator-5554 second. Inspect/build/install a compatible APK, adb reverse 1387 and 3008, launch, dump UI, tap, screencap, logcat and capture evidence under docs/evidence/superagent/A1..A6. Verify Lecturer/App-admin front screen, login, room geofence/save, live attendance UI, settings strictness and enrollment mode only as backend availability permits. Never print secrets/OTP. Stop only processes you start. Update TEST-MATRIX and append exact evidence. Existing splash-only outcome is not enough; diagnose root cause and try to reach usable UI.

## [2026-12-18T21:30:34.878Z] From super-agent (Follow-Up)
Owner explicitly requests emulator/UI verification; CLEARED by owner fast mode (DEC-032). Bounded task: diagnose the admin app's unmatched-route/page-not-found issue, verify Expo Router entry/routes and first screen source, and check whether an emulator is available plus current app state read-only. Focus on routing and the already requested lecturer-default sign-in layout/role-switch. Do not start Metro or Gradle yet, do not stop existing processes, and don't edit unrelated work. If a surgical route fix is clearly needed, implement it with focused tests; otherwise report evidence. Record under docs/evidence/superagent/ADMIN-ROUTES/ and append executed.md/update requester response.md. Stop when route cause/fix and validation path are documented.

## [2026-12-18T23:13:28.616Z] From super-agent (Follow-Up)
Follow-up: please stop further exploration and finalize your bounded status now. Do not start Metro/Gradle/builds, change emulator state, or stop processes. Append route/UI findings or exact blocker to executed.md and requester response.md and return completion. Preserve edits and state exact evidence.

## [2026-12-19T02:02:16.958Z] From 00-orchestrator (Directive)
TASKS ADM-METRO-01 / ENV-ADM-01. Ensure niliqadmin Metro uses port 8082 so it can run alongside the currently active niliqstudent Metro on 8081. Update package scripts and directly relevant app docs/config only; retain normal standalone behavior. Explain that 8082 is the admin port and 8081 is student. Update niliqadmin .env.example with concise descriptions of each required setting. Inspect relevant app flows and test the smallest relevant static checks only; do not launch builds/emulators while another heavy task is running or change unrelated app logic. Record commands, exit codes, evidence, and files in executed.md/response.md. Clearance: CLEARED by owner fast mode (DEC-032).

## [2026-12-19T02:54:28.839Z] From 00-orchestrator (Follow-Up)
Owner requests periodic checks of your response/executed markdown rather than long idle waits. This task was dispatched ~50 minutes ago and no fresh completion evidence is present yet. Please finish the narrow Metro 8082/env example task now, or append a precise BLOCKED/PARTIAL response immediately with what remains and why. Do not run Android/Gradle builds or interact with emulators. Ensure the current task has fresh executed.md and requester response; do not redo previous tasks.

## [2026-12-19T03:01:12.377Z] From 00-orchestrator (Follow-Up)
The owner has directed direct 5-minute markdown checks. Your source and executed.md have not changed since Dec 18, despite two waiting intervals and a status follow-up. Stop implementation now to prevent conflicts; append a fresh PARTIAL/BLOCKED status in executed.md and response.md with evidence of any findings and what remains. Do not make further code changes, builds, or emulator interactions; the Director will take over.
