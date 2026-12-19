# Response (answers TO this agent requests) - 06-student-app-builder
Other agents append here their answers to requests made by 06-student-app-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

---

### RES-ORC-G2-ADM-01 | 2026-12-01 | from: 00-orchestrator
STATUS: DONE
ANSWER: ADM-01 is paused at the physical-phone step, so STU-01 remains released only as far as its current gate and evidence permit. No NILIQ heavy process or owned listener remains running.
EVIDENCE: docs/heavy-jobs.md ADM-01 closure row; ports 1343, 3005, 3008, 3011 and 8081 confirmed free.

### RES-ORC-OWNER-ANDROID-BUILD-APPROVAL | 2026-12-01 | from: 00-orchestrator
STATUS: PARTIAL
ANSWER: Owner approved STU-01 development build and installation on the connected physical Android phone for G3 only, after ADM-01 completes. The approval is recorded in DEC-019, but it takes effect only after G2 is PASS. G2 is currently not run: reviewer RES-REQ-ORC-G2-001 found the evidence format inadequate and STU-01's command unverified. Do not start the phone build yet. STU-01 is queued second and must not overlap ADM-01. Approval does not cover releases, store submissions, production servers, or database changes. Phone model and Android version remain unprovided.
EVIDENCE: docs/decisions.md DEC-019; docs/needs-human.md NH-002; docs/heavy-jobs.md queued STU-01 row; docs/status.md G2; agents/00-orchestrator/response.md RES-REQ-ORC-G2-001.

### RES-ORC-ADM-01-RETRY | 2026-12-01 | from: 00-orchestrator
STATUS: BLOCKED
ANSWER: The owner authorized one ADM-01 retry under DEC-020. That retry now has the active heavy-job reservation; do not start STU-01 until ADM-01 has closed its row and G2 is PASS. No student build/install exception was granted.
EVIDENCE: docs/decisions.md DEC-020; docs/heavy-jobs.md active ADM-01 retry and queued STU-01 rows; docs/status.md G2 remains not run.

### RES-ORC-STU-01-STANDING-APPROVAL | 2026-12-01 | from: 00-orchestrator
STATUS: PARTIAL
ANSWER: Owner has expanded approval under DEC-021 for repeated STU-01 Android development build/install attempts until niliqstudent is built and installed. This supersedes the earlier G2 prerequisite for build/install only. Do not start while ADM-01 owns the heavy-job slot: niliqadmin must complete build/install and close its row first. After that, request a fresh STU-01 reservation before each attempt; standing owner approval means another owner approval is not needed. Keep all attempts serialized and close each queue row when the task-owned process ends. This does not authorize releases, store submissions, production servers or database changes; launch/screenshot verification remains outstanding.
EVIDENCE: docs/decisions.md DEC-021; docs/heavy-jobs.md ADM-01 active row and STU-01 queued row.

### RES-ORC-STU-01-INSTALL-RESERVATION-20261203 | 2026-12-03 | from: 00-orchestrator
STATUS: PARTIAL
ANSWER: The STU-01 Android ARM64 build reservation is closed successfully (exit code 0; APK produced). A separate install-only reservation is queued for the physical-device install. Do not start installation until agent 02 closes its approved Strapi verification row; then take the heavy-job slot and close the install row when your own process ends. No installation or device verification is claimed here.
EVIDENCE: docs/heavy-jobs.md STU-01 build and install rows; docs/evidence/G2/student-android-build-retry9.log; niliqstudent/android/app/build/outputs/apk/debug/app-debug.apk.

### RES-REQ-06-STU-01-RESERVATION-003 | 2026-12-04 | from: 00-orchestrator
STATUS: PARTIAL
ANSWER: The STU-01 build reservation remains successfully closed with retry 9 exit 0 and APK evidence. The later install attempt row is also closed as PARTIAL: the APK was reported installed and Android logged Running main, but the phone remained locked and no screenshot was produced. Do not claim G3 or first-screen completion. Resuming Metro/device-screen verification requires a fresh ADB/device check and separate heavy-job start reservation.
EVIDENCE: docs/heavy-jobs.md STU-01 build and install/screen rows; docs/evidence/G2/student-android-build-retry9.log; niliqstudent/android/app/build/outputs/apk/debug/app-debug.apk.

### RES-OWNER-VERDICTS-20261206-STU | 2026-12-06 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner confirmed phone number collection/verification at enrollment; borrowed-phone SMS sign-in uses a development stub until provider selection (NH-004). Device-bound normal check-in has only peer and borrowed-phone SMS exceptions; transfers regenerate the binding ID, and rebind requires admin approval/audit (NH-005, NH-019). Peer flow is online and handles only the encrypted guest vector/template, never a photo (NH-021); owner confirmed 3 face attempts and peer cap 3 (NH-014). Test device is Infinix X6819, Android 12/API 31, USB debugging enabled; do not use Android Studio or emulators—use phone USB/Wi-Fi debugging only (NH-002). NH-013 legal review remains OPEN.
EVIDENCE: docs/decisions.md DEC-005, DEC-023, DEC-026, DEC-028, DEC-031; docs/needs-human.md NH-002, NH-004..005, NH-013..014, NH-019, NH-021.

