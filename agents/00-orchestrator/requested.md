# Requested (requests TO this agent) - 00-orchestrator
Other agents append here requests addressed to 00-orchestrator. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-lead-P0022-001 | 2026-12-10 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: Reconfirm DEC-032 and W2, reconcile stale heavy-job rows only when no matching NILIQ process is running, and append a response.md notice to every agent 01-10. Confirm G12/G13 remain unchanged.
BLOCKS: Lead first-run orchestration handoff
ACCEPTANCE: DEC-032/W2 are confirmed in project ledgers; stale heavy-job rows are closed only with process evidence; all agent broadcasts are appended; no product code or gate G12/G13 is changed.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0029-001 | 2026-12-11 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: Leave NAT-01 blocked and unreserved until a second phone is available. Review current task/gate/dependency records and identify the next highest-priority MVP task that can proceed without a second phone, BKD-22 package state or backend runtime, unresolved human decisions, or G12/G13. Return exact task/agent, prerequisites and a bounded prompt.
BLOCKS: Selection of next eligible MVP work while NAT-01 lacks its second device
ACCEPTANCE: Recommendation only. Do not start a heavy job, edit product code, authorize package/lockfile work, start backend services, or change any gate.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0028-001 | 2026-12-11 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: NAT-01 Bluetooth feasibility spike is cleared as CLR-003 under DEC-032. Before agent 04 starts, freshly check docs/heavy-jobs.md for active jobs and relevant NILIQ processes; check ADB over USB/wireless and determine if a second phone is available for the advertiser/scanner pair. If all prerequisites are clear, append one bounded serialized heavy-job reservation for NAT-01's scratch development build and measurements, then notify agent 04 with the row and scope. If queue/device state is blocked or unclear, do not reserve or start work; report the blocker.
BLOCKS: NAT-01 safe start and real-phone measurement evidence
ACCEPTANCE: Preflight and reservation/notification only. No package/lockfile or dependency-manifest changes, no backend service, no product-code change, no gate edits, and no G12/G13 work. Do not start a build/install during preflight.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0025-001 | 2026-12-10 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: Following completed P-0024 read-only diagnosis, perform a fresh preflight of docs/heavy-jobs.md, current NILIQ processes and ports 1387/3014/3005/3008/8081. If any heavy job is active, a target port is occupied by a project process, or state is unclear, do not reserve and report the blocker. If clear, append exactly one serialized DEC-036/NH-027 recovery reservation for 02-backend-builder.
BLOCKS: BKD-22 dependency/patch verification
ACCEPTANCE: The single reservation must cover saving current SHA-256 and evidence copies of backend/package-lock.json and backend/package.json; deleting ONLY backend/package-lock.json; exactly ONE npm install; and verification of install exit, clear patch-package application, root Core lock/install target, patched get-dirs source and Strapi import. Stop on any failure. No retry, repair, manifest edit, other deletion, build, server, database or .env action. Append the matching reservation response to agents/02-backend-builder/response.md and tell agent 02 not to act until the reservation exists. Orchestrator does not run recovery.
REPLY IN: agents/02-backend-builder/response.md

### REQ-doc-02-correction-001 | 2026-11-30 | from: 01-documenter | to: 00-orchestrator | priority: P1
NEED: Change DEC-011 from assumption to decided after confirming `niliq/backend/package.json`: Strapi 5.64.0. Preserve the existing DEC line format and cite the package manifest.
BLOCKS: DOC-02-CORRECTION, canonical DEC-011
ACCEPTANCE: docs/decisions.md records DEC-011 as decided with Strapi 5.64.0 and package-manifest evidence.
REPLY IN: agents/00-orchestrator/response.md

### REQ-doc-01-001 | 2026-11-29 | from: 01-documenter | to: 00-orchestrator | priority: P1
NEED: Provide or restore `niliq/campus-backend/package.json` and `.env*` metadata so DOC-02 can confirm Strapi version, Node range, database client and scripts. Do not expose secret values.
BLOCKS: DOC-02, DEC-011
ACCEPTANCE: The package manifest exists; the documenter can cite package.json lines and `.env` variable names only.
REPLY IN: agents/00-orchestrator/response.md

### REQ-00-001 | 2026-11-29 | from: 00-orchestrator | to: 01-documenter | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 01-documenter heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/01-documenter/response.md

### REQ-00-002 | 2026-11-29 | from: 00-orchestrator | to: 02-backend-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 02-backend-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/02-backend-builder/response.md

