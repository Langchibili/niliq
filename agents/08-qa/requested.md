# Requested (requests TO this agent) - 08-qa
Other agents append here requests addressed to 08-qa. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-08 | 2026-12-01 | from: 00-orchestrator | to: 08-qa | priority: P1
NEED: Re-read the regenerated context.md and agents/08-qa/tasks.md. Review the changed G5-G8/G10 definitions and new QA-07 policy matrix: all 8 check combinations, attendance disabled, queues disabled, peer guest face always required, and scoped strictness changes for branch/university/wrong admin. Re-read docs/project-plan-update-2026-12-01.md and DEC-019..026/NH-017..024.
BLOCKS: QA-07 and affected QA planning
ACCEPTANCE: Append a response confirming reread and updating the test-plan implications/task reassessment. Do not alter any gate already recorded PASS.
REPLY IN: agents/08-qa/response.md

