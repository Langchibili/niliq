# Gate status
Owner: 00-orchestrator. Only this agent edits this file; others ask through requested.md.

| Gate | Name | Status | Evidence path | Reviewer response |
|---|---|---|---|---|
| G0 | Coordination ready | PASS | agents/00-orchestrator/executed.md | ORC-01..ORC-04 |
| G1 | Documentation complete | PASS | docs/evidence/G1/schema-file-count.txt; docs/evidence/G1/campus-backend-files.txt; docs/evidence/G1/index-check.txt; docs/review-log.md | RES-G1 |
| G2 | Baseline builds unchanged | LEAD-VERIFIED 2026-12-08, evidence docs/evidence/G2/backend-build-20261205.log; docs/evidence/lead/2026-12-08/sockets-node-check.log; docs/evidence/lead/2026-12-08/admin-tsc.log; docs/evidence/G2/student-tsc.log; docs/evidence/G2/web-build-20261207.log | docs/evidence/G2/backend-build-20261205.log; docs/evidence/lead/2026-12-08/sockets-node-check.log; docs/evidence/lead/2026-12-08/admin-tsc.log; docs/evidence/G2/student-tsc.log; docs/evidence/G2/web-build-20261207.log | W2 |
| G3 | Baseline runs on the real target device | not run | none | none |
| G4 | Owner has observed the baseline | not run | none | none |
| G5 | Foundation verified | not run | none | none |
| G6 | Enrollment verified on a real device | not run | none | none |
| G7 | Attendance core verified on two real phones | not run | none | none |
| G8 | Peer and shared-phone flows verified | not run | none | none |
| G9 | Records and web verified | not run | none | none |
| G10 | Queues verified | not run | none | none |
| G11 | Owner changes applied and re-checked | not run | none | none |
| G12 | Security and privacy review passed | not run | none | none |
| G13 | Pilot readiness audit passed | not run | none | none |

Status values: PASS, FAIL, not run. PASS needs an evidence path that exists and a reviewer response ID.