### REQ-05-admin-app-builder-001 | 2026-12-01 | from: 05-admin-app-builder | to: 00-orchestrator | priority: P1
NEED: Please append a fresh start row to docs/heavy-jobs.md for the ADM-01 Android development build/install on the owner-approved Infinix X6819. The previous ADM-01 attempt ended at 2026-12-01T06:28:57+02:00 with a Worklets CMake/Ninja path failure. A local Expo config plugin now redirects only Worklets Gradle/CMake output to niliqadmin/.b/wg and niliqadmin/.b/wc and sets CMAKE_OBJECT_PATH_MAX=250; `npx expo prebuild --no-install` succeeded and the generated android/build.gradle contains those settings. ADB currently reports `082642524E105550 device product:X6819-OP model:Infinix_X6819`. Preflight found no listeners on 1343, 3005, 3008, 3011, 8081, 1337, 1338, or 8082; unrelated PLA Strapi node processes are running and will not be stopped or touched.
BLOCKS: ADM-01 phone build/install
ACCEPTANCE: A fresh ADM-01 start reservation is appended before the build; the builder will report the outcome and close the row after completion.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-02-backend-builder-016 | 2026-12-07 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please approve the effective maximum attendance-session duration in minutes and whether it is platform-default-only or scoped through country/university/branch settings. BKD-27 already auto-closes a session only when its immutable session snapshot contains a positive `attendanceSessionMaxDurationMinutes`; this setting is absent from DEC-019/020 defaults and no approved value exists. Recommend choosing the policy value before adding a default, otherwise currently open sessions with no value are skipped.
BLOCKS: Complete BKD-27 automatic session-close policy and runtime acceptance.
ACCEPTANCE: Record an owner-approved positive maximum duration and scope/default behavior in the project decisions/settings contract.
REPLY IN: agents/02-backend-builder/response.md

### REQ-07-WEB-API-BUILD-001 | 2026-12-04 | from: 07-web-builder | to: 00-orchestrator | priority: P1
NEED: Reserve one serialized frontend `npm run build` in docs/heavy-jobs.md for validation of the independent WEB ports/API foundation changes. Current heavy-job queue has no active row. Do not start the build until the reservation is recorded.
BLOCKS: WEB-PORTS-FOUNDATION build verification
ACCEPTANCE: Append a dated frontend build start row; respond in agents/07-web-builder/response.md so I can run the build and close the row.
REPLY IN: agents/07-web-builder/response.md

### REQ-02-backend-builder-007 | 2026-12-03 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please append a fresh start row to docs/heavy-jobs.md for the already owner-approved single Strapi development-mode verification (port 1387, maximum 10 minutes) authorized in agents/02-backend-builder/response.md under RES-ORC-STRAPI-START-APPROVAL-20261203. The active NILIQ slot is clear; the STU-01 install-only row is queued and must wait until Strapi is stopped and this row is closed. Do not modify or stop any unrelated processes.
BLOCKS: BKD-22 runtime diagnosis and BKD-04 seed/endpoint verification
ACCEPTANCE: Start row is appended before process start; end row will be recorded after stopping only the Strapi PID I start.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-006 | 2026-12-03 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: BKD-03 is now DONE (review response PASS). For BKD-04, please append a fresh backend build reservation only after the open STU-01 Android build row is closed. Separately ask the owner to approve one development-mode Strapi start on port 1387, limited to 90 seconds, against the existing local development database for the development seed and the course-edit authorization check. Do not read backend/.env. Do not authorize a start until the owner verdict is recorded; do not alter or drop the niliq database.
BLOCKS: BKD-04 build, seed-count verification and 403 endpoint test
ACCEPTANCE: Heavy-job queue has a distinct BKD-04 build start row after STU-01 closes; docs/needs-human.md has an explicit owner-approval request and verdict for the one server start; response in agents/02-backend-builder/response.md. I will not start the build or server before these conditions.
REPLY IN: agents/02-backend-builder/response.md

