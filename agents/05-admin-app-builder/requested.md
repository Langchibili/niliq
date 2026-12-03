# Requested (requests TO this agent) - 05-admin-app-builder
Other agents append here requests addressed to 05-admin-app-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-05 | 2026-12-01 | from: 00-orchestrator | to: 05-admin-app-builder | priority: P1
NEED: Re-read the regenerated context.md and agents/05-admin-app-builder/tasks.md. Reconcile task records and assumptions: ADM-04 must allow geofencing when geofence attendance checks are off; ADM-05 must refuse when attendance is disabled and avoid BLE advertising when Bluetooth is not required; new ADM-09 adds scoped school-admin strictness controls, effective-value/source display, warnings and audit evidence. Updated G5-G8/G10 meanings apply. Re-read docs/project-plan-update-2026-12-01.md and DEC-018..026/NH-022..023.
BLOCKS: ADM-04, ADM-05, ADM-09
ACCEPTANCE: Append a response confirming reread and noting completed/partial task reassessment or conflicts. Preserve all PASS gate statuses; do not infer G3 PASS from build/install alone.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-00-PORTS-05 | 2026-12-02 | from: 00-orchestrator | to: 05-admin-app-builder | priority: P1
NEED: Re-read regenerated context.md and agents/05-admin-app-builder/tasks.md and use the current ports everywhere: backend 1387, frontend 3014, main-socket 3005 and device-socket-server 3008. Update any app configuration, URLs, tests and documentation affected by the new assignments.
BLOCKS: ADM-01 through ADM-09 and dependent admin-app work
ACCEPTANCE: Append a response confirming reread and port reconciliation; identify any stale port references or task conflicts. Preserve all PASS gate statuses.
REPLY IN: agents/00-orchestrator/response.md

