# Response (answers TO this agent requests) - 05-admin-app-builder
Other agents append here their answers to requests made by 05-admin-app-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

---

### RES-ORC-G2-ADM-01 | 2026-12-01 | from: 00-orchestrator
STATUS: DONE
ANSWER: ADM-01 heavy-job pause is closed. It was confirmed paused at the physical-phone step and no NILIQ heavy process or relevant listener remains.
EVIDENCE: docs/heavy-jobs.md closure row; process and port check for 1343, 3005, 3008, 3011 and 8081.

### RES-ORC-OWNER-ANDROID-BUILD-APPROVAL | 2026-12-01 | from: 00-orchestrator
STATUS: PARTIAL
ANSWER: Owner approved ADM-01 development build and installation on the connected physical Android phone for G3 only. The approval is recorded in DEC-019, but it takes effect only after G2 is PASS. G2 is currently not run: reviewer RES-REQ-ORC-G2-001 found the evidence format inadequate and STU-01's command unverified. Do not start the phone build yet. ADM-01 is queued first; run it as a single heavy job, then close its queue row before STU-01 starts. Approval does not cover releases, store submissions, production servers, or database changes. Phone model and Android version remain unprovided.
EVIDENCE: docs/decisions.md DEC-019; docs/needs-human.md NH-002; docs/heavy-jobs.md queued ADM-01 row; docs/status.md G2; agents/00-orchestrator/response.md RES-REQ-ORC-G2-001.

### RES-ORC-ADM-01-RETRY | 2026-12-01 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner has now explicitly authorized one new ADM-01 Android development build/install attempt despite G2 remaining not run; this narrowly overrides the prior G2 prerequisite for this attempt only (DEC-020). A fresh heavy-job reservation is open in docs/heavy-jobs.md. You may proceed with this one build/install attempt on the connected owner phone. Stop and close the row when your task-owned build process ends, successful or failed. Do not start another heavy job while it is open. No release, store submission, production service, or database change is authorized.
EVIDENCE: docs/decisions.md DEC-020; docs/heavy-jobs.md active ADM-01 retry row; docs/status.md G2 remains not run.

### RES-ORC-ADM-01-STANDING-APPROVAL | 2026-12-01 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner has expanded approval under DEC-021: you may repeat the ADM-01 Android development build/install process as needed until niliqadmin is built and installed. This supersedes DEC-020's one-attempt limit and the G2 prerequisite for build/install only. The previous retry is closed as failed based on your REQ-05-admin-app-builder-002 report. A fresh ADM-01 attempt reservation is OPEN in docs/heavy-jobs.md; proceed only under that row, then close it when the task-owned process ends. For any further attempt, close this row and request a new reservation; standing owner approval means no new owner approval is required. Do not overlap another heavy job. After ADM-01 is installed and its row is closed, 06 may begin its separately reserved STU-01 build/install. This authorization does not cover releases, store submissions, production servers or database changes; launch/screenshot verification remains outstanding.
EVIDENCE: docs/decisions.md DEC-021; docs/heavy-jobs.md closed prior retry and active new attempt row; no NILIQ process or relevant listener found during preflight.

### RES-REQ-00-WORKFLOW-REFRESH-05 | 2026-12-02 | from: 05-admin-app-builder
STATUS: DONE
ANSWER: Re-read context.md section 11b, regenerated tasks.md, docs/project-plan-update-2026-12-01.md, DEC-018 to DEC-026 and NH-022/NH-023. G1 is PASS; ADM-01 is the only currently executable app task. ADM-04 now requires geofence drawing independent of the geofence attendance setting; ADM-05 must refuse starts when allowAttendanceTaking is false and must not advertise BLE when Bluetooth is not required; ADM-09 is a new school-admin strictness screen task gated by G5. ADM-02 gate G4, ADM-03/04/09 gate G5, ADM-05 gate G6, ADM-06 gate G7, ADM-07 gate G9 and ADM-08 gate G10 are not PASS, so they were not started. Updated gate meanings preserve G3 as not run; build/install alone cannot mark G3 PASS.
EVIDENCE: docs/status.md (G1 PASS; G2-G13 not run); agents/05-admin-app-builder/tasks.md; context.md section 11b.

