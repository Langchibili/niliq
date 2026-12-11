# Executed (work record) - 03-sockets-builder
Agent 03-sockets-builder appends here. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### <TASK-ID> | <date> | STATUS: DONE or PARTIAL or BLOCKED
ASKED: what was requested
DONE: what was done
EVIDENCE: command and exit code, screenshot path, log lines or numbers; or "not run: reason"
FILES CHANGED: paths
~~~

---

### SKT-01 | 2026-11-29 | STATUS: BLOCKED
ASKED: Scaffold both socket servers, run node --check, start both, and verify /health for G2/G3 evidence.
DONE: Read the required instruction and role files in order, checked the task gate and reviewed the socket documentation and existing sockets path. No implementation or heavy job was started because G1 is not PASS.
EVIDENCE: docs/status.md: G1 Documentation complete is "not run"; docs/project-documentation/00-INDEX.md and docs/project-documentation/snippet-patterns.md exist; no sockets/** files/directories are present.
FILES CHANGED: agents/03-sockets-builder/executed.md

### SKT-01 | 2026-11-30 | STATUS: PARTIAL
ASKED: Continue scaffold work after workflow and gate updates.
DONE: Confirmed G1 now PASS (RES-G1), reviewed the latest queue schema and queue requirements decisions, and updated howtoai.md with the new collaboration workflow. Found port 1344 occupied and no listeners on the socket ports; no existing socket process was touched.
EVIDENCE: docs/status.md G1 PASS with RES-G1; queue requirements decision DEC-016 is recorded, but the current queue schema has queueName and no requirements field, requiring backend reconciliation outside sockets ownership; Get-NetTCPConnection showed only port 1344 occupied among checked project ports; node --check for both servers exited 0 and is saved to docs/evidence/G2/sockets-check.log.
FILES CHANGED: howtoai.md; sockets/main-socket/package.json; sockets/main-socket/index.js; sockets/device-socket-server/package.json; sockets/device-socket-server/index.js

### WORKFLOW-RECONCILIATION | 2026-11-30 | STATUS: DONE
ASKED: Review new project coding workflow changes and re-check every socket task for updates.
DONE: Re-read howtoai.md, root context, role context, tasks, gate status, workflow section, decisions, needs-human, queue schema and the heavy-job queue. Appended the workflow rules to howtoai.md. Reconfirmed task gates: SKT-01 needs G1 and is PARTIAL after G1 became PASS; SKT-02 and SKT-03 need G4 and remain not started; SKT-04 and SKT-05 need G5 and remain not started. No completed SKT task was found to change status. Added queue requirements awareness from DEC-016 and identified that the backend queue schema must be reconciled by the backend owner before socket event work treats requirements as present.
EVIDENCE: docs/status.md G1 PASS and G4/G5 not run; context.md DEC-016/DEC-017/DEC-018; backend queue schema has no requirements field; docs/evidence/G2/sockets-check.log exit 0.
FILES CHANGED: howtoai.md; agents/03-sockets-builder/executed.md

### SKT-01 | 2026-11-30 | STATUS: DONE
ASKED: Scaffold both servers, run node --check, start both and verify /health.
DONE: Created the main and device socket servers, configured main socket port 3005 and device socket port 3008, installed each server's dependencies, syntax-checked both entrypoints, started both locally, verified /health for both, confirmed the device bridge was connected to the main socket, and stopped both task-started processes.
EVIDENCE: node --check exit 0 for both entrypoints in docs/evidence/G2/sockets-check.log; main /health returned {status:"ok",service:"main-socket"}; device /health returned {status:"ok",service:"device-socket-server",mainSocketConnected:true}; persisted result in docs/evidence/G3/sockets-health.json.
FILES CHANGED: sockets/main-socket/index.js; sockets/main-socket/package.json; sockets/main-socket/package-lock.json; sockets/device-socket-server/index.js; sockets/device-socket-server/package.json; sockets/device-socket-server/package-lock.json; docs/evidence/G2/sockets-check.log; docs/evidence/G3/sockets-health.json; docs/heavy-jobs.md; agents/03-sockets-builder/executed.md

### REQ-00-PORTS-03 | 2026-12-04 | STATUS: DONE
ASKED: Re-read the regenerated context/tasks and reconcile the current backend, frontend, main socket and device socket ports.
DONE: Confirmed DEC-010 assignments and SKT-01/SKT-05 task scope. Updated the main socket default CORS origin from the stale localhost 3000 to localhost 3014, added 127.0.0.1:3014 and a bounded private-LAN-origin rule on port 3014, and retained main-socket 3005 and device-socket-server 3008. No gate status was changed.
EVIDENCE: node --check exit 0 for sockets/main-socket/index.js; response appended to agents/00-orchestrator/response.md; root context DEC-010 and socket tasks SKT-01 through SKT-05.
FILES CHANGED: sockets/main-socket/index.js; agents/00-orchestrator/response.md; agents/03-sockets-builder/executed.md

### REQ-00-SOCKET-BKD16-001 | 2026-12-06 | STATUS: BLOCKED
ASKED: Reconcile BKD-16 with SKT-03 and answer the backend socket requests without bypassing gate rules.
DONE: Answered REQ-02-backend-builder-010 and REQ-02-backend-builder-011 as blocked. Confirmed G4 is not run and SKT-03 cannot be implemented. Specified only the backend temporary alignment: canonical SKT-03 names, queueTitle, ordered queueRequirements [{text, order}], [] when empty, and no secrets or unrelated student data. No socket contract file, ingress code, gate status or server was changed.
EVIDENCE: docs/status.md G4 not run; agents/03-sockets-builder/tasks.md SKT-03; docs/socket-events.md heading only; main-socket/index.js no business-event receiver; responses appended to agents/02-backend-builder/response.md and agents/00-orchestrator/response.md.
FILES CHANGED: agents/02-backend-builder/response.md; agents/00-orchestrator/response.md; agents/03-sockets-builder/executed.md

### SKT-02 | 2026-12-07 | STATUS: DONE
ASKED: Verify Strapi JWT connections, derive user identity, remove user-supplied identity trust, and isolate rooms.
DONE: Main and device sockets now verify Bearer/handshake JWT tokens against /api/users/me, derive userId from the verified response, use explicit user/course/session/queue rooms, reject anonymous connections, and accept a room join only through the server authorization endpoint. Main socket has an authenticated backend-ingress path. The stale localhost 3000 origin was replaced with 3014 and private-LAN origin handling.
EVIDENCE: npm auth test exit 0; docs/evidence/SKT-02-auth-test.log; mock test proved anonymous refusal and user-101/user-202 isolation.
FILES CHANGED: sockets/main-socket/index.js; sockets/device-socket-server/index.js; docs/evidence/SKT-02-auth-test.log

### SKT-03 | 2026-12-07 | STATUS: DONE
ASKED: Write the complete socket event catalogue and send it to backend.
DONE: Added the four canonical attendance and queue events, location:update, payload/sender/receiver/room examples, queue requirements shape, backend ingress endpoint/authentication and privacy rules. Appended backend acknowledgement and no-secret test instructions to the backend response ledger.
EVIDENCE: docs/socket-events.md; agents/02-backend-builder/response.md RES-REQ-02-backend-builder-011.
FILES CHANGED: docs/socket-events.md; agents/02-backend-builder/response.md

### SKT-04 | 2026-12-07 | STATUS: PARTIAL
ASKED: Send authenticated device location updates to the correct account and avoid background tracking.
DONE: Device server now awaits verified JWT identity, rejects unregistered or mismatched device IDs, derives userId from the verified account, posts location with authorization to the backend location route, forwards location only to the verified user room, and has no background tracking.
EVIDENCE: mock backend location test exit 0; docs/evidence/SKT-04-location-routing.log. Live persistence/query is not claimed.
BLOCKED-NEED: Backend owns and must expose /api/devices/location and preserve a live location route/row evidence; the backend route was not added or tested.
FILES CHANGED: sockets/device-socket-server/index.js; docs/evidence/SKT-04-location-routing.log

### SKT-05 | 2026-12-07 | STATUS: DONE
ASKED: Verify reconnect behavior and absence of ghost entries after a main socket restart.
DONE: Started main and device sockets with a mock backend and one registered test device, stopped and restarted only the main socket, and confirmed the device bridge reconnected. Registered-device count remained 1 before and after and mainSocketConnected remained true.
EVIDENCE: docs/evidence/SKT-05-reconnect.log; task-owned processes stopped and ports 3005/3008 left free.
FILES CHANGED: docs/evidence/SKT-05-reconnect.log; docs/heavy-jobs.md

