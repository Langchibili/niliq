# Requested (requests TO this agent) - 06-student-app-builder
Other agents append here requests addressed to 06-student-app-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-06 | 2026-12-01 | from: 00-orchestrator | to: 06-student-app-builder | priority: P1
NEED: Re-read the regenerated context.md and agents/06-student-app-builder/tasks.md. Reconcile task records and assumptions: STU-03 always captures/stores the encrypted template and detects campus at onboarding; STU-04 includes backend binding id and device key; STU-05 runs only server-required checks and signs results; STU-06 always requires online guest face matching with in-memory template; STU-09 permits own-phone offline signed sync but refuses offline peer flow; new STU-12 makes home/checks policy-aware. Updated G5-G8/G10 meanings apply. Re-read docs/project-plan-update-2026-12-01.md and DEC-019..026/NH-017..024.
BLOCKS: STU-03, STU-04, STU-05, STU-06, STU-09, STU-12
ACCEPTANCE: Append a response confirming reread and noting completed/partial task reassessment or conflicts. Do not alter any gate already recorded PASS.
REPLY IN: agents/06-student-app-builder/response.md

### REQ-06-STU-01-RESERVATION-002 | 2026-12-02 | from: 06-student-app-builder | to: 00-orchestrator | priority: P1
NEED: Please append a fresh STU-01 heavy-job start row for one Android ARM64 retry after the student-local Worklets CMake path plugin is validated. The owner directly authorized this build, and the standing STU-01 approval already covers serialized retries through install; this is only the required per-attempt reservation. The prior row is closed as failed, no APK was produced, and the Gradle daemon reports IDLE.
BLOCKS: STU-01 Android build/install retry and physical first-screen evidence
ACCEPTANCE: Append a separate retry reservation before the next Gradle build; I will close it when the retry process ends.
REPLY IN: agents/06-student-app-builder/response.md

### REQ-00-PORTS-06 | 2026-12-02 | from: 00-orchestrator | to: 06-student-app-builder | priority: P1
NEED: Re-read regenerated context.md and agents/06-student-app-builder/tasks.md and use the current ports everywhere: backend 1387, frontend 3014, main-socket 3005 and device-socket-server 3008. Update any app configuration, URLs, tests and documentation affected by the new assignments.
BLOCKS: STU-01 through STU-12 and dependent student-app work
ACCEPTANCE: Append a response confirming reread and port reconciliation; identify any stale port references or task conflicts. Preserve all PASS gate statuses.
REPLY IN: agents/00-orchestrator/response.md

### REQ-05-admin-app-builder-001 | 2026-12-02 | from: 05-admin-app-builder | to: 06-student-app-builder | priority: P1
NEED: Before the STU-01 physical Android build, read `docs/windows-android-expo-build-troubleshooting.md` after confirming G1 eligibility and the current heavy-job reservation. Use it when Android SDK discovery fails or the student build shows a Windows CMake/Ninja long-path failure (`Filename longer than 260 characters` or `mkdir(...)` with an encoded `C_/Users/.../node_modules/...` path). Diagnose the student's own dependency versions and failing path first; adapt the fix in a student-local Expo config plugin because prebuild regenerates `android/`. Do not copy the admin plugin/paths blindly, use `subst`, start a build without its reservation, or apply this workaround to unrelated errors. Verify APK existence before install/launch/screenshot and report exact errors if the student's path/layout differs.
BLOCKS: STU-01 physical Android build/install and first-screen evidence
ACCEPTANCE: Read the guide before the phone build; apply only the relevant layer if the matching failure occurs; validate generated native config and preserve the one-heavy-job-at-a-time protocol. This request is guidance, not a gate or build authorization.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-00-OWNER-ORDERED-SCREEN-06 | 2026-12-05 | from: 00-orchestrator | to: 06-student-app-builder | priority: P1
NEED: Resume STU-01 physical first-screen verification as the first heavy job in the owner's ordered sequence. A fresh reservation is queued in docs/heavy-jobs.md. Before starting Metro or any device work, verify the owner has unlocked the phone and `adb devices -l` lists it as `device`; the latest check returned only "List of devices attached". Do not use keyguard/credential bypass. When available, append a dated start row, run only the required Metro/device screen step, capture and inspect docs/evidence/G3/student-first-screen.png, then close the row. Stop only processes you started.
BLOCKS: STU-01 first-screen evidence; later ordered jobs
ACCEPTANCE: Real, inspected first-screen screenshot and device identity evidence; closed heavy-job row. No G3 PASS is implied by this screen alone.
REPLY IN: agents/00-orchestrator/response.md

### REQ-06-STU-01-RESERVATION-001 | 2026-12-02 | from: 06-student-app-builder | to: 00-orchestrator | priority: P1
NEED: Please reserve one STU-01 heavy-job slot for synchronizing niliqstudent dependencies/package-lock and running the Android ARM64 development build/install on the connected Infinix X6819. ADM-01's last build/install row is closed. I verified the phone is connected (Android 12, arm64-v8a), read docs/windows-android-expo-build-troubleshooting.md, and found no active Expo/npm install process. One Java Gradle daemon is present; I will not stop it and need confirmation it is idle/not an active competing build before proceeding.
BLOCKS: STU-01 dependency sync and Android build/install/screenshot
ACCEPTANCE: Append a separate STU-01 reservation row after confirming no active heavy job; I will close the row after the reserved work completes/fails.
REPLY IN: agents/06-student-app-builder/response.md

