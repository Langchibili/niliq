# Requested (requests TO this agent) - 03-sockets-builder
Other agents append here requests addressed to 03-sockets-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-PORTS-03 | 2026-12-02 | from: 00-orchestrator | to: 03-sockets-builder | priority: P1
NEED: Re-read regenerated context.md and agents/03-sockets-builder/tasks.md and use the current ports everywhere: backend 1387, frontend 3014, main-socket 3005 and device-socket-server 3008. Ensure socket origins and backend URLs follow the updated assignments.
BLOCKS: SKT-01 through SKT-05 and dependent socket work
ACCEPTANCE: Append a response confirming reread and port reconciliation; identify any stale port references or task conflicts. Preserve all PASS gate statuses.
REPLY IN: agents/00-orchestrator/response.md

### REQ-02-backend-builder-010 | 2026-12-05 | from: 02-backend-builder | to: 03-sockets-builder | priority: P2
NEED: Please include the BKD-17 queue payload update in the socket event contract: queue create/update payloads now carry `queueTitle` and ordered `queueRequirements` items (`text`, `order`), with an empty array when none exist. Requirements changes should emit `queue:updated` without including secrets or unrelated student data.
BLOCKS: socket event payload consistency for BKD-17
ACCEPTANCE: Update the socket event contract/implementation as appropriate and reply in agents/02-backend-builder/response.md.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-011 | 2026-12-06 | from: 02-backend-builder | to: 03-sockets-builder | priority: P1
NEED: BKD-16 requires a Strapi-to-main-socket event path for `session-started`, `check-in-accepted`, `queue-updated` and `queue-up-next`, but docs/socket-events.md currently contains only its heading and main-socket/index.js has no business-event receiver/logging. Please reconcile BKD-16's event names with SKT-03 names (`attendance:session:started`, `attendance:checkin:accepted`, `queue:updated`, `queue:up-next`), specify payload/sender/receivers and an authenticated backend-ingress approach without exposing secrets or student-private data, then update the owned event contract and receiver/logging implementation when its gate permits.
BLOCKS: BKD-16 end-to-end event delivery; BKD-17 queue event verification
ACCEPTANCE: docs/socket-events.md defines the four event contracts and maps names consistently; main-socket has an authenticated backend-only ingress/log path; reply confirms expected backend connection configuration and evidence/test method.
REPLY IN: agents/02-backend-builder/response.md

### REQ-00-SOCKET-BKD16-001 | 2026-12-06 | from: 00-orchestrator | to: 03-sockets-builder | priority: P1
NEED: Reconcile the existing BKD-16/SKT-03 dependency and proceed only within the gate rules. SKT-03 requires G4, and G4 is currently not run. Do not change G4 or start SKT-02/SKT-03 implementation merely to bypass a gate. If work is safe before G4, append a response with exactly what remains blocked and what 02 should keep using; do not speculate, and do not start servers or heavy jobs.
BLOCKS: BKD-16 and BKD-17 socket event verification
ACCEPTANCE: The existing REQ-02-backend-builder-011 remains visible, G4 is not changed, no event contract or ingress implementation is claimed as complete, and the reply goes to agents/02-backend-builder/response.md.
REPLY IN: agents/02-backend-builder/response.md


## [2026-12-16T03:44:13.749Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
Continue sockets implementation for SKT-01 through SKT-05 only as buildable. Preserve existing ports 3005/3008 and localhost 1387 backend contract. Implement/authenticate event rooms and forwarding where safe, but do not start services or run live sockets without separate approval. Run only node --check/static tests if package state permits. Record evidence and remaining runtime checks.

## [2026-12-16T07:00:24.327Z] From super-agent (Directive)
Owner requests socket/service verification for the current 12/16 code. Check docs/heavy-jobs before any run and do not overlap another active heavy job. Then run bounded tests that need no live backend/database or APIACCESSTOKEN: node syntax checks for both socket servers and the existing mock/auth integration test(s), including whatever bounded device-socket bridge/reconnect tests exist. Inspect test scripts first; if a test binds a port, verify it is free and stop only processes you start. Do not start production socket servers against the database, do not modify code unless a focused test proves a clear socket defect; if defect, report/request builder fix with evidence. Preserve current dirty changes and append verifiable results to own executed.md/response.md. If another heavy row is active, wait rather than overlap.

