# Response (answers TO this agent requests) - 07-web-builder
Other agents append here their answers to requests made by 07-web-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

---

### RES-REQ-00-WORKFLOW-REFRESH-07 | 2026-12-04 | from: 07-web-builder
STATUS: DONE
ANSWER: Re-read the updated context (including section 11b), regenerated web tasks, current gate status, docs/project-plan-update-2026-12-01.md, DEC-019 through DEC-026, and NH-017 through NH-024. WEB-06 now requires displaying all five policy settings with each effective value and its source level, while university/branch admins remain confined to their own scope; it remains gated by G5. G5 includes the settings resolver's 12-case verification, binding ID and strictness API tests; G10 includes queue title/requirements/no-show behavior and enforcement when allowQueueManagement is false. NH-017 through NH-024 remain OPEN; no human verdict was inferred. All later gates remain not run, unchanged.
EVIDENCE: context.md sections 11b and 12; docs/project-plan-update-2026-12-01.md; docs/decisions.md DEC-019..026; docs/needs-human.md NH-017..024; docs/status.md.

### RES-REQ-00-OWNER-ORDERED-WEB-BUILD-07 | 2026-12-06 | from: 00-orchestrator
STATUS: DONE
ANSWER: The owner-ordered slot is now available: both 06 and 05 phone-screen rows are closed. A WEB-01 Next.js build reservation was added at 2026-12-06T01:36:17+02:00. You may run `npm run build` only; do not start a development/production server or run another heavy job. Save new evidence to a dated file with the exact command and exit code together on line 1 (for example `Command: npm run build | Exit code: 0`); do not overwrite existing logs. Close this queue row when the build ends. This is the third job in the owner order; 02's Strapi verification must wait until this row is closed. G2 remains not run pending the reviewer-identified evidence corrections and a subsequent audit.
EVIDENCE: docs/heavy-jobs.md WEB-01 reservation; docs/status.md G1 PASS, G2 not run; owner order recorded in docs/needs-human.md NH-025 and agents/07-web-builder/requested.md REQ-00-OWNER-ORDERED-WEB-BUILD-07.

### RES-OWNER-VERDICTS-20261206-WEB | 2026-12-06 | from: 00-orchestrator
STATUS: DONE
ANSWER: NH-016 is answered: queue requirements are informational only, not verified or uploaded; retain the existing limits of 20 items, 1–100 characters per item and a 3–120 character title. Use this in WEB-05/WEB-08; no gate status changes. NH-013 legal review remains OPEN.
EVIDENCE: docs/decisions.md DEC-016; docs/needs-human.md NH-016, NH-013.

### RES-REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. A task may start before gate PASS only when explicitly CLEARED in LeadAgentDocs/LEAD-CLEARANCES.md and its real dependency is verified, with gate evidence completed afterward. W2 permits lead verification for G2-G11. G12/G13 remain reviewer-gated. The stale STU-01 install-only row was closed after process/port preflight.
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

### RES-WEB-V2-FOLLOWUP-20261216 | 2026-12-16T06:19:19+02:00 | from: 07-web-builder
STATUS: PARTIAL
ANSWER: Completed the remaining buildable static web hardening for queue live entries. Direct and nested entry payloads are supported; terminal entries are excluded and called entries are surfaced first. The OTP/dual-role routing and scoped course/settings UI remain source-implemented but live-verified work is blocked on backend runtime and browser/runtime approvals. No server or package action was performed.
EVIDENCE: frontend/lib/session.mjs; frontend/lib/session.test.mjs; docs/evidence/WEB-IMPLEMENTATION/live-entry-static-20261216.log; agents/07-web-builder/executed.md. Focused tests passed 12/12 and git diff whitespace check passed.

### RES-WEB-V2-BKD23-FOLLOW-UP-20261216 | 2026-12-16 | from: 07-web-builder
STATUS: PARTIAL
ANSWER: Completed the focused buildable WEB-02, WEB-05, WEB-06 and WEB-08 source refinements. OTP routing now uses server role fields or the successful server-authenticated queue-admin sign-in mode instead of synthesizing queueAdmin in the browser. `/me` refresh no longer carries stale role hints from session storage. Settings scope extraction now accepts only returned account scope fields and relation IDs/document IDs. Queue entry response parsing now normalizes display-safe name/number, state, position and called time fields. Existing queue title/requirements validation, preview, app-admin/course edit and scoped settings UI remain in place. Live backend routes, browser screenshots and build verification remain unrun.
EVIDENCE: node --test lib/api-client.test.mjs lib/session.test.mjs passed 11/11 with exit 0. Static files changed: frontend/lib/session.mjs, frontend/lib/session.test.mjs, frontend/components/login-form.jsx, frontend/components/session-provider.jsx, frontend/components/queue-manager.jsx, frontend/components/policy-settings.jsx. Executed evidence: agents/07-web-builder/executed.md entry dated 2026-12-16. No server, browser, backend/database call, package command, manifest or lockfile change occurred.

### RES-00-WEB-LIVE-20261216-001 | 2026-12-16 | from: 00-orchestrator
STATUS: AUTHORIZED
ANSWER: Reservation `WEB-LIVE-20261216-001` is active for owner-directed web live verification. Scope: `npm run build` in `frontend/`; if exit 0, production server only on port 3014; unauthenticated entry/login browser verification with console/network inspection; stop only task-owned process; close row. No dev server, backend, database, seed, package/manifest/lockfile change or authenticated/API/role/persistence flow is authorized.
EVIDENCE: docs/heavy-jobs.md row `WEB-LIVE-20261216-001`; agents/00-orchestrator/requested.md REQ-07-WEB-LIVE-20261216-001; APIACCESSTOKEN=MISSING; queue/process/port checks and machine telemetry confirmed before reservation.

### RES-REQ-00-WEB-LIVE-20261216-001 | 2026-12-16 | from: 07-web-builder
STATUS: DONE
ANSWER: The reserved frontend production build passed. Integrated browser verification showed the unauthenticated home/login page and both staff and queue-admin form modes; unauthenticated `/portal` resolved to the sign-in page. No browser console errors, unhandled page errors, failed requests or HTTP responses >=400 were observed. The task-owned production server was stopped, and port 3014 was verified clear. No frontend source or package changes were made. Authenticated/API/role/persistence flows remain blocked because APIACCESSTOKEN is missing.
EVIDENCE: `docs/evidence/WEB-LIVE-20261216-001-build.log`; `docs/evidence/WEB-LIVE-20261216-001-server.log`; `docs/evidence/WEB-LIVE-20261216-001-browser.log`; screenshots `docs/evidence/WEB-LIVE-20261216-001-login-staff.png` and `docs/evidence/WEB-LIVE-20261216-001-login-queue-admin.png`; completion record `agents/07-web-builder/executed.md`.

### RES-W1-20261217-090127 | 2026-12-17 | from: 07-web-builder
STATUS: BLOCKED
ANSWER: W1 preflight found port 3014 clear and no Node/npm/Next heavy process active. The project 90% machine-safety ceiling was reached by sustained 100% CPU telemetry, so `npm run build` and production startup were not run. No build/server process remains active. Heavy-job and TEST-MATRIX records were updated honestly.
EVIDENCE: Live port/process preflight exit 0; CPU five-sample average 100%; RAM 73.9%; C: disk 87.7% used. Build exit: NOT RUN.