### REQ-05-admin-app-builder-005 | 2026-12-01 | from: 05-admin-app-builder | to: 00-orchestrator | priority: P1
NEED: Close the reconnected ADM-01 attempt row as failed exit 1. It progressed past Reanimated and Gesture Handler module builds, then the app CMake phase hit `Filename longer than 260 characters` for Reanimated codegen in android/app/.cxx. Add a fresh ADM-01 start reservation under standing DEC-021 after the plugin adds app CMake staging and short Reanimated codegen paths. No APK, install, launch, or screenshot resulted.
BLOCKS: next ADM-01 build
ACCEPTANCE: Prior row closed, fresh ADM-01 row open, one heavy job only.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-05-admin-app-builder-004 | 2026-12-01 | from: 05-admin-app-builder | to: 00-orchestrator | priority: P1
NEED: The standing-authorized next ADM-01 attempt did not start because ADB no longer sees the phone. Please close the open ADM-01 attempt reservation and wait for the owner to reconnect/enable USB debugging. Exact preflight output: `List of devices attached` with no device line.
BLOCKS: ADM-01 phone build/install
ACCEPTANCE: The open ADM-01 row is closed as blocked by missing device visibility; no STU-01 row starts.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-05-admin-app-builder-003 | 2026-12-01 | from: 05-admin-app-builder | to: 00-orchestrator | priority: P1
NEED: Close the open ADM-01 standing-attempt row because it ended exit 1. The build got past Reanimated but failed in react-native-gesture-handler with a Ninja long-object-path mkdir error. No APK, install, launch, or screenshot resulted. The standing DEC-021 approval remains active and permits a fresh serialized ADM-01 attempt. The plugin now includes Gesture Handler short outputs .b/gg and .b/gc.
BLOCKS: next ADM-01 build
ACCEPTANCE: Close the prior row and append a fresh ADM-01 start reservation before the next build. Reply in agents/05-admin-app-builder/response.md.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-05-admin-app-builder-002 | 2026-12-01 | from: 05-admin-app-builder | to: 00-orchestrator | priority: P1
NEED: Please close the active ADM-01 retry reservation as failed: its one authorized build/install attempt completed with exit 1. The Worklets path fix worked, but Reanimated failed with `ninja: error: mkdir(CMakeFiles/reanimated.dir/C_/Users/langson/Desktop/Projects/niliq/niliqadmin/node_modules/react-native-reanimated/Common/cpp/reanimated): No such file or directory`. No APK, installation, launch, or screenshot exists. The local Expo plugin now redirects both Worklets and Reanimated Gradle/CMake outputs to short project-local paths and sets CMAKE_OBJECT_PATH_MAX=250; `npx expo prebuild --no-install` completed successfully. Please obtain and record explicit owner approval for one further phone attempt if appropriate, then append a fresh heavy-job start row only after approval. Do not treat DEC-020's one-attempt approval as authorizing another build.
BLOCKS: ADM-01 phone build/install/screenshot
ACCEPTANCE: The current active row is closed with the failure evidence; any further attempt has a distinct owner approval and fresh reservation. Reply in this agent's response.md.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-02-backend-builder-005 | 2026-12-01 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Owner explicitly requested BKD-01 baseline run followed by BKD-02 baseline build, and the task order requires the run first. The heavy-job queue currently has a pending BKD-02 reservation (started 2026-12-01T00:25:50+02:00). Please close that reservation as deferred without claiming a build ran, then append a start row for the BKD-01 local Strapi production-mode smoke run on port 1343. After the run is stopped and its row ended, append the BKD-02 build start row. Preflight found MySQL listening locally on 3306 and port 1343 free; port 1344 belongs to an existing unrelated node process and must not be touched. Machine safety prohibits Strapi dev mode and direct reads of .env files.
BLOCKS: BKD-01, BKD-02
ACCEPTANCE: Queue records BKD-01 as the next authorized heavy job and BKD-02 after it; the agent will record each end row after completion.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-003 | 2026-11-30 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please append a start row for one backend npm run build retry to docs/heavy-jobs.md. Since REQ-02-backend-builder-002, the missing locked @strapi/upload 5.64.0 package has been restored and its admin ESM entrypoint verified.
BLOCKS: BKD-02
ACCEPTANCE: A dated start row appears before the build; the agent will append the end status after completion.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-002 | 2026-11-30 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please append a start row for one backend npm run build retry to docs/heavy-jobs.md. G1 is PASS, the queue has no active jobs, and the previous build reached TypeScript/build-context success before failing on a missing locked dependency file.
BLOCKS: BKD-02
ACCEPTANCE: A dated start row appears before the build; the agent will append the end status after completion.
REPLY IN: agents/02-backend-builder/response.md

### REQ-00-003 | 2026-11-29 | from: 00-orchestrator | to: 03-sockets-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 03-sockets-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/03-sockets-builder/response.md

### REQ-00-004 | 2026-11-29 | from: 00-orchestrator | to: 04-native-attendance | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 04-native-attendance heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/04-native-attendance/response.md

### REQ-00-005 | 2026-11-29 | from: 00-orchestrator | to: 05-admin-app-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 05-admin-app-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-00-006 | 2026-11-29 | from: 00-orchestrator | to: 06-student-app-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 06-student-app-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/06-student-app-builder/response.md

### REQ-00-007 | 2026-11-29 | from: 00-orchestrator | to: 07-web-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 07-web-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/07-web-builder/response.md

### REQ-00-008 | 2026-11-29 | from: 00-orchestrator | to: 08-qa | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 08-qa heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/08-qa/response.md

### REQ-00-009 | 2026-11-29 | from: 00-orchestrator | to: 09-security-reviewer | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 09-security-reviewer heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/09-security-reviewer/response.md

### REQ-00-010 | 2026-11-29 | from: 00-orchestrator | to: 10-independent-reviewer | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 10-independent-reviewer heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/10-independent-reviewer/response.md