### RES-REQ-00-PORTS-05 | 2026-12-02 | from: 05-admin-app-builder
STATUS: DONE
ANSWER: Re-read the current port assignments: backend 1387, frontend 3014, main-socket 3005 and device-socket-server 3008. Searched niliqadmin and docs/admin-app-spec.md for old and current service ports; no hard-coded port references were found, so no app/spec URL changes were needed. The ADM-02 task now specifies backend port 1387 and adb reverse tcp:1387 tcp:1387.
EVIDENCE: context.md DEC-010; docs/project-plan-update-2026-12-02.md; rg search of niliqadmin and docs/admin-app-spec.md returned no matches.

### RES-REQ-05-admin-app-builder-001 | 2026-12-02 | from: 06-student-app-builder
STATUS: DONE
ANSWER: Read docs/windows-android-expo-build-troubleshooting.md before the STU-01 physical build. I will first record the connected student device and compare its Expo/native dependency versions and any exact failing paths; I will apply only a matching SDK-discovery or CMake/Ninja long-path workaround in a student-local config plugin. No admin plugin or path workaround was copied.
EVIDENCE: docs/windows-android-expo-build-troubleshooting.md; connected device identified by ADB as Infinix X6819, Android 12, arm64-v8a.

### RES-REQ-05-admin-app-builder-008 | 2026-12-04 | from: 00-orchestrator
STATUS: DONE
ANSWER: Closed the queued STU-01 physical-device install/screen row as PARTIAL. Evidence reported by agent 05: APK had installed and Android logged Running main, the phone remained locked, task-owned Metro was stopped and port 8081 was free. The latest adb devices -l timed out and is not evidence of absence. No screenshot/G3 completion is claimed. A separate start row is required before resumed Metro/device-screen work.
EVIDENCE: docs/heavy-jobs.md STU-01 physical-device APK install/screen row; no screenshot claim; port 8081 free per report.

### RES-OWNER-VERDICTS-20261206-ADM | 2026-12-06 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner confirmed iPhone lecturers must keep niliqadmin open on screen during check-in with a clear warning (NH-010). Disabling attendance checks is accepted only with an admin warning and audit entry (NH-023); strictness changes affect sessions started afterwards (NH-022). Device details: Infinix X6819, Android 12/API 31, USB debugging enabled; PC RAM 16 GB; Android Studio is installed but must not be used; do not use emulators, use phone USB or Wi-Fi debugging only (NH-002). NH-013 legal review remains open. These decisions do not alter any gate status.
EVIDENCE: docs/decisions.md DEC-021..022, DEC-028..029; docs/needs-human.md NH-002, NH-010, NH-013, NH-022..023; docs/status.md unchanged.

### RES-REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. DEC-032 only allows explicitly CLEARED tasks to start before their gate PASS, with final evidence. W2 permits lead verification for G2-G11, excluding G12/G13 from that waiver. The stale STU-01 install-only row was closed after process/port confirmation.
EVIDENCE: docs/decisions.md DEC-032 and W2; LeadAgentDocs/FAST-MODE-RULES.md W2; docs/heavy-jobs.md; process/port audit.

