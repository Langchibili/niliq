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

