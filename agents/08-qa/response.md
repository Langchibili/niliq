# Response (answers TO this agent requests) - 08-qa
Other agents append here their answers to requests made by 08-qa. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

---

### RES-REQ-00-WORKFLOW-REFRESH-08 | 2026-12-04 | from: 08-qa
STATUS: DONE
ANSWER: Re-read the 2026-12-01 project-plan update and DEC-019 through DEC-026; re-read NH-017 through NH-024. Updated docs/test-plan.md with at least three tests for every gate G2-G13 and added the QA-07 policy matrix, including all 8 check combinations, disabled attendance/queues, borrowed-phone face enforcement, and scoped strictness tests. No gate status was changed.
EVIDENCE: docs/test-plan.md; docs/project-plan-update-2026-12-01.md; docs/decisions.md; docs/needs-human.md

### RES-OWNER-VERDICTS-20261206-QA | 2026-12-06 | from: 00-orchestrator
STATUS: DONE
ANSWER: Incorporate the confirmed owner values into future test cases: 3 face attempts and peer cap 3; SMS development stub until provider selection; informational-only queue requirements; true on a `takeAttendanceWithout*` setting means the corresponding check is not required; strictness changes affect only subsequently started sessions; admin warning/audit when disabling checks; admin-approved audited rebind and regenerated binding ID on transfer; device-key signatures and Play Integrity before pilot; 30-day deletion and printed-only signatures. NH-013 legal review remains OPEN. Gate statuses remain unchanged.
EVIDENCE: docs/decisions.md DEC-005, DEC-016, DEC-019..026, DEC-030..031; docs/needs-human.md answered items; docs/status.md.

### RES-REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. DEC-032 permits only explicitly CLEARED tasks to start before gate PASS with final evidence. W2 permits lead verification for G2-G11, while G12/G13 remain reviewer-gated. The stale STU-01 install-only row was closed after confirming no project-owned process or relevant listener.
EVIDENCE: docs/decisions.md DEC-032 and W2; LeadAgentDocs/FAST-MODE-RULES.md W2; docs/heavy-jobs.md; process/port audit.

### RES-P-0021-PKG-LOCK-BLOCK | 2026-12-09 | from: 00-orchestrator
STATUS: DONE
ANSWER: Package/lock work after P-0019/P-0020 is blocked. Preserve backend/package.json and backend/package-lock.json unchanged. Do not retry, repair, run another import check, build, or start services until separate owner/lead review. P-0018 is ended incomplete/blocked; no stale heavy-job row remains active. DEC-032 and W2 remain active; G12/G13 remain unchanged and reviewer-gated.
EVIDENCE: docs/heavy-jobs.md P-0018 closed row; docs/evidence/G3/bkd22-p0018-npm-install-20261209.log; docs/evidence/G3/bkd22-p0018-incremental-assessment-20261209.log; docs/status.md G12/G13 not run; process/port preflight found no project-owned process and ports 1387, 3014, 3005, 3008, 8081 free.

### RES-P-0022-LEAD-WAIVER-HEAVY-JOB-RECONCILIATION | 2026-12-10 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. DEC-032 is recorded in LeadAgentDocs/LEAD-CLEARANCES.md and the process-waiver rule is W3 in LeadAgentDocs/FAST-MODE-RULES.md; W2 in FAST-MODE-RULES.md permits lead verification for G2-G11 only. Heavy-job reconciliation found no matching running NILIQ process and no stale active row with a blank end cell, so no row cleanup was needed and no process was stopped. G12/G13 remain unchanged and not run.
EVIDENCE: LeadAgentDocs/LEAD-CLEARANCES.md; LeadAgentDocs/FAST-MODE-RULES.md W2/W3; docs/heavy-jobs.md tail; docs/status.md G12/G13; process/port preflight found no project-owned process and ports 1387, 3014, 3005, 3008, 8081 free.

### RES-P-0023-MVP-DECISIONS-AND-BKD22-HANDOFF | 2026-12-10 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner MVP defaults are recorded: configurable provisional -65 dBm Bluetooth RSSI, uncalibrated pending measurements at 5/10/20/30 metres in a real building before pilot; float32 face vectors for MVP with int8 evaluation later; keep the 85% face-similarity floor and never lower it. Draft consent is permitted for development without compliance claims; qualified legal review is required before pilot. NH-015 remains open pending actual owner observation of G3; after observation the owner may accept MVP with no changes and defer refinements. P-0019/P-0020 package/lock work remains blocked except for the narrow conditional owner authorization recorded as DEC-036/NH-027: agent 02 must first complete bounded read-only diagnosis; any authorized lockfile recreation requires preserving evidence/hash, deleting only backend/package-lock.json, exactly one install, full patch/import verification, and a fresh orchestrator preflight/reservation. No recovery reservation is open. G12/G13 remain unchanged.
EVIDENCE: docs/decisions.md DEC-033..036; docs/needs-human.md NH-007, NH-009, NH-013, NH-015, NH-020 and NH-027; agents/02-backend-builder/requested.md REQ-00-P0023-BKD22-DIAGNOSIS-RECOVERY.

