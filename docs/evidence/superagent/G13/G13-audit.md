# G13 Independent Pilot-Readiness Audit

Date: 2026-12-17
Reviewer: 10-independent-reviewer
Result: NOT READY — G13 must remain `not run`; no PASS is supported.

## Gate-level decision

`docs/status.md` records G8, G9, G10, G11, G12 and G13 as `not run`. G13 requires G8-G12, no required gate marked not run, and a complete pilot checklist for one university branch. The checklist is absent: `docs/superagent/` contains only `TEST-MATRIX.md` and `DELEGATION-LOG.md`; no pilot/checklist file was found under `docs/`. NH-013 (qualified legal/data-protection review) and NH-015 (owner observation/verdict after G3) remain open. These are independent blockers even if every test-matrix PASS were accepted.

## Matrix and evidence reconciliation

- **B1 — PASS needs a count correction.** `B1/backend-build.log` records `npm run build`, exit 0. `B1/backend-test.log` records 30 scripts, 29 passed and `test:student-retention` failed. The later `B1/complete-suite-followup.log` records 29/29 scripts passed, exit 0; `docs/heavy-jobs.md` confirms that outcome. Thus the current suite passed, but the matrix's “all 30 unit-test scripts pass” is contradicted by the latest evidence; correct the count to 29/29, and retain the earlier failure as historical.
- **B2-B4 — classifications broadly supported.** B2 is explicitly partial and its existing-listener result is historical; the current listener check finds 1387 free. B3 is NOT RUN and its count log shows the attempted API reads returned 403, not seed counts. B4 is FAIL and its known/unknown OTP requests both returned 403.
- **B5 — PASS overstates the evidence.** The live probes show 403 for the listed unauthenticated routes. The matrix steps also require wrong-role, right-role, spoofed-user, pagination and redaction checks; no authenticated live result for those cases is recorded. Unit policy/route tests do not establish those runtime outcomes. Classify the full B5 flow as NOT VERIFIED until such evidence exists.
- **B6-B11 — limited to unit evidence.** The complete suite supports settings cascade, attendance-policy, enrollment, binding/strictness and queue logic at unit level. It does not show the corresponding live API/UI or device flows. B7 itself says the live device matrix was not run. Keep these PASS labels explicitly scoped to unit coverage; do not treat them as G5-G10 verification.
- **B12 — package-suite PASS, scenario list not fully traceable.** `B12/complete-suite.log` records `package test:* suite`, exit 0, `scripts=29 passed=29 failed=0`. The log includes evidence for some named cases (including session-start uniqueness race, duplicate check-in, OTP/stale-enrollment cleanup and idempotent bootstrap). It does not itemize every matrix scenario, including crossing polygons and lecturer changes. The suite result is verified; those individual claims are not independently traceable from this log.
- **K1-K3 — supported for the loopback tests.** Syntax checks and health probes are recorded; K2 shows anonymous refusal, user-room separation and origin allow/deny; K3 records device registration/location, anonymous refusal, bridge reconnect, stable registration count through main restart, and zero registered devices after client disconnect. K1 cleanup evidence records zero node processes and zero test listeners.
- **W1 — build/HTTP/login supported, browser-error count not reproducible from saved evidence.** Build exit 0, `/` and `/portal` HTTP 200, login screenshot, task-owned server stop and port-clear evidence are present. No saved browser-console/network report supports the matrix's exact “0 console/page errors, failed requests or HTTP >=400” assertion; the HTTP smoke log only records the two 200 responses.
- **W2-W7 — NOT RUN for authenticated workflows is accurate.** Browser logs/screenshots show login modes and protected-route redirects; OTP, authenticated queue, print and settings flows are explicitly unrun because backend 1387 did not bind.
- **S1-S9 — NOT RUN is supported.** emulator-5554 and emulator-5556 are both x86_64. The S1 native build attempts did not produce an installable student APK: the existing student build was ABI-incompatible and later x86_64 build attempts failed/stopped before APK production. No student package is installed on either emulator, and no live S2-S9 flow was run.
- **A1 — FAIL due to ARM64/native ABI mismatch.** emulator-5556 is x86_64 and the existing admin APK contains ARM64 native libraries. `docs/evidence/superagent/A1/diagnosis.txt` records `SoLoaderDSONotFoundError` for `libreactnative.so`; `docs/evidence/superagent/A1/logcat.txt` and `docs/evidence/superagent/A1/admin-ui.xml` confirm the native crash/splash state. This is a FAIL for A1, not NOT RUN.
- **A2-A6 — NOT RUN.** The preflights at `docs/evidence/superagent/A2/preflight.txt` through `docs/evidence/superagent/A6/preflight.txt` confirm that live backend 1387, socket 3008 and React role UI were unavailable. No OTP, room, attendance, owner-settings, strictness or lecturer-enrollment runtime action was performed.
- **Missing evidence paths:** `docs/evidence/superagent/P1/`, `P2/`, `P3/`, and `E1/`-`E4/` do not exist despite being cited as matrix evidence. These rows are NOT RUN, so this does not create a false PASS, but the cited blocker evidence is missing. The pilot checklist is also absent; G12 evidence exists and is assessed below.
- **G12 — not passed.** The current matrix now has G12-T01 FAIL and G12-T02/T03 PARTIAL. The static review reports open S1/S2 findings (including cross-branch queue access, rebind scope, socket authorization/binding, unsupported face evaluation and absent Play Integrity); T02/T03 also lack runtime and legal review. `docs/status.md` still says G12 `not run`, not PASS. The G12 evidence directory does exist; its new report makes the blocker explicit.