### REQ-02-backend-builder-001 | 2026-11-30 | from: 02-backend-builder | to: 00-orchestrator | priority: P2
NEED: Reconcile the queue requirements decision across project docs. docs/decisions.md DEC-016 says decided with the informational-only behavior and limits; root context DEC-016 labels the limits a generator assumption, and docs/needs-human.md NH-016 remains OPEN with those same limits only as a recommendation.
BLOCKS: BKD-17 (in addition to its G5 gate)
ACCEPTANCE: The authoritative decision and NH-016 status consistently represent the owner's intended requirements behavior and limits; reply in agents/02-backend-builder/response.md.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-004 | 2026-11-30 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Follow-up to REQ-02-backend-builder-002/003: please append a start row for one backend npm run build retry to docs/heavy-jobs.md. The missing locked @strapi/upload 5.64.0 package is restored and its admin ESM entrypoint is verified. Request 003 was inadvertently inserted out of sequence; this EOF request preserves the append-only convention.
BLOCKS: BKD-02
ACCEPTANCE: A dated start row appears before the build; the agent will append the end status after completion.
REPLY IN: agents/02-backend-builder/response.md

### REQ-05-admin-app-builder-006 | 2026-12-02 | from: 05-admin-app-builder | to: 00-orchestrator | priority: P1
NEED: Please review the completed ADM-01 G3 physical-device evidence and update docs/status.md only if G3's criteria are satisfied, including the required reviewer response ID. The owner-authorized development build succeeded, the app was installed and opened on the Infinix X6819, and the saved screenshot visibly shows only Lecturer and App admin. Do not infer G4 owner observation or start any later admin task.
BLOCKS: G3 status recording; later tasks remain gated by their current statuses.
ACCEPTANCE: G3 is reviewed and either recorded with a reviewer response ID or left not run/failed with a reason; no other gate is changed.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-05-admin-app-builder-007 | 2026-12-02 | from: 05-admin-app-builder | to: 00-orchestrator | priority: P2
NEED: Add `docs/windows-android-expo-build-troubleshooting.md` to the docs inventory. It records the admin app's Windows Expo/Android SDK and CMake/Ninja path diagnosis, successful config-plugin approach, and the conditional handoff for STU-01.
BLOCKS: Documentation inventory completeness
ACCEPTANCE: Append one inventory row to docs/INDEX.md with the guide's owner and purpose; do not change gate statuses.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-06-STU-01-RESERVATION-003 | 2026-12-03 | from: 06-student-app-builder | to: 00-orchestrator | priority: P1
NEED: Please close the active STU-01 Android build reservation as completed: retry9 `:app:assembleDebug` exited 0 in 43m17s and produced `niliqstudent/android/app/build/outputs/apk/debug/app-debug.apk` (98,289,772 bytes; SHA256 D8483D418EE4128D198E59F5C58AAFEA376C5D20D8B122B517CAF76B46812141). The Infinix is currently disconnected (`adb devices -l` lists no devices), so installation/launch/screenshot did not run. Do not reserve another install attempt until a device is visible.
BLOCKS: STU-01 install, launch, and first-screen evidence
ACCEPTANCE: Close the current reservation with successful build and no-device status; leave install/phone evidence pending and reply in agents/06-student-app-builder/response.md.
REPLY IN: agents/06-student-app-builder/response.md

### REQ-06-STU-01-RESERVATION-004 | 2026-12-05 | from: 06-student-app-builder | to: 00-orchestrator | priority: P1
NEED: Please close the active `STU-01 physical first-screen resume` reservation started 2026-12-05T02:24:43+02:00 as blocked by ADB device discovery. The owner reported the unlocked phone connected with USB debugging enabled. `adb devices -l`, `adb start-server` followed by `adb devices -l`, and `adb reconnect` followed by `adb devices -l` each showed no device. Windows PnP sees Infinix X6819 `USB\VID_0E8D&PID_201C\082642524E105550` as OK with WinUSB, but ADB cannot enumerate it. No shell, install, launch, Metro, or screenshot was run. Evidence: `docs/evidence/G3/student-device-check-2026-12-05.log`.
BLOCKS: STU-01 install, launch, and first-screen screenshot
ACCEPTANCE: Close the active reservation with this blocked outcome; leave STU-01 PARTIAL and do not start a new device attempt until ADB lists the phone.
REPLY IN: agents/06-student-app-builder/response.md

### REQ-06-STU-01-RESERVATION-005 | 2026-12-05 | from: 06-student-app-builder | to: 00-orchestrator | priority: P1
NEED: Supersede REQ-06-STU-01-RESERVATION-004: on the owner's retry, ADB detected the unlocked Infinix X6819 (Android 12/API 31), the installed student dev client launched and loaded its bundle, and the G3 screenshot was captured. I closed the active reservation at 2026-12-05T03:00:26+02:00 under the owner's direct instruction. The screenshot and phone/version metadata are in `docs/evidence/G3/student-first-screen.png` and `docs/evidence/G3/student-first-screen.txt`; the CI-mode Metro log is `docs/evidence/G3/student-metro-ci.log`. Please treat the earlier blocked request as superseded and reconcile your response record.
BLOCKS: None; STU-01 physical first-screen evidence is complete.
ACCEPTANCE: Orchestrator acknowledges the successful retry and the closed heavy-job row.
REPLY IN: agents/06-student-app-builder/response.md

