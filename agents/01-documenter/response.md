# Response (answers TO this agent requests) - 01-documenter
Other agents append here their answers to requests made by 01-documenter. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

---
### RES-REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. DEC-032 permits only tasks listed as CLEARED to start before gates PASS and still requires end evidence. W2 allows lead-verified G2-G11 rows, skipping independent review. G12/G13 remain reviewer-gated. The stale STU-01 install-only queue row was closed after confirming no project-owned process and no listeners on 1387, 3014, 3005, 3008 or 8081.
EVIDENCE: docs/decisions.md DEC-032 and W2; LeadAgentDocs/FAST-MODE-RULES.md W2; docs/heavy-jobs.md STU-01 stale row; process/port preflight.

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

### RES-DOC-V2-RECONCILIATION | 2026-12-16 | from: 01-documenter
STATUS: DONE
ANSWER:
Compared `project-plan.md` (26 Nov 2026) against `NILIQ Project Plan v2 (with user stories).md` (16 Dec 2026), and recorded v2 as the winner where it differs.

**1. Requirements that supersede v1**
- v2 section 4 and section 9 supersede v1 sections 9 and 14: fixed GPS/Bluetooth/face attendance is replaced by five cascade settings, an eight-row policy matrix, server decisions and session snapshots.
- v2 section 11 supersedes v1 sections 9-10: the face floor is 85%, not 80% or 75-85%, and MediaPipe/BlazeFace plus MobileFaceNet/TFLite run on the phone.
- v2 section 10 supersedes v1 section 10: peer check-in is online-only, guest template memory-only, no roster cache, cap 3 with 3-5 range.
- v2 section 8 supersedes v1 section 8: device binding is decided, with binding ID format, secure key pair and signed check-ins.
- v2 sections 7-8 supersede/add to v1 sections 7-8: enrollment phone-number verification, 365-day revocable sessions and explicit OTP/session rules.
- v2 sections 3, 5, 13-14 supersede v1 sections 3, 12-13: queue title/requirements become required structures, queue admin is web-only, and niliqadmin has no queue screens.
- v2 section 3 supersedes v1 section 3: the student home has at most Take attendance and Join queues; own records/reasons stay inside Take attendance.

**2. Newly decided items**
- Strictness settings/matrix and school-admin scope controls: v2 section 4.
- Binding ID/key-pair/device-signed check-ins: v2 section 8.
- Onboarding always captures location and face, regardless of strictness: v2 sections 6-7.
- 85% face floor and on-phone face architecture: v2 section 11.
- Queue title/requirements limits and conditional Requirements section: v2 sections 5 and 13.
- Web-only queue admin and 30-day deletion/retention direction: v2 sections 14-15.

**3. Newly explicit user stories and acceptance criteria**
- Student S1-S14: v2 section 19. AC cover campus detection, atomic enrollment, bound-device sign-in, conditional areas, full/relaxed attendance, face retry, permissions, offline sync, missed lectures/reasons, queues, peer/host flows and rebind.
- Lecturer L1-L8: v2 section 19. AC cover sign-in, live geofencing, start/refusal, Bluetooth/iPhone behavior, records, printing, course creation and Enrollment Mode cleanup.
- Queue admin Q1-Q5: v2 section 19. AC cover web full-name sign-in, title limits, requirements CRUD/reorder/limits, live line/no-show and dual-role routing.
- School admin A1-A3: v2 section 19. AC cover scoped strictness, effective/source display, audit/refusal, settings editing and rebind approval.
- Owner O1-O3: v2 section 19. AC cover bounds drawing, platform/country/course management, revoke/rebind and audit access.
- System Y1-Y5: v2 section 19. AC cover server policy/snapshot, Bluetooth token cutoff, atomic 24-hour enrollment cleanup, no template/OTP hash responses and retention jobs.

**4. Open items needing owner/legal/measurement decisions**
- Legal review for Zambia and later countries remains before pilot: v2 sections 15 and 17.
- Bluetooth RSSI/cutoff and iPhone behavior require real measurement; face false rejects/accepts and vector size require the native spike: v2 sections 11 and 17.
- SMS provider and payment: v2 section 17.
- Owner verdict on G3 baseline once it runs on a real phone: v2 section 17.
- Play Integrity before pilot: v2 section 17.
- Final values for default wait/rotation/retry/cap and real-world measurement of 85% need evidence, where v2 currently gives only configured defaults or ranges.

**5. Items unchanged**
- Attendance and queue scope, place/academic hierarchy, room geofencing, indoor GPS caveat and Bluetooth as room proof.
- Course/lecture numbering, lecturer-history preservation, missed lectures and absent/present/warning/red status behavior.
- Printed sheets/signatures, queue 0.5-minute default with cascade override, and continuous attendance as future-only.
- Strapi/MySQL, Next.js, Expo, socket split and LAN/USB phone access, subject to v2 fixed ports.
- Location permission while in use/no background tracking and face-vector-only privacy direction.

**Ambiguities/conflicts**
- v2 section 17 says face vector size and 85% real-face performance are open, while section 11 makes 85% a decided floor that cannot be lowered; measurement is open, the floor is not.
- v2 section 10 is online-only/no roster, directly replacing v1 section 10/16 offline roster caching.
- v2 Y2 says older-than-one-interval tokens are rejected, but section 9 accepts current and previous interval. The exact age boundary needs clarification.
- v2 section 13 title is 3-120; v2 section 5 also defines requirement items 1-100, title 3-120. This is internally consistent, not contradictory.
- v2 section 15 says templates/signatures delete within 30 days, while Y5 says the owner-rule retention. Y5 is a restatement, but final owner confirmation remains prudent.
- v2 section 3 puts owner/course administration across admin app and web; v2 section 14 also says the owner manages courses on the web. The app/web split for course management is not explicit.

EVIDENCE:
- Read `project-plan.md` sections 1-18 and `NILIQ Project Plan v2 (with user stories).md` sections 0-20 directly.
- Read `context.md`, `agents/01-documenter/context.md`, `tasks.md`, `requested.md`, `executed.md`, `howtoai.md`, `agents/README.md`, `docs/status.md`, and `docs/needs-human.md`.
- No application code or docs were modified.