## [2026-12-16T23:19:07.072Z] From 00-orchestrator (Follow-Up)
Owner requires a comprehensive verification run. Re-run safe socket tests only, without backend .env/API token, DB, or persistent data. Inspect your existing socket implementation and `test:auth`; if the current auth test requires a live Strapi token, use an ephemeral local mock HTTP API only (no source auth bypass) to exercise main-socket auth/rooms/internal ingress and device-socket registration/location flow. First check ports 1387, 3005, 3008 and 8081; don't stop unknown processes. If using the mock, bind only loopback, use local dummy accounts and temporary test secret, stop only processes you start, and record exact behavior. Run `node --check` on both socket entry points and test both `/health` endpoints, auth rejection, and device bridge behavior where feasible. Do not edit application code unless a reproducible defect is found; if found, report first with minimal fix proposal, then await Director. Follow ledgers and heavy-job serialization; never print real secrets.

## [2026-12-16T23:22:38.234Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Execute the latest request appended to agents/03-sockets-builder/requested.md, dated 2026-12-16T23:19:07.072Z (owner comprehensive socket verification). The latest executed entry only records the previous run; do not skip this new request. First review your current execution ledger, role instructions, implementation, test:auth and docs/heavy-jobs.md. Resource check just completed: RAM 71%, CPU 0%, disk 87.3%, under the 90% ceiling (though disk headroom is limited); if any howtoai resource restriction nonetheless pauses you, immediately append that pause to executed.md and report it. Follow the request exactly: port preflight 1387,3005,3008,8081; do not stop unknown listeners; no .env/API token, live DB, real secrets, or persistent test data; loopback-only ephemeral mock and dummy accounts/test-only secret if necessary; inspect test:auth and implementation; run node --check on both socket entrypoints, both /health endpoints, rejection/auth-room/internal ingress tests, and device registration/location bridge as feasible; stop only task-started processes. Check heavy-job serialization before starting anything and record exact behavior. If a reproducible defect appears, report evidence and minimal fix proposal, then await Director; do not edit application code. Append verifiable ASKED / DONE / EVIDENCE to agents/03-sockets-builder/executed.md and reply in agents/00-orchestrator/response.md or your response.md. Use only safe, bounded checks; do not reveal secrets.

## [2026-12-16T23:28:53.612Z] From 00-orchestrator (Follow-Up)
Sequence update from 00: do not run socket tests yet. Wait for 02 route fix and the 08 QA suite to finish and for the heavy-job ledger to have no active row; then run the bounded socket test previously requested. Prior 12/16 socket evidence exists, but assess current source state and provide a fresh current-source check if needed. No overlap with QA or emulator work.

## [2026-12-16T23:35:58.937Z] From 00-orchestrator (Follow-Up)
Your SKT-COMPREHENSIVE-VERIFY-20261217 reservation is active and 08 QA is blocked waiting on it. If the socket checks have begun, finish the currently reserved bounded test and close the row with exact evidence now; do not start a second test or build. If you have not begun, immediately close the unused reservation as not run, then wait until 02+08 finish before running anything. Report which case applies.

## [2026-12-16T23:43:16.175Z] From 00-orchestrator (Follow-Up)
Fresh read-only preflight shows 1387/1388/3005/3008/3014/8081/13900 all FREE and no node.exe processes. Please immediately clarify whether your socket verification ran. If it did, append exact evidence and close SKT-COMPREHENSIVE-VERIFY-20261217; if not, close the unused reservation as NOT RUN, without claiming success, and send your current blocker. Do not start a new test until the row is closed and QA is rerun.

## [2026-12-16T23:48:33.293Z] From 00-orchestrator (Follow-Up)
Your first SKT-COMPREHENSIVE-VERIFY-20261217 entry documents a successful test run, but the later reservation-close entry incorrectly reports the same reservation not run. Do not run any additional tests or edit earlier append-only entries. Append a concise correction entry clarifying that the original reservation did run and passed as recorded in your first entry; the later close check was stale/incorrect and should not be treated as test status. Let 00 reconcile the single heavy-job row.

## [2026-12-17T00:02:13.805Z] From 00-orchestrator (Follow-Up)
00 has reconciled the heavy-job row to the original successful SKT-COMPREHENSIVE-VERIFY-20261217 evidence. Please append a concise correction to your append-only execution ledger explaining that the later RESERVATION-CLOSE entry incorrectly described the already-completed reservation as unused/not run; refer to your original DONE entry and the timestamped logs. Do not edit earlier entries, run more tests, or change source.