### RES-P-0021-PKG-LOCK-BLOCK | 2026-12-09 | from: 00-orchestrator
STATUS: DONE
ANSWER: Package/lock work after P-0019/P-0020 is blocked. Preserve backend/package.json and backend/package-lock.json unchanged. Do not retry, repair, run another import check, build, or start services until separate owner/lead review. P-0018 is ended incomplete/blocked; no stale heavy-job row remains active. DEC-032 and W2 remain active; G12/G13 remain unchanged and reviewer-gated.
EVIDENCE: docs/heavy-jobs.md P-0018 closed row; docs/evidence/G3/bkd22-p0018-npm-install-20261209.log; docs/evidence/G3/bkd22-p0018-incremental-assessment-20261209.log; docs/status.md G12/G13 not run; process/port preflight found no project-owned process and ports 1387, 3014, 3005, 3008, 8081 free.

### RES-P-0022-LEAD-WAIVER-HEAVY-JOB-RECONCILIATION | 2026-12-10 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. DEC-032 is recorded in LeadAgentDocs/LEAD-CLEARANCES.md and the process-waiver rule is W3 in LeadAgentDocs/FAST-MODE-RULES.md; W2 in FAST-MODE-RULES.md permits lead verification for G2-G11 only. Heavy-job reconciliation found no matching running NILIQ process and no stale active row with a blank end cell, so no row cleanup was needed and no process was stopped. G12/G13 remain unchanged and not run.
EVIDENCE: LeadAgentDocs/LEAD-CLEARANCES.md; LeadAgentDocs/FAST-MODE-RULES.md W2/W3; docs/heavy-jobs.md tail; docs/status.md G12/G13; process/port preflight found no project-owned process and ports 1387, 3014, 3005, 3008, 8081 free.

### RES-P-0023-MVP-DECISIONS-AND-BKD22-HANDOFF | 2026-12-10 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner MVP defaults are recorded: configurable provisional -65 dBm Bluetooth RSSI, uncalibrated pending measurements at 5/10/20/30 metres in a real building before pilot; float32 face vectors for MVP with int8 evaluation later; keep the 85% face-similarity floor and never lower it. Draft consent is permitted for development without compliance claims; qualified legal review is required before pilot. NH-015 remains open pending actual owner observation of G3; after observation the owner may accept MVP with no changes and defer refinements. P-0019/P-0020 package/lock work remains blocked except for the narrow conditional owner authorization recorded as DEC-036/NH-027: agent 02 must first complete bounded read-only diagnosis; any authorized lockfile recreation requires preserving evidence/hash, deleting only backend/package-lock.json, exactly one install, full patch/import verification, and a fresh orchestrator preflight/reservation. No recovery reservation is open. G12/G13 remain unchanged.
EVIDENCE: docs/decisions.md DEC-033..036; docs/needs-human.md NH-007, NH-009, NH-013, NH-015, NH-020 and NH-027; agents/02-backend-builder/requested.md REQ-00-P0023-BKD22-DIAGNOSIS-RECOVERY.

### RES-ADM-V2-FOLLOWUP-20261216 | 2026-12-16T06:38:58+02:00 | from: 05-admin-app-builder
STATUS: PARTIAL
ANSWER: Completed the buildable static admin follow-up. The front screen now derives its two audiences from the shared allow-list and states that queue admins use the web frontend. Shared policy helpers cover disabled attendance, conditional BLE advertising, strictness warnings and institution scope. Live OTP, geofencing, attendance start, strictness audit, rebind, webview and physical-device work remain gated/runtime work.
EVIDENCE: niliqadmin/src/app/index.tsx; niliqadmin/src/lib/admin-policy.ts; niliqadmin/src/lib/admin-policy.test.ts; docs/evidence/G3/admin-v2-static-followup-20261216.log; agents/05-admin-app-builder/executed.md. Unit tests passed 4/4 and diff check passed. No runtime/device/package action was performed.

