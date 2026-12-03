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

