# NILIQ Super-Agent Final Report

Date: 2026-12-18

## Summary

Section 6 contains 45 required checks. Five remain PASS (B1, B2 availability, K1-K3); G12-T01 is FAIL; G12-T03 is BLOCKED-HUMAN; all other section-6 rows are NOT RUN because their complete runtime expectations are not evidenced. The independent reviewer found G13 NOT READY. A tablet-width web login inspection found and fixed horizontal overflow/clipping; role switching and unauthenticated route protection were rechecked. The pre-existing backend on port 1387 still serves the `/admin` ReadStream JSON error, while a separate task-owned development backend on port 1388 serves `/admin` as HTML. The updated socket source successfully connected task-owned instances on ports 3006/3009; existing ports 3005/3008 remain in old loopback-only processes, with the device bridge disconnected. Student Metro served its status endpoint and compiled the Expo Router entry bundle, but the emulator DevLauncher remained on “Reloading...” and no student UI flow was verified. The pre-existing backend/socket processes were not restarted. A pending development enrollment and ignored local OTP outbox created during the earlier approved test remain intact at the user's request; no finalized account was created and no OTP value is included in this report.

The full row-by-row matrix and linked evidence are in [TEST-MATRIX.md](../../superagent/TEST-MATRIX.md). The table below satisfies the required report format; “—” means no fix was made in this QA documentation task.

