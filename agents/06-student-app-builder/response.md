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

