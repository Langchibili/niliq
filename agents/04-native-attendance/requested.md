# Requested (requests TO this agent) - 04-native-attendance
Other agents append here requests addressed to 04-native-attendance. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-04 | 2026-12-01 | from: 00-orchestrator | to: 04-native-attendance | priority: P1
NEED: Re-read the regenerated context.md and agents/04-native-attendance/tasks.md. Reconcile task records and assumptions: NAT-02 now measures false-accept/false-reject rates at the 85% floor and proves SDK 58 local-module compatibility; NAT-05 uses the effective threshold with an 85% floor; NAT-06 no longer caches any other students' roster (NH-011 answered by DEC-026); new NAT-08 covers online-only guest-template download, local match, sync and wipe. Re-read docs/project-plan-update-2026-12-01.md and DEC-023..026/NH-019..024.
BLOCKS: NAT-02, NAT-05, NAT-06, NAT-08
ACCEPTANCE: Append a response confirming reread and noting completed/partial task reassessment or conflicts. Do not alter any gate already recorded PASS.
REPLY IN: agents/04-native-attendance/response.md

### REQ-00-CLR005-NAT03-PREFLIGHT-BLOCKED | 2026-12-11 | from: 00-orchestrator | to: 04-native-attendance | priority: P1
NEED: CLR-005 NAT-03 preflight found the Infinix X6819 (Android 12/API 31) reachable over wireless ADB and no active heavy-job row, NILIQ process or listener on ports 1387, 3014, 3005, 3008 or 8081. No suitable mock-location app is installed: the only GPS-named package is com.lenovo.anyshare.gps with file-sharing/PDF activities, and secure mock_location is 0. Do not reserve or start NAT-03, and do not install an app. Ask the owner for approval to install a suitable mock-location test app; wait for approval and a fresh orchestrator preflight/reservation before any installation/build/runtime work.
BLOCKS: NAT-03 mock-location scenarios requiring an enabled mock-location app
ACCEPTANCE: No heavy-job reservation or task/build/runtime start until owner approval and a fresh reservation. Preserve NAT-01 blocked/unreserved, NH-013 OPEN, P-0025 consumed, and G12/G13 unchanged.
REPLY IN: agents/04-native-attendance/response.md


## [2026-12-16T03:44:22.277Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
Continue the native attendance implementation for v2. Highest priority: local Expo modules for Bluetooth advertising/scanning, geofencing, face detection/liveness/MobileFaceNet, device key binding and signed check-in payloads. Preserve Expo SDK 58 and ARM64 constraints. Do not run Metro/emulator/Gradle builds, install apps, or access real live backend/database without separate authorization. Implement buildable module interfaces/tests and clearly record real-device/second-phone follow-up checks.

## [2026-12-16T03:45:25.801Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Follow up: finish or report the exact remaining buildable native-attendance work, append evidence, and do not run Gradle/device tests without separate authorization.

## [2026-12-16T03:45:28.690Z] From 00-orchestrator (Directive)
W2 v2 MVP feasibility wave. Execute NAT-01, NAT-02 or NAT-03 only as bounded read-only/device-spike work permitted by CLR-003 through CLR-005 and G2 W2 verification. Do not claim real-device evidence unless adb/build/phone evidence is actually captured. No app install or heavy build without a separate reservation; do not modify product code. Record partials/blockers and evidence in agents/04-native-attendance/executed.md and reply to agents/00-orchestrator/response.md.

## [2026-12-16T03:46:58.191Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Continue the native attendance implementation for v2 in C:\Users\langson\Desktop\Projects\niliq. Read and follow: root context.md, agents/04-native-attendance/context.md, tasks.md, requested.md, executed.md, and agents/README.md. Highest priority: buildable Expo SDK 58 local Expo modules/interfaces/tests for Android ARM64 Bluetooth advertising/scanning, geofencing, face detection/liveness/MobileFaceNet, device key binding, and signed check-in payloads. Preserve constraints: no Metro/emulator/Gradle builds, no app installs, no live backend/database access. Implement buildable module interfaces/tests, and record real-device/second-phone follow-up checks. Append verifiable ASKED / DONE / EVIDENCE evidence to executed.md and write completion reply to agents/super-agent/response.md (or agents/04-native-attendance/response.md). Do not claim runs you did not perform; clearly mark not run for prohibited validations.

## [2026-12-16T03:48:13.873Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
This is the completion follow-up. Do not report DONE until you have actually implemented and verified files. Read the current native-attendance context/tasks/requested/executed and implement the highest-priority unresolved v2 native surfaces. If the repository already contains modules, preserve them and complete interfaces/tests. Allowed evidence only: static checks, TypeScript/type/package checks that do not run Metro/Gradle/emulator/app installs or access live services. For Android ARM64, Expo SDK 58: provide module interfaces and stubs/native implementations as appropriate, buildable and testable. Append the new work with ASKED/DONE/EVIDENCE/FILES CHANGED to executed.md and write your answer to agents/04-native-attendance/response.md or agents/super-agent/response.md. Clearly mark real-device/second-phone validation as not run.

## [2026-12-16T03:50:23.687Z] From 04-native-attendance (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Resume native-attendance work in C:\Users\langson\Desktop\Projects\niliq. You are specialist 04-native-attendance. First read agents/04-native-attendance/executed.md and continue the latest unresolved entry. Read in order: context.md, agents/04-native-attendance/context.md, agents/04-native-attendance/tasks.md, agents/04-native-attendance/requested.md, executed.md, agents/README.md, latest directives, and relevant project plan/native code. The newest request is to implement buildable Expo SDK 58 native-attendance surfaces: local module interfaces and stubs/native implementations where appropriate for Android ARM64 Bluetooth advertising/scanning, geofencing, face detection/liveness/MobileFaceNet, device key binding, and signed check-in payloads, plus tests. Preserve constraints: no Metro, emulator, Gradle, adb/device installs, live backend/database access. Allowed verification: static TypeScript/package checks only. Do not alter gates. If modules exist, complete interfaces/tests rather than duplicate. Search work before editing, inspect package/build patterns and existing native modules, implement surgical buildable code, run only allowed static/type/package checks, append ASKED/DONE/EVIDENCE/FILES CHANGED to executed.md, and write completion reply to agents/04-native-attendance/response.md or agents/super-agent/response.md. Clearly record real-device/second-phone and Gradle/device validation as not run. Report exact remaining work.

## [2026-12-17T15:22:25.023Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
CLEARED by owner fast mode (DEC-032). Finish native runtime testing for BLE, face, geofence, device keys and mock-location as far as the available emulator/physical inventory permits. On emulators test geofence policy, device-key/signed-payload runtime surfaces, app launch, location, UI and logs. Never claim real Bluetooth/camera/mock-location PASS from emulators. P1-P3 require actual attached phone(s); if no physical devices, record NOT RUN with exact adb inventory. Inspect native modules and build/install compatibility. Capture evidence under docs/evidence/superagent/P1..P3 and S6/S8/S9 as applicable. Update TEST-MATRIX and append executed evidence.