| Test ID | Result | Evidence | Fixes made (file and reason) | Earlier claim corrected / evidence note |
|---|---|---|---|---|
| B1 | PASS | [build](./B1/backend-build.log); [suite rerun](./B1/complete-suite-followup.log) | No fix in this task. Earlier 02 follow-up corrected a retention assertion; see linked run record. | Corrected “30 scripts pass”: earlier run was 29 pass/1 fail; latest full run is 29/29 pass. |
| B2 | PASS | [live runtime probes](./runtime-continuation-20261218.log); [02 evidence](../../../agents/02-backend-builder/executed.md) | — | Backend is listening and `/admin/init` returns 200. Its pre-existing process was not restarted; `/admin` still returns the ReadStream JSON error (X1). |
| B3 | NOT RUN | [seed attempt](./B3/live-dummy-seed-counts.log) | — | 403 responses are not seed counts; no idempotency PASS. |
| B4 | NOT RUN | [OTP probes](./B4/known-unknown-request.log) | — | Earlier FAIL label overstates a functional OTP failure: requests returned 403, so OTP flow was not exercised. |
| B5 | NOT RUN | [route probes](./B5/live-unauth-route-probes.log); [audit](./G13/G13-audit.md) | — | Earlier PASS for the full route matrix was unsupported; authenticated role, spoofing, paging and redaction cases are absent. |
| B6 | NOT RUN | [backend suite](./B12/complete-suite.log); [audit](./G13/G13-audit.md) | — | Unit coverage is not the full live settings/source/threshold check. |
| B7 | NOT RUN | [backend suite](./B12/complete-suite.log); [G12 review](./G12/static-review-20261217.md) | — | Unit policy coverage does not establish the requested live/device matrix. |
| B8 | NOT RUN | [backend suite](./B12/complete-suite.log); [audit](./G13/G13-audit.md) | — | Enrollment unit evidence is not the complete live kill/resume/finalize/rollback flow. |
| B9 | NOT RUN | [backend suite](./B12/complete-suite.log); [audit](./G13/G13-audit.md) | — | Unit evidence does not establish the complete live bind/rebind/audit scenario. |
| B10 | NOT RUN | [backend suite](./B12/complete-suite.log); [audit](./G13/G13-audit.md) | — | Unit evidence does not establish the live role/scope/audit/snapshot scenario. |
| B11 | NOT RUN | [backend suite](./B12/complete-suite.log); [audit](./G13/G13-audit.md) | — | Unit queue tests do not establish the required live API workflow. |
| B12 | NOT RUN | [backend suite](./B12/complete-suite.log); [audit](./G13/G13-audit.md) | — | Earlier full-scenario implication was too broad; the 29-script suite does not itemize every required lifecycle case. |
| B13 | NOT RUN | [audit](./G13/G13-audit.md); [02 evidence](../../../agents/02-backend-builder/executed.md) | — | No authenticated BKD-29 end-to-end run is evidenced. |
| K1 | PASS | [syntax](./K1/node-check.log); [health](./K1/runtime-start.log); [cleanup](./K1/final-cleanup-verification.log) | — | Task-owned loopback syntax/health evidence supports this check. |
| K2 | PASS | [auth/isolation](./K2/auth-isolation.log); [origin](./K2/origin-allow-list.log) | — | Task-owned loopback checks support anonymous rejection, room isolation and origin allow-list behavior. |
| K3 | PASS | [device flow](./K3/device-flow.log); [reconnect](./K3/reconnect.log) | — | Task-owned loopback restart/reconnect evidence supports this check. |
| W1 | NOT RUN | [build](./W1/build.log); [HTTP smoke](./W1/http-smoke.log); [live role toggle](./W1/login-role-switch-20261218.log); [responsive check](./W1/login-responsive-20261218.log); [audit](./G13/G13-audit.md) | Added responsive grid sizing and side-panel padding after the narrow browser check exposed horizontal overflow/clipped text. | Login and role controls were visually inspected and tablet-width rendering rechecked; the complete check still lacks a saved screenshot, zero-console-error report, mobile-width run and authenticated flow. |
| W2 | NOT RUN | [browser run](./W2-W7-browser.log); [responsive check](./W1/login-responsive-20261218.log); [07 evidence](../../../agents/07-web-builder/executed.md) | — | Queue-admin role controls were visually checked, but OTP authentication was not completed. No authenticated account exists; creating a persistent test account/queue awaited explicit authorization. |
| W3 | NOT RUN | [browser run](./W2-W7-browser.log); [07 evidence](../../../agents/07-web-builder/executed.md) | — | No authenticated dual-role selection evidence. |
| W4 | NOT RUN | [browser run](./W2-W7-browser.log); [07 evidence](../../../agents/07-web-builder/executed.md) | — | No live queue UI CRUD/validation evidence. |
| W5 | NOT RUN | [browser run](./W2-W7-browser.log); [07 evidence](../../../agents/07-web-builder/executed.md) | — | No live queue line/Done/no-show evidence. |
| W6 | NOT RUN | [browser run](./W2-W7-browser.log); [07 evidence](../../../agents/07-web-builder/executed.md) | — | No live lecturer records/print evidence. |
| W7 | NOT RUN | [browser run](./W2-W7-browser.log); [07 evidence](../../../agents/07-web-builder/executed.md) | — | No live settings scope/source evidence. |
| S1 | NOT RUN | [student launch](./S1/student-x86_64-clean-launch.log); [Metro retry](./S1/student-metro-retry-20261218.log); [inventory](./emulator-physical-inventory-20261218.txt) | — | Metro's LAN status and Android bundle succeeded, but the emulator stayed on “Reloading...”; clean launch/no-crash is not established. |
| S2 | NOT RUN | [inventory](./emulator-physical-inventory-20261218.txt); [06 evidence](../../../agents/06-student-app-builder/executed.md) | — | No enrollment runtime flow. |
| S3 | NOT RUN | [inventory](./emulator-physical-inventory-20261218.txt); [06 evidence](../../../agents/06-student-app-builder/executed.md) | — | No bound/other-device sign-in flow. |
| S4 | NOT RUN | [inventory](./emulator-physical-inventory-20261218.txt); [06 evidence](../../../agents/06-student-app-builder/executed.md) | — | No app home settings matrix. |
| S5 | NOT RUN | [inventory](./emulator-physical-inventory-20261218.txt); [06 evidence](../../../agents/06-student-app-builder/executed.md) | — | No live student queue flow. |
| S6 | NOT RUN | [inventory](./emulator-physical-inventory-20261218.txt); [06 evidence](../../../agents/06-student-app-builder/executed.md) | — | No live branch-B check-in. |
| S7 | NOT RUN | [inventory](./emulator-physical-inventory-20261218.txt); [06 evidence](../../../agents/06-student-app-builder/executed.md) | — | No missed-lecture flow. |
| S8 | NOT RUN | [G12 review](./G12/static-review-20261217.md); [06 evidence](../../../agents/06-student-app-builder/executed.md) | — | Unit policy evidence is not runtime guest-vector wipe/offline evidence. |
| S9 | NOT RUN | [audit](./G13/G13-audit.md); [06 evidence](../../../agents/06-student-app-builder/executed.md) | — | No airplane-mode or device-key runtime check. |
| A1 | NOT RUN | [admin launch](./A1/admin-x86_64-clean-launch.log); [inventory](./emulator-physical-inventory-20261218.txt) | — | x86_64 launch reached the Expo client, but the required Lecturer/App admin first screen was not verified. |
| A2 | NOT RUN | [preflight](./A2/preflight.txt); [05 evidence](../../../agents/05-admin-app-builder/executed.md) | — | No live lecturer OTP/room flow. |
| A3 | NOT RUN | [preflight](./A3/preflight.txt); [05 evidence](../../../agents/05-admin-app-builder/executed.md) | — | No live lecturer/student session flow. |
| A4 | NOT RUN | [preflight](./A4/preflight.txt); [05 evidence](../../../agents/05-admin-app-builder/executed.md) | — | No owner place/geofence flow. |
| A5 | NOT RUN | [preflight](./A5/preflight.txt); [05 evidence](../../../agents/05-admin-app-builder/executed.md) | — | No live school-admin strictness flow. |
| A6 | NOT RUN | [preflight](./A6/preflight.txt); [05 evidence](../../../agents/05-admin-app-builder/executed.md) | — | No lecturer-phone enrollment flow. |
| P1 | NOT RUN | [inventory](./emulator-physical-inventory-20261218.txt); [P1 inventory](./P1/adb-inventory.txt) | — | One physical Infinix is recorded; two physical phones are required. |
| P2 | NOT RUN | [inventory](./emulator-physical-inventory-20261218.txt); [P2 inventory](./P2/adb-camera-inventory.txt) | — | No compatible app installed on physical phone for camera/face runtime. |
| P3 | NOT RUN | [inventory](./emulator-physical-inventory-20261218.txt); [P3 inventory](./P3/adb-integrity-inventory.txt) | — | No physical mock-location/integrity runtime evidence. |
| E1 | NOT RUN | [G13 audit](./G13/G13-audit.md); [browser run](./W2-W7-browser.log) | — | No integrated live queue scenario. |
| E2 | NOT RUN | [G13 audit](./G13/G13-audit.md); [inventory](./emulator-physical-inventory-20261218.txt) | — | No integrated attendance scenario. |
| E3 | NOT RUN | [G13 audit](./G13/G13-audit.md); [inventory](./emulator-physical-inventory-20261218.txt) | — | No integrated strictness/audit scenario. |
| E4 | NOT RUN | [G13 audit](./G13/G13-audit.md); [inventory](./emulator-physical-inventory-20261218.txt) | — | No integrated revoke/rebind scenario. |
| G12-T01 | FAIL | [static review](./G12/static-review-20261217.md); [security findings](../../security-findings.md) | — | Open S1/S2 findings and runtime-control evidence gaps remain. |
| G12-T02 | NOT RUN | [static review](./G12/static-review-20261217.md) | — | Source inspection is not runtime proof of face/photo/guest-template behavior. |
| G12-T03 | BLOCKED-HUMAN | [static review](./G12/static-review-20261217.md); [G13 audit](./G13/G13-audit.md) | — | NH-013 legal review and NH-024 risk decision remain open. |
| G13 | NOT RUN | [independent audit](./G13/G13-audit.md); [gate status](../../status.md) | — | Independent reviewer concluded NOT READY; do not mark PASS. |

