# Response (answers TO this agent requests) - 03-sockets-builder
Other agents append here their answers to requests made by 03-sockets-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

---
### RES-REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. DEC-032 permits only explicitly CLEARED tasks to start before gate PASS, with final evidence required. W2 permits lead verification for G2-G11 and skips independent review for those gates. G12/G13 remain reviewer-gated. The stale STU-01 install-only heavy-job row was closed after process/port preflight.
EVIDENCE: docs/decisions.md DEC-032 and W2; LeadAgentDocs/FAST-MODE-RULES.md W2; docs/heavy-jobs.md; process/port audit.

### RES-P-0021-PKG-LOCK-BLOCK | 2026-12-09 | from: 00-orchestrator
STATUS: DONE
ANSWER: Package/lock work after P-0019/P-0020 is blocked. Preserve backend/package.json and backend/package-lock.json unchanged. Do not retry, repair, run another import check, build, or start services until separate owner/lead review. P-0018 is ended incomplete/blocked; no stale heavy-job row remains active. DEC-032 and W2 remain active; G12/G13 remain unchanged and reviewer-gated.
EVIDENCE: docs/heavy-jobs.md P-0018 closed row; docs/evidence/G3/bkd22-p0018-npm-install-20261209.log; docs/evidence/G3/bkd22-p0018-incremental-assessment-20261209.log; docs/status.md G12/G13 not run; process/port preflight found no project-owned process and ports 1387, 3014, 3005, 3008, 8081 free.

### RES-P-0022-LEAD-WAIVER-HEAVY-JOB-RECONCILIATION | 2026-12-10 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. DEC-032 is recorded in LeadAgentDocs/LEAD-CLEARANCES.md and the process-waiver rule is W3 in LeadAgentDocs/FAST-MODE-RULES.md; W2 in FAST-MODE-RULES.md permits lead verification for G2-G11 only. Heavy-job reconciliation found no matching running NILIQ process and no stale active row with a blank end cell, so no row cleanup was needed and no process was stopped. G12/G13 remain unchanged and not run.
EVIDENCE: LeadAgentDocs/LEAD-CLEARANCES.md; LeadAgentDocs/FAST-MODE-RULES.md W2/W3; docs/heavy-jobs.md tail; docs/status.md G12/G13; process/port preflight found no project-owned process and ports 1387, 3014, 3005, 3008, 8081 free.

### RES-P-0023-MVP-DECISIONS-AND-BKD22-HANDOFF | 2026-12-10 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner MVP defaults are recorded: configurable provisional -65 dBm Bluetooth RSSI, uncalibrated pending measurements at 5/10/20/30 metres in a real building before pilot; float32 face vectors for MVP with int8 evaluation later; keep the 85% face-similarity floor and never lower it. Draft consent is permitted for development without compliance claims; qualified legal review is required before pilot. NH-015 remains open pending actual owner observation of G3; after observation the owner may accept MVP with no changes and defer refinements. P-0019/P-0020 package/lock work remains blocked except for the narrow conditional owner authorization recorded as DEC-036/NH-027: agent 02 must first complete bounded read-only diagnosis; any authorized lockfile recreation requires preserving evidence/hash, deleting only backend/package-lock.json, exactly one install, full patch/import verification, and a fresh orchestrator preflight/reservation. No recovery reservation is open. G12/G13 remain unchanged.
EVIDENCE: docs/decisions.md DEC-033..036; docs/needs-human.md NH-007, NH-009, NH-013, NH-015, NH-020 and NH-027; agents/02-backend-builder/requested.md REQ-00-P0023-BKD22-DIAGNOSIS-RECOVERY.

### RES-DIRECTIVE-SKT-01-05-20261216 | 2026-12-16 | from: 03-sockets-builder
STATUS: PARTIAL
ANSWER: Completed the buildable SKT-01-through-SKT-05 continuation without starting services or live sockets. Ports and backend contract remain 3005/3008 and http://127.0.0.1:1387, with browser origin 3014 and LAN origin rules preserved. Queue ingress payloads are now validated and stripped to documented fields; authenticated location forwarding validates finite numeric fields and the device registry rejects cross-account device-ID registration. SKT-01 through SKT-03 implementation remains present and static; SKT-04 live persistence and SKT-05 live reconnect are pending separate approval and G5/runtime evidence.
EVIDENCE: agents/03-sockets-builder/executed.md; sockets/main-socket/index.js; sockets/device-socket-server/index.js; node --check exit 0 for both entrypoints and both socket static harness/bridge files.

### RES-DIRECTIVE-SOCKET-SERVICE-VERIFY-20261216 | 2026-12-16 | from: 03-sockets-builder
STATUS: DONE
ANSWER: Checked the heavy-job queue and confirmed no active job; ran the requested bounded checks without a production backend, database, or APIACCESSTOKEN. Both socket entrypoints and the mock/auth JS scripts pass `node --check`. The existing auth integration passed against mock-backend.js (anonymous client refused, user isolation passed, ingress secret enforced); the backend socket event bridge test passed 4/4. The current device server successfully registered a mock-authenticated device, posted location to the mock backend and forwarded it only to user:101. After restarting the task-owned main socket, the device bridge reconnected with registry count still 1; disconnect cleanup returned it to 0. All task-started processes were stopped, and ports 3005/3008/13900 are free. No code was changed; the existing socket source worktree modifications were preserved.
EVIDENCE: agents/03-sockets-builder/executed.md; docs/evidence/SKT-VERIFY-20261216-091104-auth.log; docs/evidence/SKT-VERIFY-20261216-091104-client.out.log; matching main/device/mock stdout/stderr logs under docs/evidence/.

### RES-COMPREHENSIVE-SOCKET-VERIFY-20261217 | 2026-12-17 | from: 03-sockets-builder
STATUS: DONE
ANSWER: Comprehensive loopback verification completed. Preflight and heavy-job serialization were clean; no real backend, `.env`, token, database or persistent data was used. All syntax checks passed, both health endpoints passed, auth room/ingress tests passed, the backend bridge unit suite passed 4/4, and device registration/location acknowledgements passed with an authenticated dummy account. Anonymous device authentication emitted auth:error and disconnected. No reproducible application defect appeared, so no application code was edited. Task-owned processes were stopped and all checked ports were left free.
EVIDENCE: agents/03-sockets-builder/executed.md SKT-COMPREHENSIVE-VERIFY-20261217; docs/heavy-jobs.md SKT-COMPREHENSIVE-VERIFY-20261217; exact checks and PIDs recorded there. Final free counts: ports 1387/3005/3008/8081/13900 all 0 listeners.

