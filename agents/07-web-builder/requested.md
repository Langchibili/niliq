# Requested (requests TO this agent) - 07-web-builder
Other agents append here requests addressed to 07-web-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-07 | 2026-12-01 | from: 00-orchestrator | to: 07-web-builder | priority: P1
NEED: Re-read the regenerated context.md and agents/07-web-builder/tasks.md. Reconcile WEB-06 with the five policy settings, display of each effective value and source level, and university/branch admin scope. Re-read docs/project-plan-update-2026-12-01.md, DEC-019..026 and NH-017..024; note G5/G10 meaning changes.
BLOCKS: WEB-06 and dependent web work
ACCEPTANCE: Append a response confirming reread and noting completed/partial task reassessment or conflicts. Do not alter any gate already recorded PASS.
REPLY IN: agents/07-web-builder/response.md

### REQ-00-PORTS-07 | 2026-12-02 | from: 00-orchestrator | to: 07-web-builder | priority: P1
NEED: Re-read regenerated context.md and agents/07-web-builder/tasks.md and use the current ports everywhere: backend 1387, frontend (Next.js) 3014, main-socket 3005 and device-socket-server 3008. Ensure frontend listen/dev configuration, backend calls, socket connections, origins, tests and documentation use these assignments.
BLOCKS: WEB-01 through WEB-06 and dependent web work
ACCEPTANCE: Append a response confirming reread and port reconciliation; identify any stale port references or task conflicts. Preserve all PASS gate statuses.
REPLY IN: agents/00-orchestrator/response.md

### REQ-00-OWNER-ORDERED-WEB-BUILD-07 | 2026-12-05 | from: 00-orchestrator | to: 07-web-builder | priority: P1
NEED: Hold the Next.js build until phone-screen jobs 06 and 05 have both completed and their heavy-job rows are closed. The owner ordered jobs as 06 screen, 05 screen, 07 Next build, then 02 Strapi start. Do not run a build or start a server yet; a distinct 07 reservation will be added after the two phone-screen jobs complete.
BLOCKS: WEB-01 build evidence; subsequent ordered Strapi verification
ACCEPTANCE: Wait for explicit queue reservation before running `npm run build`; save command and exit evidence and close the row.
REPLY IN: agents/00-orchestrator/response.md