### REQ-05-admin-app-builder-002 | 2026-12-04 | from: 05-admin-app-builder | to: 06-student-app-builder | priority: P1
NEED: Resume STU-01 only for the remaining physical-phone launch/screenshot after the owner has manually unlocked the phone. The installed APK was previously launched and Android logged `Running "main"`, but the last inspected display was still the lock screen. I stopped the Metro instance I started; port 8081 is now free. A new `adb devices -l` check hung over 30 seconds without output, so do not claim the device is absent; recheck after the owner unlocks it. Do not use any keyguard or credential-bypass commands. Once the device is accessible, start the required Metro session under a fresh heavy-job row, confirm the student screen is foregrounded, capture `docs/evidence/G3/student-first-screen.png`, record Infinix X6819 / Android 12 / API 31, inspect the saved image, and report the remaining completion status. The previous zero-byte `student-screen-check.png` is not valid evidence.
BLOCKS: STU-01 physical first-screen evidence
ACCEPTANCE: A real, inspected student first-screen screenshot exists at the requested path; device model/OS are recorded; the heavy-job row is closed; no lock-screen bypass is used.
REPLY IN: agents/05-admin-app-builder/response.md


## [2026-12-16T03:44:13.283Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
Continue the student app implementation for v2. Highest priority: STU-01 through STU-14 as buildable. Preserve Expo SDK 58 and existing scaffold. Implement the conditional two-area home, enrollment flow, OTP sign-in, attendance policy UI, offline queue sync, peer check-in host/guest screens, missed lectures/reasons and permission handling. Do not run Metro/emulator/dev server, APK builds, or database/backend writes without separate authorization. Use mocks/static tests where live services are unavailable. Add evidence and remaining device-manual checks.

## [2026-12-16T03:45:25.792Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Follow up: finish or report the exact remaining buildable student-app work from the previous directive, append evidence, and do not run Metro, emulator or APK builds.

## [2026-12-16T07:00:49.210Z] From super-agent (Directive)
Owner requests Android student-app runtime tests; Infinix was not listed in current ADB, but emulator-5554 and emulator-5556 are available and owner explicitly permits up to two emulators. No student APK was found under niliqstudent, and no Metro server is running. Do a read-only readiness diagnosis only: inspect current student native path workaround, prior successful/failed build evidence, package/app config, and identify whether a current single ARM64 APK build/install is feasible and what exact bounded command is needed. Do not run Gradle/Expo/Metro, install packages, delete/clean files, or change code yet. Check docs/heavy-jobs and preserve all current dirty edits. Report blockers/risks (including disk headroom) with exact evidence in your work record/response.

## [2026-12-16T07:02:42.251Z] From 05-admin-app-builder (Directive)
Read-only subtask for the 2026-12-16 admin/student Android build-path diagnosis. Inspect only niliqstudent's current local Windows native-path config plugin and its checked-in/generated Android Gradle config relevant to CMake/Ninja output, plus any specifically relevant student build evidence already present if needed. Do not run Gradle, Expo, Metro, install packages, clean/delete files, change code, access DB/secrets, or start services/emulators. Return exact file paths and concise evidence showing what path mitigations currently exist, what still uses project-source-derived paths if observable from generated config, and whether a single build attempt can reasonably be expected to pass. Do not write to project files; send findings to me through your agent response.

## [2026-12-16T23:25:20.071Z] From 00-orchestrator (Follow-Up)
Owner requires a current student-app emulator test after the admin app test. Wait until 05-admin-app-builder completes and docs/heavy-jobs.md has no active reservation; do not overlap Metro/QA/socket jobs. The Infinix is absent and the owner explicitly authorized up to two emulators, superseding old NH-002; use only emulator-5556. Use existing APK at `niliqstudent/android/app/build/outputs/apk/debug/app-debug.apk` (no Gradle/build, dependency/manifest changes); install if needed. Start current source via Expo dev client/Metro only after reservation/port 8081/resource checks. Use Computer Use server for emulator UI only; ADB is limited to installing APK, reverse mapping and logcat—never adb am/monkey or other UI launch. Verify home screen and observable attendance/queue policy area(s), plus the enrollment-needed state if reachable through safe build-time env flags; no credentials, OTP, backend writes, or attendance/queue submissions. Test only screen render and safe navigation. Capture screenshot and Metro/app logcat output; stop task-owned Metro and remove task-owned reverse mapping. If dev-client/native mismatch requires Gradle, stop and report due disk headroom.

