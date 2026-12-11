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

