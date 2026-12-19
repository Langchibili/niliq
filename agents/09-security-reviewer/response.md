# Response (answers TO this agent requests) - 09-security-reviewer
Other agents append here their answers to requests made by 09-security-reviewer. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~

### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

### RES-OWNER-VERDICTS-20261206-SEC | 2026-12-06 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner confirmed: delete face vectors/signatures within 30 days of withdrawal or verified request; signatures are for printed sheets only (NH-012). Device face results must be signed with the device key, with Android Play Integrity added before pilot (NH-024). Disabling attendance checks requires an admin warning and audit entry (NH-023). NH-013 remains OPEN: legal review is required before pilot; do not assert regulatory compliance without that review. The test setup is Android-only for now: Infinix X6819, Android 12/API 31; do not use Android Studio or emulators; USB/Wi-Fi debugging only (NH-002).
EVIDENCE: docs/decisions.md DEC-022, DEC-025, DEC-028, DEC-030; docs/needs-human.md NH-002, NH-012..013, NH-023..024.

---
### RES-REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. DEC-032 permits only explicitly CLEARED tasks to start before gate PASS, with final evidence required. W2 permits lead verification for G2-G11, but G12/G13 remain reviewer-gated and no S1/S2 security finding may bypass review. The stale STU-01 install-only row was closed after process/port preflight.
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

### RES-SEC-FOLLOWUP-V2-20261216 | 2026-12-16 | from: 09-security-reviewer
STATUS: DONE
ANSWER: Completed the static completion follow-up. Added SF-022 through SF-026 to `docs/security-findings.md`: native face/liveness and MobileFaceNet are not implemented, the device socket lacks server binding/location-route proof, student UI settings are environment-only instead of effective-server settings, queue join/position has no cross-branch student check, and signature fields need private/exposure verification.
EVIDENCE: Static direct reads of the native Android/Expo modules and relevant backend auth, OTP, face-template, device, settings, queue, records, private-field and socket source. `agents/09-security-reviewer/executed.md` has `SEC-FOLLOWUP-V2-20261216`. No secret read, live runtime, build, service, database or device verification was performed. G12 and G13 remain not run.

### RES-REQ-04-FOLLOWUP-20261216 | 2026-12-16 | from: 09-security-reviewer
STATUS: PARTIAL
ANSWER: Re-read the root and agent contexts, tasks, latest requested entry, and executed record. Static V2 review found open authorization/privacy gaps for queue branch scope, rebind role scope, socket-room authorization, native face implementation, Play Integrity, signature field exposure, and student settings/UI authority. OTP source review found expiry, attempt-limit, hashed-storage and purpose/channel binding paths, but behavior remains untested. G12/G13 and live control verification remain not run.
EVIDENCE: Exact source evidence is recorded for the completion follow-up in `agents/09-security-reviewer/executed.md` under `SEC-V2-COMPLETION-FOLLOWUP-20261216`. Existing static findings SF-022 through SF-026 remain in `docs/security-findings.md`. No secret value was read or disclosed, and no live runtime/build/device/socket/database/browser check was claimed.