## Additional user-request checks from the continuation

| Test ID | Result | Evidence | Fixes made (file and reason) | Evidence note |
|---|---|---|---|---|
| X1 | FAIL | [live runtime probes](./runtime-continuation-20261218.log) | The response scrubber source fix and stream regression test were made earlier in this task; no further code change was made here. | The pre-existing backend on 1387 still displayed a serialized ReadStream object. Chrome on the separate task-owned development backend at 1388 displayed the Strapi login form after `/admin` redirected to `/admin/auth/login`, verifying the fix in a freshly loaded process; the existing 1387 process was not restarted. |
| X2 | FAIL | [live runtime probes](./runtime-continuation-20261218.log); [task-owned socket connections](./X2/task-owned-socket-connections-20261218.log) | Socket host-binding and connection-logging changes were made earlier; no further code change was made here. | Updated main/device socket source was started on isolated ports 3006/3009 and logged the device connection successfully. Existing ports 3005/3008 remain in the old processes, and the backend bridge's successful event-delivery log was not triggered without an approved authenticated mutation. |
| X3 | NOT RUN | [student Metro retry](./S1/student-metro-retry-20261218.log); [reconnection checks](./S1/student-devlauncher-reconnect-20261218.log) | — | Metro `/status` over LAN and the Expo Router entry bundle succeeded, but selecting the LAN server left DevLauncher on “Reloading...”. No student app UI loaded. |
| X4 | PASS | [web role toggle](./W1/login-role-switch-20261218.log); [responsive check](./W1/login-responsive-20261218.log) | — | The live login page showed the requested role controls; Queue admin revealed Full name and switching back removed it. No OTP or form submission occurred. |

