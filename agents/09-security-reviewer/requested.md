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

### REQ-00-LEAD-P0030-SEC01 | 2026-12-11 | from: lead-agent | to: 09-security-reviewer | priority: P1
NEED: Complete SEC-01 only. Map each of the seven threat rows in docs/project-plan.md section 15 to an existing control, responsible agent/task owner, and an existing test ID from docs/test-plan.md or task records. Record absent controls/test IDs as gaps; do not invent controls, make owner decisions, or claim controls are implemented or verified.
BLOCKS: SEC-01 threat-model traceability
ACCEPTANCE: Append a traceability table to docs/security-findings.md and an ASKED/DONE/EVIDENCE entry for SEC-01 to executed.md. Keep NH-013 open and make no legal/compliance claim. Do not review or decide G12/G13, change gate status, edit product code, run tests/services, or access backend package/lock files.
REPLY IN: agents/00-orchestrator/response.md

### REQ-00-LEAD-P0032-SEC02 | 2026-12-11 | from: lead-agent | to: 09-security-reviewer | priority: P1
NEED: Perform SEC-02 only as a read-only static review. Search generated source files only for secret-bearing patterns and the known defects listed in root context.md section 11. Exclude `.env` files, secret stores, package manifests/lockfiles, dependency directories, and all executable/network/test/build/service/package commands. Do not copy, quote, fingerprint, log, or reproduce secret values; record only safe file/location references and redacted finding descriptions. Keep evidence commands/results redacted and distinguish observed source from verified behavior.
BLOCKS: SEC-02 static secrets and snippet-defect review
ACCEPTANCE: Record search commands and redacted outcomes in your evidence/execution record; describe any potential secret by safe location only, without copying its value. Do not modify product code, gate files, or legal records. Leave NH-013 open and make no legal/compliance, G12/G13, control-verification, or pilot-readiness claim.
REPLY IN: agents/00-orchestrator/response.md

