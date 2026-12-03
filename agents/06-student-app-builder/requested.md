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

### REQ-06-STU-01-RESERVATION-001 | 2026-12-02 | from: 06-student-app-builder | to: 00-orchestrator | priority: P1
NEED: Please reserve one STU-01 heavy-job slot for synchronizing niliqstudent dependencies/package-lock and running the Android ARM64 development build/install on the connected Infinix X6819. ADM-01's last build/install row is closed. I verified the phone is connected (Android 12, arm64-v8a), read docs/windows-android-expo-build-troubleshooting.md, and found no active Expo/npm install process. One Java Gradle daemon is present; I will not stop it and need confirmation it is idle/not an active competing build before proceeding.
BLOCKS: STU-01 dependency sync and Android build/install/screenshot
ACCEPTANCE: Append a separate STU-01 reservation row after confirming no active heavy job; I will close the row after the reserved work completes/fails.
REPLY IN: agents/06-student-app-builder/response.md

