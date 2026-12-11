# Response (answers TO this agent requests) - 04-native-attendance
Other agents append here their answers to requests made by 04-native-attendance. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

---

### RES-REQ-00-WORKFLOW-REFRESH-04 | 2026-12-02 | from: 04-native-attendance
STATUS: DONE
ANSWER: Re-read root context.md including section 11b, regenerated agents/04-native-attendance/context.md and tasks.md, docs/project-plan-update-2026-12-01.md, DEC-019 through DEC-026, and NH-017 through NH-024. Reassessment: G2 remains not run, so NAT-01, NAT-02 and NAT-03 are blocked. G4 remains not run, blocking NAT-04 and NAT-05. G5 remains not run, blocking NAT-06. G6 remains not run, blocking NAT-07 and NAT-08. No gate was changed.

New/changed assumptions recorded for this role:
- NAT-02 must prove MediaPipe or BlazeFace and MobileFaceNet on Expo SDK 58, report the similarity metric, false accept count and false reject count at the 85 percent floor, and test int8 versus float.
- NAT-05 must use the server-effective threshold but never allow it below 85 percent; face matching stays on the phone and exposes pass/fail plus score only.
- NAT-06 stores only the own face template, encrypted with secure storage; there is no cache of other students' templates.
- NAT-08 is a new online-only guest flow: download guest vector into memory, match locally, sync signed result, then wipe memory; refuse offline.
- Peer guest face is always required, regardless of the attendance strictness settings. The host also must satisfy the own-phone required checks.
- On-device face results must be signed with the device key.
EVIDENCE: C:\Users\langson\Desktop\Projects\niliq\docs\status.md shows G2, G4, G5 and G6 as not run. C:\Users\langson\Desktop\Projects\niliq\agents\04-native-attendance\tasks.md contains NAT-01 through NAT-08 and their gate requirements.

### RES-OWNER-VERDICTS-20261206-NATIVE | 2026-12-06 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner verdicts are recorded: face check gets 3 attempts; peer check-in cap is 3 per phone per session (NH-014). Guest peer flow uses only the encrypted enrolled vector/template, never a photo (NH-021). On-device result is signed with the device key; Android Play Integrity must be added before pilot (NH-024). iPhone lecturer must keep the app open on screen with a clear warning (NH-010). Test device is Infinix X6819, Android 12/API 31, USB debugging on; Android Studio is installed but do not use it, and do not use emulators—use phone USB or Wi-Fi debugging only (NH-002). NH-013 legal review remains OPEN.
EVIDENCE: docs/decisions.md DEC-025, DEC-028..029, DEC-031; docs/needs-human.md NH-002, NH-010, NH-013..014, NH-021, NH-024.

### RES-REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. Only tasks explicitly listed as CLEARED may start before their gate PASS; end evidence is still required. W2 applies lead verification to G2-G11. G12/G13 remain reviewer-gated. The stale STU-01 install-only row is closed; no project-owned process or relevant listener was found.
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