## Process cleanup and current availability

At 2026-12-17 10:11 +02:00, read-only inspection found no listeners on 1387, 3014, 3005, 3008, 8081 or 13900, and no `node.exe`, `npm.exe` or `java.exe` processes. The recorded W1 and W2-W7 cleanup logs also show task-owned services stopped and ports clear. Two `emulator.exe` and two `qemu-system-x86_64.exe` processes remain; ADB lists emulator-5554 and emulator-5556 only. They were not stopped because ownership is not established. No physical phone is attached.

## Native emulator reconciliation

- Emulator inventory: `docs/evidence/superagent/S1/adb-devices.txt`, `docs/evidence/superagent/P1/adb-inventory.txt`, `docs/evidence/superagent/A1/preflight.txt` and `docs/evidence/superagent/A1/diagnosis.txt` show two targets, emulator-5554 and emulator-5556, both x86_64 (API 33 and API 34). There is no physical phone target.
- Native build evidence: `docs/evidence/superagent/S1/gradle-x86_64-build.log`, `docs/evidence/superagent/S1/gradle-x86_64-build-retry.log` and `docs/evidence/superagent/S1/gradle-x86_64-build-retry2.log` record student native build attempts that did not produce an APK. `docs/evidence/superagent/S1/emulator-5554-install.log` records `INSTALL_FAILED_NO_MATCHING_ABIS` for the attempted existing APK.
- A1 evidence: `docs/evidence/superagent/A1/diagnosis.txt` is authoritative for the ARM64/native ABI mismatch; `docs/evidence/superagent/A1/logcat.txt` records the `SoLoaderDSONotFoundError`.
- S1-S9: all NOT RUN. Unit/native policy evidence under `docs/evidence/superagent/S6/native-attendance-tests.log` and `docs/evidence/superagent/S8/`/`S9/` does not replace runtime app or emulator flows.
- A1: FAIL; A2-A6: NOT RUN.
- P1-P3: NOT RUN. `docs/evidence/superagent/P1/adb-inventory.txt`, `docs/evidence/superagent/P2/adb-camera-inventory.txt` and `docs/evidence/superagent/P3/adb-integrity-inventory.txt` show only emulator targets. No physical phone was attached over USB or wireless, so real Bluetooth, camera/face/liveness and Play/mock-integrity behavior is unverified.

## Remaining human and physical blockers

- Required predecessor gates G8-G12 remain `not run` in `docs/status.md`; G12-T01 is additionally FAIL in the current matrix. Backend 1387 is unavailable and authenticated/dummy-seed flows were not completed.
- No compatible student app launch on emulator-5554; admin emulator-5556 only reached splash. Neither substitutes for the physical-phone gates.
- Pilot evidence needs physical devices/camera for peer/Bluetooth, face/liveness and mock-location verification; the two connected targets are emulators only.
- NH-013 requires qualified legal/data-protection review before pilot; NH-015 requires the owner to observe G3 and record a verdict. NH-007's Bluetooth threshold remains uncalibrated until real-building measurements at 5/10/20/30 metres.
- The one-university-branch pilot checklist is not present or completed.

## Recommendation

Do not mark G13 PASS. Keep it `not run` (or mark FAIL only if the project gate convention uses FAIL for unmet prerequisites). Correct the B1 suite count, narrow B5 to NOT VERIFIED until authenticated role cases are evidenced, preserve the unit-only scope of B6-B12, add durable evidence for W1 browser error checks, resolve G12-T01 and the G12-T02/T03 blockers, and collect the missing physical/legal/owner/checklist evidence before a fresh G13 review.
