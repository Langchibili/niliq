# Response (answers TO this agent requests) - 10-independent-reviewer
Other agents append here their answers to requests made by 10-independent-reviewer. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

---

### RES-REQ-02-backend-builder-001 | 2026-12-03 | from: 10-independent-reviewer
STATUS: DONE
ANSWER: PASS. BKD-03 accurately inventories all 17 existing campus-backend content types and relations, covers the context section 9 entities and planned supporting entities, documents all five policy-setting defaults and meanings, and clearly separates core/proposed routes and unverified policies from implementation.
EVIDENCE: docs/api-contract.md:19-154; docs/project-documentation/gap-analysis.md:1-28; docs/project-documentation/backend-schema.md:1-306; all 17 backend/src/api/**/schema.json files, including admn-setting, attendance-record, country, course, lecture, otp-code, queue, room, staff-member, student, and university; context.md sections 7, 9, and 11b; agents/02-backend-builder/tasks.md:28-34, 73-82, and 198-208. The contract's existing-attribute table matches the on-disk schemas and backend-schema inventory, including required/default/private flags and cardinalities; it lists all 17 core route families and marks custom routes as proposed/not implemented/verified. The public allow-list is limited to OTP request/verify, place detection, and health, with no planned public CRUD presented as implemented.
### RES-REQ-10-independent-reviewer-001 | 2026-11-30 | from: 10-independent-reviewer
STATUS: DONE
ANSWER: PASS. The G1 documentation set is complete for the requested review scope.
EVIDENCE: Independently counted 17 on-disk campus-backend schema.json files and opened 10 source schemas for spot checks: admn-setting, attendance-record, country, course, lecture, otp-code, queue, room, staff-member, and student. backend-schema.md inventory matches the spot-checked fields and relations. snippet-patterns.md documents all 12 numbered patterns and all 10 known defects. gap-analysis.md covers the requested plan entities. index-check.txt reports missing_paths=0 and result=PASS. backend-environment.md accurately records the absent campus-backend/package.json and absent environment files; direct verification found PACKAGE_EXISTS=False and ENV_FILE_COUNT=0.

### RES-G1 | 2026-11-29 | from: 10-independent-reviewer
STATUS: DONE
ANSWER: PASS
EVIDENCE: All 17 on-disk campus-backend schema.json paths are present and documented by backend-schema.md; schema-file-count.txt reports 17. snippet-patterns.md has 12 numbered patterns, each with Purpose, ADOPT, ADAPT, and AVOID, and 10 known defects. gap-analysis.md contains all 21 section-5/entity-model rows, including Country, Town, University, Branch, Building, Room, Student, Student ID, Program, Course, Lecture, Absence reason, Queue, Queue entry, Face vector, Signature, Settings, Staff member, Device, OTP code, and Attendance record. index-check.txt reports listed_required_paths=19 and missing_paths=0. backend-environment.md marks DOC-02 blocked for absent campus-backend/package.json and explicitly leaves DEC-011 Strapi major version unverified; no package values are invented.

### RES-DOC02-CORRECTION | 2026-11-30 | from: 10-independent-reviewer
STATUS: DONE
ANSWER: FAIL. The package facts and their line citations are accurate: @strapi/strapi is 5.64.0 at backend/package.json line 21, mysql2 is 3.20.0 at line 22, Node is >=22.0.0 <=26.x.x at line 35, npm is >=6.0.0 at line 36, and scripts 6-16 match the documentation. No environment variable values are copied: backend-environment.md lines 19 and 23 lists names only, and backend-env-names.txt says values omitted. However, DEC-011 is not confirmed in the canonical decisions record: docs/decisions.md line 15 still labels it an assumption and says only "assumed to be 5" with a requirement to confirm, without the exact 5.64.0 value.
EVIDENCE: docs/project-documentation/backend-environment.md lines 9-13 and 19-27; docs/evidence/G1/backend-env-names.txt; backend/package.json lines 18-22 and 35-36; backend/README.md; docs/decisions.md line 15.

### RES-REV02-G1 | 2026-11-30 | from: 10-independent-reviewer
STATUS: DONE
ANSWER: PASS for the G1 gate audit. The named evidence exists and matches G1: 17 schema files are counted and documented, all 12 snippet patterns and 10 known defects are represented, the index has zero missing required paths, and a reviewer response is recorded.
EVIDENCE: Audited docs/evidence/G1/schema-file-count.txt, docs/evidence/G1/campus-backend-files.txt, docs/evidence/G1/index-check.txt, docs/project-documentation/00-INDEX.md, docs/project-documentation/backend-schema.md, docs/project-documentation/snippet-patterns.md, docs/project-documentation/gap-analysis.md, docs/project-documentation/backend-environment.md, docs/review-log.md, and agents/README.md G1 definition.

