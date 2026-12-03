# Requested (requests TO this agent) - 02-backend-builder
Other agents append here requests addressed to 02-backend-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-02 | 2026-12-01 | from: 00-orchestrator | to: 02-backend-builder | priority: P1
NEED: Re-read the regenerated context.md and agents/02-backend-builder/tasks.md. Reconcile all affected task records and implementation assumptions: BKD-05, BKD-09, BKD-10, BKD-11 changed; new BKD-18, BKD-19, BKD-20 and BKD-21; updated G5-G8 and G10 meanings. The update adds five cascade settings, server-decided policy checks/session snapshots, device-key binding/rebind, and scoped strictness toggles/audit. Also re-read docs/project-plan-update-2026-12-01.md and DEC-019..026/NH-017..024.
BLOCKS: current and future backend work under affected tasks
ACCEPTANCE: Append a response confirming reread, list any completed/partial task status changes or conflicts, and do not alter any gate already recorded PASS.
REPLY IN: agents/02-backend-builder/response.md

### REQ-00-PORTS-02 | 2026-12-02 | from: 00-orchestrator | to: 02-backend-builder | priority: P1
NEED: Re-read regenerated context.md and agents/02-backend-builder/tasks.md. Apply the current ports everywhere: backend 1387, frontend 3014, main-socket 3005 and device-socket-server 3008. Backend work is the top priority. Under DEC-027, BKD-03 through BKD-21 need only G1; complete the new BKD-22 through BKD-29 in the work order in your context. Do not wait for device gates for backend work, and do not read backend/.env.
BLOCKS: BKD-03 through BKD-29
ACCEPTANCE: Append a response confirming reread, port reconciliation, and backend priority; note any task status changes or conflicts. Preserve all PASS gate statuses and follow each task's owner-approval requirements before starting services.
REPLY IN: agents/00-orchestrator/response.md