## What the owner should test by hand

After the backend/authenticated-test prerequisites and safe local service availability are resolved:

1. Re-run B3 twice using tagged local dummy data; compare entity counts and retain the tagged records for owner review. Verify B4 known/unknown request parity, verify-code behavior, expiry, three-attempt lockout and that codes appear only in the approved development outbox without copying any OTP into logs. Do not remove test data unless the owner later asks for cleanup.
2. For B5-B12, execute the documented role/scope, policy, enrollment rollback, device-signature/rebind, queue timing and lifecycle scenarios against the local development database. Record each response, role, row count and audit result; do not infer runtime results from unit tests.
3. On the web app, capture browser console/network results while exercising W1-W7 after authenticated routes are available. Verify queue requirements ordering/empty behavior, live line updates, print output and settings source/scope.
4. On two real phones, record models/OS; run S1-S9 and A1-A6 only after app screens load. For P1 measure the three rotated BLE tokens and record RSSI at 5/10/20/30 m. For P2 record match scores/FAR/FRR and verify no image remains. For P3 execute mock-location scenarios. Then run E1-E4 with tagged local data and preserve separate evidence per ID.
5. Have the owner observe the unchanged baseline and record the explicit G3/G4 verdict; complete an independent G13 review only after predecessor gates and the one-branch pilot checklist are complete.

## BLOCKED-HUMAN decisions and recommendations

- **NH-013 legal/data-protection review:** obtain qualified review for Zambia and intended launch jurisdictions before pilot; do not treat this report as legal approval.
- **NH-024 Play Integrity/residual risk:** do not waive silently. Require a verified control or an explicit owner risk decision before pilot.
- **NH-015 baseline observation:** owner should observe the baseline and record an explicit verdict before claiming G4.
- **Physical test resources:** make a second physical Android phone available for P1 and a compatible build/device setup for P2/P3; no device result is inferred from emulator evidence.
- **SMS provider/payment:** record the owner's provider and cost decision before representing SMS OTP as production-ready.

## Remaining risks and evidence limits

- The 29/29 backend suite is a unit/script-suite result, not a substitute for the live API, database or role matrix.
- The previous matrix overstated B5 and W1 and gave runtime-looking PASS labels to unit-only evidence for B6-B12; these are narrowed above.
- S1/A1 have a launch attempt but not the required clean/usable first screen. One physical Infinix was inventoried; two physical devices were not available for Bluetooth verification.
- The updated source is verified in task-owned development processes on 1388 (backend), 3006/3009 (sockets), but the pre-existing services on 1387/3005/3008 were not restarted. Port 1387 still returns the `/admin` ReadStream JSON error; port 3008 still reports its device bridge disconnected. The backend event-bridge success log was not triggered because that requires an authenticated queue/attendance mutation, which was not approved.
- The student Metro endpoint returned HTTP 200 over LAN and compiled the Expo Router entry bundle (1,432 modules). Selecting its recent LAN URL in the emulator still left the DevLauncher on “Reloading...”; enrollment, queue and attendance screens were not reached. See the [Metro retry log](./S1/student-metro-retry-20261218.log) and [reconnection log](./S1/student-devlauncher-reconnect-20261218.log). The task-owned student Metro process is currently running on port 8081, the development backend on port 1388, and the rebuilt frontend production server on port 3014. The frontend login page's tablet-width overflow was fixed and rechecked. The task-created emulator reverse mapping for tcp:8081 remains active.
- G12-T01 is FAIL, G12-T02 remains unverified at runtime, and G12-T03 is blocked on human/legal decisions. G13 remains NOT RUN/NOT READY.
- The broader task includes the application fixes and focused backend/student checks documented in the linked evidence. This continuation added the DevLauncher reconnection log and performed emulator, Metro and local HTTP/WebSocket diagnostics; it did not create another OTP, enrollment or account, delete test data, or expose a secret. The pending development enrollment and ignored OTP outbox are intentionally retained. The currently running task-owned Metro and development backend are distinct from the pre-existing backend/socket processes, which remain untouched.