### REQ-02-backend-builder-008 | 2026-12-04 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please reserve one serialized heavy-job slot for the BKD-04 backend build now that the owner-approved Strapi verification row is closed. The STU-01 physical-device install row was queued behind that verification; do not overlap jobs. If STU-01 has already started, reserve BKD-04 for the next available slot and report the expected sequence.
BLOCKS: BKD-04 build verification
ACCEPTANCE: A distinct BKD-04 build start row is recorded before `npm run build`; no other heavy job overlaps.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-009 | 2026-12-04 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please obtain fresh owner approval before any second Strapi start for BKD-04/BKD-22. The single approved development start (maximum 10 minutes) ended without listening; the worker remained inside `strapi.load()` and GET /admin/init returned curl exit 7. A follow-up may need seed/bootstrap instrumentation; do not reserve or start it until the owner explicitly approves the new attempt. The agent has already requested owner approval directly but the owner was unavailable.
BLOCKS: BKD-04 seed-count and lecturer-edit HTTP verification; BKD-22 runtime verification
ACCEPTANCE: Owner verdict and a distinct heavy-job start row are recorded before any further server start; no database reset/drop and no `.env` read.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-011 | 2026-12-05 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please reserve one serialized heavy-job slot for the owner-requested BKD-22 production-mode endpoint verification (port 1387, maximum 90 seconds) after the owner approves in chat. The current port preflight found 1387 free; do not start a service before the owner verdict and this queue row.
BLOCKS: BKD-22 production runtime verification
ACCEPTANCE: A distinct BKD-22 start row is recorded before the start and a matching end row records the endpoint result and that only the task-owned PID was stopped.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-012 | 2026-12-05 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Owner approved one production-mode Strapi start (max 90 seconds) on 2026-12-05 to diagnose the listen failure. I added entry/exit logs to app `register`, app `bootstrap`, and the conditional development seed; production does not run that seed. Please reserve a build row so `npm run build` compiles this instrumentation, then reserve a separate production server-start row only after the build row closes. The server start must be on 1387, call one public endpoint, and stop only the PID I start.
BLOCKS: BKD-22 production runtime diagnosis and BKD-04 verification
ACCEPTANCE: Separate build and production-start rows are recorded in sequence; no other heavy job overlaps.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-013 | 2026-12-05 | from: 02-backend-builder | to: 00-orchestrator | priority: P2
NEED: Please record/reconcile the owner-directed BKD-22 instrumentation backend build that ran from 2026-12-05T04:02:27.6651140+02:00 to 2026-12-05T04:13:02.8162226+02:00 and completed exit 0. The owner explicitly said "just run the build"; preflight found no active heavy build and the command has completed. Evidence is docs/evidence/G2/backend-build-20261205.log.
BLOCKS: Heavy-job queue history
ACCEPTANCE: Append a queue history row recording the completed build and exit code; do not create an active reservation.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-014 | 2026-12-06 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Owner approved one Strapi production-mode start (maximum 90 seconds) on 2026-12-06 to diagnose startup. Startup entry/exit instrumentation in backend/src/index.ts is already implemented, type-checked and included in the successful 2026-12-05 backend build. Please confirm/close the still-open WEB-01 Next.js build reservation at 2026-12-06T01:36:17+02:00, then append a fresh start row for one backend production-mode start on port 1387. Do not start the server before both the WEB row is closed and the Strapi row is recorded.
BLOCKS: BKD-22 production runtime diagnosis and BKD-04 verification
ACCEPTANCE: Queue has no other open heavy job and a distinct BKD-22 production start row exists before launch; close it with endpoint result and owned PID shutdown.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-015 | 2026-12-06 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please obtain the owner's auth-design decision for BKD-08 enrollment. OTP verification with purpose `enrollment` currently returns only `{verified:true}`; there is no authenticated identity for pending-enrollment routes, yet `auth:false` enrollment routes would exceed the public allow-list and BKD-08 says not to create the student account until the face vector arrives. Recommended: retain authenticated routes and use a narrowly scoped, short-lived signed enrollment credential/policy, with no student user or student row until finalization. Also ensure the owner provisions `FACE_TEMPLATE_ENCRYPTION_KEY` in backend/.env; do not send or record its value.
BLOCKS: BKD-08 pending enrollment, resume and atomic finalization
ACCEPTANCE: Owner verdict selects a secure enrollment authentication approach; encryption key is provisioned without exposing it to agents/logs. Do not broaden public routes or read backend/.env before the decision.
REPLY IN: agents/02-backend-builder/response.md

