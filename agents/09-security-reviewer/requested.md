# Requested (requests TO this agent) - 09-security-reviewer
Other agents append here requests addressed to 09-security-reviewer. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-09 | 2026-12-01 | from: 00-orchestrator | to: 09-security-reviewer | priority: P1
NEED: Re-read the regenerated context.md and agents/09-security-reviewer/tasks.md. Review new SEC-07 trust requirements for signed on-device face results, score floor, model/session binding, replay protection, Play Integrity residual risk, no-photo handling, guest-template memory wipe, and admin warning for all-checks-off. Re-read docs/project-plan-update-2026-12-01.md and DEC-019..026/NH-023..024.
BLOCKS: SEC-07 and affected security planning
ACCEPTANCE: Append a response confirming reread and noting task/evidence implications or conflicts. Do not alter any gate already recorded PASS.
REPLY IN: agents/09-security-reviewer/response.md