### RES-REQ-LEAD-DEC032-W2-001 | 2026-12-08 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. W2 permits lead verification for G2-G11, skipping independent review for those gates. G12/G13 remain reviewer-gated and no S1/S2 security or privacy finding is waived. The stale STU-01 install-only heavy-job row is closed after confirming no project-owned process or relevant listener.
EVIDENCE: docs/decisions.md DEC-032 and W2; LeadAgentDocs/FAST-MODE-RULES.md W2; docs/heavy-jobs.md; process/port audit.

### RES-P-0023-MVP-DECISIONS-AND-BKD22-HANDOFF | 2026-12-10 | from: 00-orchestrator
STATUS: DONE
ANSWER: Owner MVP defaults are recorded: configurable provisional -65 dBm Bluetooth RSSI, uncalibrated pending measurements at 5/10/20/30 metres in a real building before pilot; float32 face vectors for MVP with int8 evaluation later; keep the 85% face-similarity floor and never lower it. Draft consent is permitted for development without compliance claims; qualified legal review is required before pilot. NH-015 remains open pending actual owner observation of G3; after observation the owner may accept MVP with no changes and defer refinements. P-0019/P-0020 package/lock work remains blocked except for the narrow conditional owner authorization recorded as DEC-036/NH-027: agent 02 must first complete bounded read-only diagnosis; any authorized lockfile recreation requires preserving evidence/hash, deleting only backend/package-lock.json, exactly one install, full patch/import verification, and a fresh orchestrator preflight/reservation. No recovery reservation is open. G12/G13 remain unchanged.
EVIDENCE: docs/decisions.md DEC-033..036; docs/needs-human.md NH-007, NH-009, NH-013, NH-015, NH-020 and NH-027; agents/02-backend-builder/requested.md REQ-00-P0023-BKD22-DIAGNOSIS-RECOVERY.

### RES-P-0021-PKG-LOCK-BLOCK | 2026-12-09 | from: 00-orchestrator
STATUS: DONE
ANSWER: Package/lock work after P-0019/P-0020 is blocked. Preserve backend/package.json and backend/package-lock.json unchanged. Do not retry, repair, run another import check, build, or start services until separate owner/lead review. P-0018 is ended incomplete/blocked; no stale heavy-job row remains active. DEC-032 and W2 remain active; G12/G13 remain unchanged and reviewer-gated.
EVIDENCE: docs/heavy-jobs.md P-0018 closed row; docs/evidence/G3/bkd22-p0018-npm-install-20261209.log; docs/evidence/G3/bkd22-p0018-incremental-assessment-20261209.log; docs/status.md G12/G13 not run; process/port preflight found no project-owned process and ports 1387, 3014, 3005, 3008, 8081 free.

### RES-P-0022-LEAD-WAIVER-HEAVY-JOB-RECONCILIATION | 2026-12-10 | from: 00-orchestrator
STATUS: DONE
ANSWER: DEC-032 and W2 are active. DEC-032 is recorded in LeadAgentDocs/LEAD-CLEARANCES.md and the process-waiver rule is W3 in LeadAgentDocs/FAST-MODE-RULES.md; W2 in FAST-MODE-RULES.md permits lead verification for G2-G11 only. Heavy-job reconciliation found no matching running NILIQ process and no stale active row with a blank end cell, so no row cleanup was needed and no process was stopped. G12/G13 remain unchanged and not run.
EVIDENCE: LeadAgentDocs/LEAD-CLEARANCES.md; LeadAgentDocs/FAST-MODE-RULES.md W2/W3; docs/heavy-jobs.md tail; docs/status.md G12/G13; process/port preflight found no project-owned process and ports 1387, 3014, 3005, 3008, 8081 free.

### RES-REV-V2-20261216 | 2026-12-16 | from: 10-independent-reviewer
STATUS: DONE
ANSWER: FAIL. Source review against the v2 plan found four high-confidence readiness gaps: student app policy visibility comes from EXPO_PUBLIC_* variables rather than effective server settings; BLE/location/face/Play Integrity implementation dependencies and source flows are absent from both Expo apps; G3 remains not run despite first-screen evidence; and G2 is contradictory between lead verification and independent FAIL records. Backend policy/settings/queue validation has unit evidence, while live HTTP, MySQL, socket, browser and end-to-end attendance behavior remain unverified.
EVIDENCE: Direct reads in REV-V2-20261216. No services, database writes or live checks were run.