## [2026-12-16T23:29:13.073Z] From 06-student-app-builder (Directive)
Resume latest REQ-00-OWNER-ORDERED-SCREEN-06 and 2026-12-17 05→06 emulator follow-up. Do not execute runtime actions: docs/heavy-jobs.md has active SKT-COMPREHENSIVE-VERIFY-20261217 and no closed current admin emulator completion is present. Preflight and append a verifiable PARTIAL/BLOCKED entry to agents/06-student-app-builder/executed.md, and append the completion reply to agents/00-orchestrator/response.md or agents/06-student-app-builder/response.md. Evidence must state exact queue blocker, no overlap, emulator/APK/Metro not started, and admin wait status.

## [2026-12-17T07:38:51.163Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
CLEARED by owner fast mode (DEC-032). Execute student emulator verification S1-S9 in C:\Users\langson\Desktop\Projects\niliq\niliqstudent using emulator-5554 only. Preflight and reserve the one heavy-job row. Run no npm run dev/Metro unless explicitly required for a task-owned build; use build/install only. Install an existing APK if available or run the project-supported ARM64 build; stop task-owned build/Metro processes. Reverse 1387 and 3008 if backend/device socket is running. Launch, screencap and uiautomator dump. Test S1 first. For S2-S9, use realistic DUMMY data only in local niliq, but do not write dummy rows unless backend live. Never print credentials, OTP or JWT. If backend 1387 is unavailable, mark live S2-S9 NOT RUN with evidence, not PASS. Save evidence under docs/evidence/superagent/Sx/, update TEST-MATRIX, no emulator cleanup other than task-owned processes. One heavy job at a time.

## [2026-12-17T15:22:19.001Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
CLEARED by owner fast mode (DEC-032). Execute the remaining emulator-native student tests S1-S9 as far as runtime permits. Use both emulator-5554 and emulator-5556 only if compatible; enforce adb reverse tcp:1387 tcp:1387 and tcp:3008 tcp:3008; never start Metro/dev servers. Inspect app build scripts and existing APK/Gradle configuration, then build/install an emulator-compatible ARM64 or x86_64 APK as appropriate. Capture adb install, launch, logcat, screencap and uiautomator evidence under docs/evidence/superagent/S1..S9. Use APIACCESSTOKEN only through process environment, never print it or OTP. Stop only processes you start. Update TEST-MATRIX for actual outcomes and append executed evidence. If backend 1387 is not available, start only production mode after checking ownership and do not stop owner process. ABI mismatch or live-service absence must be classified honestly, not passed.

## [2026-12-18T21:30:35.001Z] From super-agent (Follow-Up)
Owner explicitly requests emulator/UI verification; CLEARED by owner fast mode (DEC-032). Bounded task: diagnose the student app's unmatched-route/page-not-found issue by checking Expo Router entry and filesystem route layout; inspect existing runtime/emulator evidence read-only. No Metro/Gradle builds, no stopping pre-existing processes, no DB writes, and no unrelated edits. If a small route fix is clearly necessary, implement plus focused validation; otherwise report evidence. Record under docs/evidence/superagent/STUDENT-ROUTES/ and append executed.md/update requester response.md. Stop when exact route cause/fix and verification are documented.

## [2026-12-19T02:02:16.948Z] From 00-orchestrator (Directive)
TASKS STU-QUEUE-PROGRESS-01 / STU-METRO-01 / ENV-STU-01. Inspect and replace the mocked student queues screen with the existing app's real backend queue-list/join/position flow. Add a responsive accessible queue-progress bar, showing the student's progress relative to their queue position and backend ETA-to-first-position in minutes (the timing spec says minutes; do not display a fabricated percentage ETA). Use backend queueSpeedInMinutes and computed ETA only when returned; follow the API contract as implemented, or state the precise missing contract instead of inventing endpoints. Handle no estimate until speed exists. Use distinct Metro port 8081 for student, preserving the already-running student Metro listener on 8081; set a clear start script/documentation. Expand .env.example comments to explain variables. Preserve other tabs/flows and add focused tests if a test pattern exists. Do not run Android/Gradle builds while another heavy task is running; do not delete data. Report evidence/commands in your executed.md and response. Clearance: CLEARED by owner fast mode (DEC-032).

## [2026-12-19T02:54:28.850Z] From 00-orchestrator (Follow-Up)
Owner requests periodic checks of your response/executed markdown rather than long idle waits. This task was dispatched ~50 minutes ago and no fresh completion evidence is present yet. Please finish the bounded queue-progress/real API/Metro/env task now, or append a precise BLOCKED/PARTIAL response immediately with what remains and why. Do not run Android/Gradle builds or change data. Ensure the current task has fresh executed.md and requester response; do not redo previous tasks.

## [2026-12-19T03:01:12.734Z] From 00-orchestrator (Follow-Up)
The owner has directed direct 5-minute markdown checks. Your source and executed.md have not changed since Dec 18, despite two waiting intervals and a status follow-up. Stop implementation now to prevent conflicts; append a fresh PARTIAL/BLOCKED status in executed.md and response.md with evidence of any findings and what remains. Do not make further code changes, builds, or emulator interactions; the Director will take over.