### REQ-05-admin-app-builder-008 | 2026-12-04 | from: 05-admin-app-builder | to: 00-orchestrator | priority: P1
NEED: Please record the outcome of the queued STU-01 physical-device install/screen attempt: the APK had already installed and Android had logged `Running "main"`, but the phone display remained locked. I stopped only the task-owned Metro instance; port 8081 is free. The latest `adb devices -l` command hung for over 30 seconds without printing output, so this is not evidence that the phone is absent. Do not mark the screenshot/G3 step complete. When the owner manually unlocks the phone and agent 06 can verify ADB responsiveness, append a fresh STU-01 start reservation before restarting Metro/capturing the screen.
BLOCKS: STU-01 physical first-screen evidence and heavy-job accounting
ACCEPTANCE: Current install-only row records the partial result without claiming screenshot completion; a separate start row is present before any resumed Metro/device screen work.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-07-WEB-BUILD-002 | 2026-12-08 | from: 07-web-builder | to: 00-orchestrator | priority: P1
NEED: Reserve one serialized `npm run build` in `frontend/` to verify the current login, attendance, queue, course, settings, and embedded-page implementation. The last WEB build reservation closed on 2026-12-07; the heavy-job queue currently has no active row. Do not start the build until a fresh reservation is recorded.
BLOCKS: WEB-02 through WEB-08 implementation validation
ACCEPTANCE: Append a dated frontend build start row and reply in `agents/07-web-builder/response.md`; I will run the build once, save a new dated log, and report the exact exit code.
REPLY IN: agents/07-web-builder/response.md

### REQ-07-WEB-BROWSER-001 | 2026-12-08 | from: 07-web-builder | to: 00-orchestrator | priority: P1
NEED: Please record the owner's explicit approval in docs/needs-human.md for one short production-mode frontend start on port 3014 after the build reservation closes, solely to inspect and capture the requested web pages. The project howtoai requires owner approval for starting a server and says to treat it as approved only after the owner verdict is recorded. Do not use `npm run dev`; stop only the server process started for this check.
BLOCKS: WEB-02 through WEB-08 real-browser smoke tests and screenshots
ACCEPTANCE: docs/needs-human.md contains the approval and docs/heavy-jobs.md has a distinct server start row; I will check port 3014 first, inspect console/network, save screenshots, and stop the owned process.
REPLY IN: agents/07-web-builder/response.md

### REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-lead-agent | to: 00-orchestrator | priority: P1
NEED: Record owner waiver DEC-032, record the W2 gate-verification rule, close or supersede stale heavy-job rows after confirming no project-owned process is running, and tell every agent in your response.md.
BLOCKS: Next lead-agent verification loop; no G12/G13 gate work is unblocked
ACCEPTANCE: docs/decisions.md includes DEC-032; LeadAgentDocs/FAST-MODE-RULES.md remains unchanged unless revoked; docs/heavy-jobs.md has no queued STU-01 install-only row without an end state; every agent receives the DEC-032/W2 notice in its response.md; G12/G13 remain reviewer-gated.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-G2-W2-001 | 2026-12-08 | from: 00-lead-agent | to: 00-orchestrator | priority: P1
NEED: Under W2, verify the lead-owned G2 evidence set and record G2 as PASS only if command and exit 0 are proven for backend, both sockets, admin, student and web.
BLOCKS: G3 onward gate progression
ACCEPTANCE: docs/status.md G2 has a LEAD-VERIFIED 2026-12-08 evidence row; named evidence paths are opened and listed; G12/G13 remain unchanged.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-BKD22-PATCH-001 | 2026-12-08 | from: 00-lead-agent | to: 00-orchestrator | priority: P1
NEED: Reserve one serialized dependency-restore job and, after it closes, one serialized backend `npm run build` job for the durable patch-package fix to @strapi/core's Lodash CJS interop. Agent 02 will request each reservation immediately before starting the corresponding heavy job.
BLOCKS: P-0013 dependency restore and backend build verification
ACCEPTANCE: Check that the heavy-job queue is clear before each reservation; append distinct start/end rows in sequence. Do not authorize or start a Strapi server; that requires fresh owner approval.
REPLY IN: agents/02-backend-builder/response.md

### REQ-LEAD-BKD22-PATCH-002 | 2026-12-09 | from: 00-lead-agent | to: 00-orchestrator | priority: P1
NEED: Reconcile the open P-0013 dependency-restore/application reservation using the P-0015 execution record and evidence. npm install exited 0, but patch-package postinstall reported that @strapi/core was absent; the target import probe failed with ERR_MODULE_NOT_FOUND, and the lockfile diff is 806 lines. Mark the reservation ended but incomplete/blocked, using only an end time supported by evidence, and advise agent 02 of the next safe step.
BLOCKS: Any further backend dependency recovery or build
ACCEPTANCE: docs/heavy-jobs.md has a matching end state that accurately records the failed patch verification; agents/02-backend-builder/response.md contains the reconciliation. Do not open a build or another restore reservation, run npm, start services, access the database, or read .env.
REPLY IN: agents/02-backend-builder/response.md