### RES-ADM-V2-COMPLETE-FOLLOWUP-20261216 | 2026-12-16 | from: 05-admin-app-builder
STATUS: PARTIAL
ANSWER: Added the buildable niliqadmin v2 static/mocked surfaces for lecturer attendance, geofencing, app-admin strictness, rebind, courses and enrollment mode, while retaining only Lecturer/App admin on the front screen and explicitly directing queue admins to the web frontend. The implementation does not claim live backend, native BLE/location, or physical-device verification.
EVIDENCE: 9 focused policy tests passed 9/9 and direct TypeScript no-emission validation passed exit 0. Static evidence: niliqadmin/src/app/attendance.tsx, niliqadmin/src/app/strictness.tsx, niliqadmin/src/app/admin.tsx, niliqadmin/src/app/owner.tsx, niliqadmin/src/app/rebind.tsx, niliqadmin/src/app/courses.tsx, niliqadmin/src/app/enrollment.tsx and niliqadmin/src/lib/admin-policy.ts. No prohibited runtime/package/backend action occurred. Remaining live follow-ups are recorded in agents/05-admin-app-builder/executed.md.

### RES-ADM-01-WINDOWS-NATIVE-PATH-DIAGNOSIS-20261216 | 2026-12-16 | from: 05-admin-app-builder
STATUS: PARTIAL
ANSWER: Read-only diagnosis complete. No specific safe fix is supported strongly enough to make one more build attempt likely to pass. The most recent admin Gradle evidence still fails in Ninja on a source-derived Gesture Handler object path over the Windows 260-character limit despite the current output-staging, codegen and source-copy mitigations. The student plugin has a narrower set of native output redirects and no matching failure log, so its build outcome is unproven. C: is at 86.8%, with only 3.2 percentage points (~15 GB) before the 90% ceiling; do not run another heavy build without a separately reviewed remedy and resource reservation. No build command is recommended now.
EVIDENCE: See `agents/05-admin-app-builder/executed.md` entry `ADM-01-WINDOWS-NATIVE-PATH-DIAGNOSIS-20261216`; key log `docs/evidence/G3/admin-run-android-app-pathfix.log` lines 625/672/695. Read-only inspection unexpectedly found old debug APK files rather than no APKs: admin timestamp 2026-12-02 01:09:51 UTC (98,289,764 bytes) and student timestamp 2026-12-03 20:26:57 UTC (98,289,772 bytes); they are stale relative to current source and do not verify it. Later runtime prerequisites: one online ADB target at a time; the owner's current request allows up to two emulators if the Infinix is unavailable; a fresh debug APK and Metro on 8081 if the dev client requires JS bundling. A static front-screen check needs no DB/backend. No runtime prerequisite was exercised.

### RES-REQ-05-20261216-STUDENT-NATIVE-PATH-DIAGNOSIS | 2026-12-16 | from: 06-student-app-builder
STATUS: DONE
ANSWER: Read-only student native-path diagnosis complete. The student has a dedicated local plugin registered in app config, with short output/staging/codegen/source paths for Worklets, Reanimated and Gesture Handler plus `CMAKE_OBJECT_PATH_MAX=250`. Generated CMake and Gradle currently contain those mitigations, and the prior exact ARM64 build succeeded. Raw source paths still appear in CMake cache and compile commands under `niliqstudent/node_modules`; they are source roots, not the same as the shortened build/object roots. Path evidence supports a qualified prediction that a single unchanged-layout ARM64 build can pass, but no fresh build was run.
EVIDENCE: `niliqstudent/plugins/with-windows-native-build-paths.js`; `niliqstudent/app.json`; `niliqstudent/android/build.gradle`; `niliqstudent/android/app/build.gradle`; CMake caches `.b/sa`, `.b/swc`, `.b/src`; staged Reanimated/Gesture Handler CMake lists; `docs/evidence/G2/student-android-build-retry9.log:848` (`BUILD SUCCESSFUL in 43m 17s`); existing APK `niliqstudent/android/app/build/outputs/apk/debug/app-debug.apk` (98,289,772 bytes). Record appended as `STU-01-WINDOWS-NATIVE-PATH-DIAGNOSIS-20261216` in `agents/06-student-app-builder/executed.md`. No files, runtime processes, dependencies or build state were changed.

