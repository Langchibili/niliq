# State snapshot (rewritten by the lead every session)

## 2026-12-10 | lead first-run update

### Owner MVP direction (2026-12-10)
Prioritize completing a functional MVP end-to-end; defer nonessential refinements. Owner defaults: configurable provisional -65 dBm RSSI for MVP, marked uncalibrated until measurement at 5/10/20/30 m before a room-accuracy or pilot claim; float32 face vectors for MVP with int8 evaluation later; keep the 85% face-similarity floor. Draft consent is acceptable for development only; no compliance claim or pilot before qualified legal review. After G3, the owner will observe the baseline and may record "accept for MVP; no changes now." The single owner-authorized lockfile recreation attempt (DEC-036/NH-027) has been consumed and ended blocked; no additional package/lockfile action is authorized absent a new owner decision.

### Gates
G0 and G1 PASS. G2 LEAD-VERIFIED under W2 with five evidence paths in docs/status.md. G3 through G13 remain not run. G12 and G13 cannot be cleared by DEC-032.

### Per agent
- 00-orchestrator: P-0022 DONE. Confirmed DEC-032/W2; found no active stale heavy-job row or project-owned process, so made no queue cleanup; appended notices to agents 01-10. P-0023 DONE: recorded MVP defaults as DEC-033–035 and conditional lockfile recovery as DEC-036/NH-027; NH-015 and NH-013 remain open; sent agent 02 a read-only diagnosis request. P-0025 DONE: fresh preflight passed and exactly one recovery reservation was recorded, then P-0025 closed incomplete/blocked. P-0027 identified NAT-01 as next; P-0028 preflight found only one phone and correctly left NAT-01 blocked/unreserved. P-0029 recommended SEC-01; P-0031 recommended SEC-02; P-0033 recommended NAT-03; P-0034 preflight found the test app missing. Owner supplied a candidate app/source under P-0035; explicit approval and fresh preflight/reservation remain pending.
- 09-security-reviewer: SEC-01 DONE as traceability-only; SEC-02 DONE as a redacted static source review. Agent 09 reports no literal secret-assignment match or reproduced source pattern for the ten known defects in reviewed source; environment-backed secret references were recorded without values. The findings explicitly distinguish source observations from runtime behavior. No tests/services/product/package/gate changes; NH-013 remains OPEN; G12/G13 remain not run.
- 01-documenter: G1 documentation completed and reviewed PASS; no first-run mismatch found.
- 02-backend-builder: BKD implementation work is substantially static/tested. P-0019's install exited 0 but the incremental lockfile diff was 8,965 insertions/10,316 deletions. Under P-0025, exactly one npm install exited 0; only the lockfile was recreated, package.json stayed unchanged, and evidence was preserved. Patch-package still printed the ambiguous marker `@strapi/core@5.64.0 ?`, so agent 02 correctly stopped before the Strapi import check and closed P-0025 incomplete/blocked. The one authorized recovery is consumed; no retry or package repair is authorized.
- 03-sockets-builder: static and mock/socket isolation checks exist; live authenticated socket evidence and SKT-03 remain gated by G4/G5.
- 04-native-attendance: NAT-01 Bluetooth feasibility spike remains blocked/unreserved because only one phone was available. NAT-03 mock-location/integrity spike is cleared as CLR-005 under DEC-032, but preflight found no suitable mock-location app installed. Owner supplied Fake GPS location by Lexa (com.lexa.fakegps), Google Play only, for review. No app, reservation or task was started; explicit approval is required before installation/settings changes, followed by fresh preflight/reservation. The supplied app details and test matrix are not independently verified/approved.
- 05-admin-app-builder: admin APK was built, installed, launched and a first-screen screenshot exists; this alone does not satisfy all G3 criteria.
- 06-student-app-builder: student APK build and first-screen screenshot exist; this alone does not satisfy all G3 criteria.
- 07-web-builder: Next.js build and initial scaffold web screenshot exist; browser verification of current app changes remains not run and production start needs owner approval.
- 08-qa: test-plan and focused evidence exist; gate verification remains incomplete.
- 10-independent-reviewer: G1 PASS and a G2 FAIL audit against older candidate logs are documented; the current five evidence files cited by docs/status.md each show command and exit 0 on line 1. G2 remains LEAD-VERIFIED under W2; G12/G13 audits remain blocked.

### Runtime
- Lead preflight on 2026-12-10 found adb, node v24.19.0, npm 11.17.0 and netstat available. ADB lists Infinix X6819 over wireless debugging; no phone install, launch or UI check was run.
- netstat found no listeners on 1387, 3014, 3005, 3008 or 8081.
- No NILIQ-owned Node/npm/npx process was found; unrelated PLA/placo Strapi processes are running and were not touched.
- Browser tool was not shared; HTTP checks returned no response on the five target ports and click/console verification is not run.
- The two socket entrypoints and device socket entrypoint pass `node --check`; `git diff --check` passes.

### Mismatches
- Owner's current MVP-first direction superseded the earlier lockfile hold only for the bounded diagnosis and one authorized lockfile recreation. That one attempt is now consumed; no further package/lockfile action is authorized without a new owner decision.
- Independent-reviewer G2 FAIL response audited older candidate logs (backend-build.log, sockets-check.log, admin-tsc.log, web-build.log). The five current files cited in docs/status.md—backend-build-20261205.log, lead sockets-node-check.log, lead admin-tsc.log, student-tsc.log and web-build-20261207.log—were directly opened and each has the command and exit 0 on line 1. No gate change was made; G2 remains LEAD-VERIFIED under W2.
- P-0022 report matches the lead's independent process/port and 10/10 broadcast checks.
- G3 remains not run: prior Strapi starts did not listen (one used port 1343, not configured 1387); latest backend evidence points to but does not prove a Lodash named-export incompatibility as the runtime cause.
- G3 app evidence exists for student and admin first screens, and web screenshot evidence exists, but backend and live web/socket runtime state is incomplete.
- P-0011 confirms Strapi 5.65.0 retains the failing named Lodash import; no upgrade or build occurred.
- P-0012 confirms the proposed default-import/destructure pattern works in isolation. Under P-0015, patch-package failed to find the root target and the import probe returned ERR_MODULE_NOT_FOUND; compatibility remains unverified.
- P-0014 opened the first dependency-restore/application reservation. Agent 02 stopped after failed patch verification; P-0016 closed it at the evidence-backed 2026-12-08T19:48:14+02:00 timestamp as incomplete/blocked. P-0018 opened a fresh restore-only row after queue/process/port clearance. P-0019 ran one install and hit the explicit broad-churn stop condition: incremental lockfile change 8,965 additions/10,316 deletions. Patch application and runtime import remain unverified. P-0020 closed the row at 2026-12-09T20:02:03+02:00 and instructed preserving current files pending separate owner/lead review. No retry or build is authorized.
- P-0025 closed incomplete/blocked after one authorized recovery: install exit 0 and expected lock/source entries are present, but patch application is not explicitly verified and import was not run under the stop rule. Hashes of the current lockfile and package.json match preserved evidence. Do not treat package installation success as backend runtime verification.
- P-0028 preflight found no active heavy-job row or relevant project process/listener, but only one Infinix X6819 was discoverable over ADB. NAT-01 acceptance requires two phones; no reservation or build was started. Second-phone availability is the current blocker for NAT-01.
- P-0034 NAT-03 preflight found the Infinix reachable and queue clear, but no suitable mock-location test app installed (the only GPS-named app is unrelated; secure mock_location is 0). No install/reservation/start occurred. Owner approval is needed before any app installation; any subsequent attempt requires fresh preflight and reservation.