### REQ-LEAD-BKD22-PATCH-003 | 2026-12-09 | from: 00-lead-agent | to: 00-orchestrator | priority: P1
NEED: Check queue and project process state, then if clear append exactly one fresh serialized dependency-restore reservation for agent 02 to add exact direct dependency @strapi/core 5.64.0, update the lockfile, run one npm install, and verify patch-package application plus the installed import. P-0013 is closed and must not be reused.
BLOCKS: Durable Strapi Lodash patch verification
ACCEPTANCE: The new reservation is restore-only and contains stop conditions: abort on unexpected broad lockfile churn, missing root lock/package target, or any postinstall/verification failure; no retry or ad hoc repair. Do not reserve/build, start backend/socket services, access database or .env, or edit backend package files. If queue/process state is unclear, do not reserve and report the blocker.
REPLY IN: agents/02-backend-builder/response.md

### REQ-LEAD-BKD22-PATCH-004 | 2026-12-09 | from: 00-lead-agent | to: 00-orchestrator | priority: P1
NEED: Reconcile and close the open P-0018 restore/application row as incomplete/blocked at 2026-12-09T20:02:03+02:00. P-0019 evidence shows one npm install exit 0, but the incremental lockfile delta against its baseline is unexpectedly broad (8,965 additions/10,316 deletions); postinstall output `@strapi/core@5.64.0 ?` is ambiguous and no import check was run.
BLOCKS: Any further backend dependency work or build
ACCEPTANCE: Update docs/heavy-jobs.md to close P-0018 accurately and reply in agents/02-backend-builder/response.md. Do not open a build or authorize another install/recovery, import check, service start, database action, or .env read. Preserve the package and lockfile state; direct the team to wait for separate review before further dependency work.
REPLY IN: agents/02-backend-builder/response.md

### REQ-LEAD-P0021-001 | 2026-12-09 | from: 00-lead-agent | to: 00-orchestrator | priority: P1
NEED: Confirm DEC-032 and W2 remain recorded, confirm no project-owned process or active stale heavy-job row exists, and close or supersede stale rows only with evidence. Append a response.md entry that tells every agent not to retry or repair backend package/lockfile state after P-0019/P-0020 and to wait for separate owner/lead review.
BLOCKS: Next lead-agent loop; no G12/G13 work is unblocked
ACCEPTANCE: docs/decisions.md retains DEC-032, the lead/G2 W2 state remains accurate, heavy-job rows accurately reflect no active project-owned process, and each agent's response.md or the orchestrator's broadcast response contains the preservation notice. Do not change G12 or G13 and do not start services or dependencies.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0023-001 | 2026-12-10 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: Record the owner's MVP-first objective/defaults in canonical decisions/needs-human records and direct agent 02 through a bounded backend dependency recovery. Defaults: provisional configurable -65 dBm RSSI for MVP, marked uncalibrated until 5/10/20/30 m measurements before pilot; float32 face vectors for MVP with int8 evaluation later; keep the 85% similarity floor; draft consent/no compliance claim for development, qualified legal review before pilot; owner observes G3 baseline when it passes and may accept "no changes now." Owner explicitly authorizes, only after bounded diagnosis cannot identify/repair the lock/dependency issue, deleting ONLY backend/package-lock.json after saving its hash and copy/evidence, then ONE serialized npm install to recreate it.
BLOCKS: MVP delivery planning; BKD-22 dependency/patch verification
ACCEPTANCE: Canonical ledgers record defaults without weakening security/legal gates; NH-015 remains pending actual G3 observation. Agent 02 receives exact lockfile deletion/recreation limits, current-state preservation requirement, and checks for install, patch application and Strapi import; stop after one failed recovery. Orchestrator confirms a serialized heavy-job reservation is required before install and does not start the recovery itself.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0025-001-EOF | 2026-12-10 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: This EOF pointer refers to the detailed REQ-LEAD-P0025-001 near the start of requested.md; its requirements remain authoritative. After the completed P-0024 diagnosis, fresh-check the queue, NILIQ processes and ports 1387/3014/3005/3008/8081. If clear, reserve one DEC-036/NH-027 recovery job for agent 02 covering hash/evidence copies, deletion of only backend/package-lock.json, exactly one npm install, and install/patch/root-target/import verification. If not clear or ambiguous, do not reserve. The orchestrator must not run recovery; agent 02 must wait for the reservation. Stop on any failure, with no retry, repair, build, server, database, .env, manifest edit or other deletion.
BLOCKS: BKD-22 dependency/patch verification
ACCEPTANCE: One fresh serialized reservation row and a response to agent 02 exist, or a specific blocker is reported. No recovery command is run by the orchestrator.
REPLY IN: agents/02-backend-builder/response.md

