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