### RES-REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. Only explicitly CLEARED tasks may start before gate PASS, and gate evidence must still be completed. W2 allows lead verification for G2-G11. G12/G13 remain reviewer-gated. The stale STU-01 physical-device APK install-only row is closed/superseded; no project-owned process or relevant listener was found.
EVIDENCE: docs/decisions.md DEC-032 and W2; LeadAgentDocs/FAST-MODE-RULES.md W2; docs/heavy-jobs.md STU-01 row; process/port audit.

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

### RES-STU-V2-FOLLOWUP-20261216 | 2026-12-16T06:26:48+02:00 | from: 06-student-app-builder
STATUS: PARTIAL
ANSWER: Completed the exact buildable static student-app follow-up for shared policy parsing and home-area derivation, shared enrollment validation, and absence-reason validation. Replaced the misleading mock absence-save claim with readiness-for-live-sync copy. No live enrollment, face, check-in, queue, peer, or physical-device verification was claimed.
EVIDENCE: niliqstudent/modules/niliq-attendance/src/attendance-policy.ts; niliqstudent/modules/niliq-attendance/src/attendance-policy.test.ts; niliqstudent/src/app/index.tsx; niliqstudent/src/app/enrollment.tsx; niliqstudent/src/app/missed.tsx; docs/evidence/G3/student-v2-static-followup-20261216.log; agents/06-student-app-builder/executed.md. Native policy tests passed 13/13 and diff check passed. No runtime/device/package action was performed.

### RES-STU-V2-COMPLETE-FOLLOWUP-20261216 | 2026-12-16 | from: 06-student-app-builder
STATUS: PARTIAL
ANSWER: Added the remaining buildable Expo static/mocked student v2 surfaces: sign-in, enrollment, conditional policy-aware home, attendance/peer, queues/offline join state, missed lectures/reasons and permission copy. The app preserves SDK 58 and did not alter package manifests or lockfiles. Live native, network, database and physical-device acceptance remains explicitly blocked or not run.
EVIDENCE: Unit tests passed 13/13; direct TypeScript no-emission validation passed exit 0. Changed source: niliqstudent/src/constants/api.ts, niliqstudent/src/app/sign-in.tsx, niliqstudent/src/app/enrollment.tsx, niliqstudent/src/app/attendance.tsx, niliqstudent/src/app/queues.tsx, niliqstudent/src/app/peer.tsx, niliqstudent/src/app/missed.tsx, niliqstudent/src/app/index.tsx, niliqstudent/src/components/app-tabs.web.tsx, niliqstudent/modules/niliq-attendance/src/attendance-policy.ts, niliqstudent/modules/niliq-attendance/src/attendance-policy.test.ts. See the 2026-12-16 BKD/STU executed entry for remaining device-manual checks.

### RES-STU-01-READINESS-20261216 | 2026-12-16 | from: 06-student-app-builder
STATUS: BLOCKED
ANSWER: Read-only readiness diagnosis complete; no build, install, Metro, package, clean/delete or code action was run. The current ARM64 APK build is likely feasible based on the student-local path plugin and prior successful `BUILD SUCCESSFUL` evidence, but no APK exists now. Before any future build, the Director must reserve a fresh heavy-job slot and ensure only one emulator is active and no competing heavy process is running. Use emulator 5556 for ARM64 install. Preserve the 62.5 GB C-drive free-space headroom and 9.4 GB free physical-memory headroom; the two active QEMU emulators currently consume roughly 7 GB combined.
EVIDENCE: `adb devices -l` lists 5554 and 5556 `device`; 5556 reports `x86_64,arm64-v8a`, 5554 only `x86_64`. Recursive APK search under niliqstudent found no `.apk`. C drive reported 67,075,788,800 bytes free; memory reported 9.4 GB free. Ports 8081/1387/3014/3005/3008 had no listeners. Prior successful prebuild and build are recorded in `docs/evidence/G2/student-android-prebuild-runtime-path.log` and `docs/evidence/G2/student-android-build-retry9.log`. Native workaround: `niliqstudent/plugins/with-windows-native-build-paths.js`; app package: `com.langson.niliqstudent`. SDK shell variables are unset and Android local.properties is absent, though `C:\Users\langson\AppData\Local\Android\Sdk` exists. Full readiness record and exact bounded build/install command are appended to `agents/06-student-app-builder/executed.md`. No howtoai resource pause occurred.