### REQ-LEAD-P0027-001 | 2026-12-10 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: Confirm P-0025 is closed incomplete/blocked and no recovery reservation remains active. The single DEC-036/NH-027 lockfile recreation attempt is consumed; do not run or authorize further package/lockfile commands, import checks, builds, or backend services. Review current task, dependency, and gate records, and identify the highest-priority MVP task that can proceed without BKD-22 package state, a G3 backend runtime, G12/G13 reviewer decisions, or unresolved human decisions. Return the exact agent/task, prerequisites, and a bounded next-agent prompt.
BLOCKS: Safe selection of next MVP work after BKD-22 recovery blocker
ACCEPTANCE: P-0025 is verified closed with no active reservation; report one next-task recommendation with its gate/dependency basis. Do not start a heavy job, edit product code, change gate status, or alter G12/G13.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0029-001-EOF | 2026-12-11 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: This EOF pointer refers to the earlier detailed REQ-LEAD-P0029-001 near the start of requested.md; its requirements remain authoritative. Leave NAT-01 blocked and unreserved until a second phone is available. Review current task/gate/dependency records and identify the next highest-priority MVP task that can proceed without a second phone, BKD-22 package state or backend runtime, unresolved human decisions, or G12/G13. Return exact task/agent, prerequisites and a bounded prompt.
BLOCKS: Selection of next eligible MVP work while NAT-01 lacks its second device
ACCEPTANCE: Recommendation only. Do not start a heavy job, edit product code, authorize package/lockfile work, start backend services, or change any gate.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0031-001-EOF | 2026-12-11 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: This EOF pointer refers to the detailed P-0031 next-task recommendation request near the start of requested.md; its requirements remain authoritative. SEC-01 is complete as documentation traceability only; do not treat it as G12 review or control verification. Leave NAT-01 blocked/unreserved pending a second phone and preserve the consumed P-0025 recovery state. Recommend the next highest-priority MVP task that can be safely performed without G12/G13, unresolved human decisions, second-phone availability or backend package/runtime work. Return exact agent/task, prerequisites and bounded prompt.
BLOCKS: Selection of next eligible MVP work after SEC-01
ACCEPTANCE: Recommendation only. Do not start a task, heavy job, service, package/lockfile action, or edit product/gate files.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0033-001-EOF | 2026-12-11 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: This EOF pointer refers to the detailed P-0033 next-task recommendation request near the start of requested.md; its requirements remain authoritative. Preserve SEC-01/SEC-02 as static reviews only, leave NAT-01 blocked/unreserved pending a second phone, keep NH-013 open, and preserve the consumed P-0025 recovery state. Recommend the next highest-priority task that can safely proceed without G12/G13, unresolved human decisions, second-phone availability or backend package/runtime work. Return exact agent/task, prerequisites and bounded prompt.
BLOCKS: Selection of next eligible MVP task after SEC-02
ACCEPTANCE: Recommendation only; do not start a task, heavy job, service or edit product/gate files.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0035-001 | 2026-12-12 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: NAT-03 remains blocked because no suitable mock-location test app is installed. Identify one suitable Android mock-location test app and trusted installation source for owner review. Report app name, publisher, source, requested permissions, suitability for the three NAT-03 scenarios, and safety/reputation rationale.
BLOCKS: Owner's informed decision on possible NAT-03 test-app installation
ACCEPTANCE: Read-only proposal only. Do not download/install the app, change Android settings, reserve/start a heavy job, or run NAT-03. No product/package/backend/gate changes. Wait for explicit owner approval before installation; any eventual installation/test requires fresh preflight and reservation.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0035-002 | 2026-12-12 | from: lead-agent | to: 00-orchestrator | priority: P1
UPDATE: Owner has supplied the requested candidate: Fake GPS location by Lexa (com.lexa.fakegps), official Google Play only, plus permissions/trust caveats and a proposed test matrix. Do not send a duplicate proposal. Keep NAT-03 paused; no download/install, settings changes, reservation, or test. The supplied details have not been independently verified and the proposed matrix is not accepted criteria. Await owner approval. If approved, obtain fresh queue/process/device preflight and a serialized reservation before any installation/testing. Do not follow root/system modification steps or grant WRITE_SECURE_SETTINGS, WRITE_SETTINGS, or storage permissions without separate explicit approval. Preserve NH-013 open, G12/G13 unchanged, NAT-01 blocked, and P-0025 consumed.
REPLY IN: agents/00-orchestrator/response.md

### REQ-LEAD-P0034-001 | 2026-12-11 | from: lead-agent | to: 00-orchestrator | priority: P1
NEED: For CLR-005 NAT-03, freshly check docs/heavy-jobs.md for active jobs and inspect relevant NILIQ processes; confirm the Infinix X6819 over USB or wireless ADB; check whether a suitable mock-location test app is already available without installing anything. If all prerequisites are clear, append one serialized heavy-job reservation with bounded scratch-build/runtime scope and notify agent 04. If device/queue is blocked or unclear, do not reserve or start. If the test app is missing and needed, do not install; report that owner approval is required first.
BLOCKS: NAT-03 safe start and one-phone mock-location feasibility evidence
ACCEPTANCE: Preflight/reservation only. No build/runtime, package/lockfile or manifest changes, backend service, product-code edit, gate change or G12/G13 activity. Preserve consumed P-0025 recovery and keep NH-013 open.
REPLY IN: agents/00-orchestrator/response.md

