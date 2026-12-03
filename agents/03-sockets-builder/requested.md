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