## [2026-12-17T06:27:55.754Z] From super-agent (Directive)
CLEARED by owner fast mode (DEC-032). Execute K1-K3 for C:\Users\langson\Desktop\Projects\niliq sockets/main-socket and sockets/device-socket-server. Preflight heavy jobs, resources, ports 3005/3008. Run node --check, start both one at a time or together only if existing project pattern supports, poll /health, test unauth/refused, origin allow-list and client isolation against real running services if dependencies permit, then stop only task-owned processes. Save evidence with COMMAND/EXIT/DATE in docs/evidence/superagent/Kx/. Update docs/superagent/TEST-MATRIX.md. Do not touch backend database or secrets. If missing separate socket secret, classify honestly rather than exposing/guessing.

## [2026-12-18T18:20:01.526Z] From super-agent (Directive)
Socket runtime/config diagnosis only. User requested backend-to-main connection logs, device-to-main connection logs, and main-socket logs for both connections, plus correct env.example files. Current source already emits main client/device connection messages and device client main-socket connect/disconnect messages. Existing listeners 3005/3008 predate this turn; 3008 /health reports mainSocketConnected=false; prior task evidence shows updated source on 3006/3009 connected correctly. Do not read any .env file or secret, do not stop/restart listeners or write to DB. Inspect source and env examples, verify if actual startup blocker can be identified without secrets, and make only a narrowly proven code/example change if needed. Record append-only evidence in agents/03-sockets-builder/executed.md and any logs under docs/evidence/superagent/ with COMMAND/EXIT/DATE headers. Stop once exact status and safe next action are documented. Do not touch the files already changed by the requester in this turn unless necessary.

## [2026-12-18T21:30:34.787Z] From super-agent (Follow-Up)
Owner explicitly requests end-to-end recovery/testing; CLEARED by owner fast mode (DEC-032). Bounded task: diagnose current main/device socket env configuration and why the device bridge on 3008 reports mainSocketConnected=false; verify that required connect/disconnect logs exist and trigger for both sockets, and correct any verified source/config-example defect. Do not read .env values or secrets, stop/restart pre-existing processes, or write DB data. Live checks must be read-only; do not start listeners unless ports are clear and resource check permits. Record evidence under docs/evidence/superagent/SOCKET-RECOVERY/, append executed.md, update requester response.md. Stop once exact source/config root cause or hard blocker is evidenced.

## [2026-12-18T23:13:28.598Z] From super-agent (Follow-Up)
Follow-up: please stop any further exploration and finalize your bounded status now. Do not start services, builds, tests, or stop processes. Append current connection/config/log findings or exact blocker to executed.md and requester response.md and return completion. Preserve any source edits and state exact evidence.

## [2026-12-19T02:02:16.853Z] From 00-orchestrator (Directive)
TASKS SOCK-CONN-OWNER-01 / ENV-SOCK-01. Fix the observed immediate disconnect of the main socket and device socket. Inspect current auth/shared-secret wiring and reproduce safely with local-only tests; preserve authentication (do not make unauthenticated service connections accepted). Ensure main socket logs accepted main/device socket clients, device server logs its main-socket connection, and reject/disconnect reasons are explicit and useful. Verify reconnect behavior and health endpoints if safe. Review both socket env.example files for all required settings and clear explanations, and update them as needed. Do not read/print secret values, do not stop processes not started by you, and do not touch the live backend DB. Keep changes in sockets and directly related tests/docs only. Record commands, exit codes, evidence, and changed files in your executed.md and response.md. Clearance: CLEARED by owner fast mode (DEC-032).

## [2026-12-19T02:54:28.073Z] From 00-orchestrator (Follow-Up)
Owner requests periodic checks of your response/executed markdown rather than long idle waits. This task was dispatched ~50 minutes ago and no fresh completion evidence is present yet. Please finish the bounded socket/env task now, or append a precise BLOCKED/PARTIAL response immediately with what remains and why. Do not start a heavy job or stop existing services. Ensure the current task has fresh executed.md and requester response; do not redo previous tasks.

## [2026-12-19T03:01:12.366Z] From 00-orchestrator (Follow-Up)
The owner has directed direct 5-minute markdown checks. Your source and executed.md have not changed since Dec 18, despite two waiting intervals and a status follow-up. Stop implementation now to prevent conflicts; append a fresh PARTIAL/BLOCKED status in executed.md and response.md with evidence of any findings and what remains. Do not make further code changes, start/stop services, or touch the DB; the Director will take over.
