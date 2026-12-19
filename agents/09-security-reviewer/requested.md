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


## [2026-12-16T03:44:38.914Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
Perform a static v2 security/privacy review of current implementation changes. Review auth, OTP, face templates, signatures, device binding, socket bridge, private fields, settings authorization and queue scopes. Do not claim live verification. Add findings and test gaps only, with exact files/evidence; do not read or reveal secrets.

## [2026-12-16T03:45:28.697Z] From 00-orchestrator (Directive)
Continue static v2 MVP security review under cleared SEC-02. Reconcile SEC-01/SEC-02 findings against the new V2 plan and append a bounded gap update to docs/security-findings.md only; do not claim G12 or runtime verification. Record ASKED/DONE/EVIDENCE/FILES CHANGED in agents/09-security-reviewer/executed.md and reply in agents/00-orchestrator/response.md.

## [2026-12-16T04:20:02.389Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Perform the static v2 security/privacy review in C:\Users\langson\Desktop\Projects\niliq. Read and follow root context.md, agents/09-security-reviewer/context.md, tasks.md, requested.md, and executed.md. Review auth, OTP, face templates, signatures, device binding, socket bridge, private fields, settings authorization and queue scopes. Do not inspect or reveal secret values. Do not claim live verification. Add findings and test gaps with exact files/evidence only. Append ASKED / DONE / EVIDENCE / FILES CHANGED to executed.md and write response to agents/09-security-reviewer/response.md or agents/super-agent/response.md.

## [2026-12-16T04:21:07.959Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Completion follow-up for the current directive. Re-read the 09-security-reviewer context/tasks/requested/executed and review the newly added native attendance implementation changes plus relevant auth/socket/settings/queue source. Static review only: no secret reads, no live verification, no runtime/build/service. Review auth, OTP, face templates, signatures, device binding, socket bridge, private fields, settings authorization and queue scopes. Produce exact-file findings and test gaps, append to executed.md and write response to 09-security-reviewer/response.md or super-agent/response.md. Do not claim G12 or live controls passed.

## [2026-12-17T08:08:51.322Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
CLEARED by owner fast mode (DEC-032). Perform G12 security and privacy review in C:\Users\langson\Desktop\Projects\niliq. Read-only unless a verified vulnerability requires a surgical fix; for this pass, inspect auth, OTP, face template, device binding, settings policy, spoofed IDs, socket isolation, secrets and dummy-data handling. Use no live secrets. Save evidence under docs/evidence/superagent/G12/ and update docs/superagent/TEST-MATRIX.md only if test IDs are covered. Append agents/09-security-reviewer/executed.md and return ASKED/DONE/EVIDENCE. Stop if human legal/pilot-risk items require explicit decision.
