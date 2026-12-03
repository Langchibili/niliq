# Executed (work record) - 00-orchestrator
Agent 00-orchestrator appends here. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### <TASK-ID> | <date> | STATUS: DONE or PARTIAL or BLOCKED
ASKED: what was requested
DONE: what was done
EVIDENCE: command and exit code, screenshot path, log lines or numbers; or "not run: reason"
FILES CHANGED: paths
~~~

---

### ORC-01 | 2026-11-29 | STATUS: DONE
ASKED: Seed every DEC-nnn and NH-nnn from the root context.
DONE: Added 11 DEC entries and 15 NH entries to the orchestrator-owned registers.
EVIDENCE: [docs/decisions.md](docs/decisions.md) contains DEC-001 through DEC-011; [docs/needs-human.md](docs/needs-human.md) contains NH-001 through NH-015. Counts: DEC 11, NH 15.
FILES CHANGED: C:\Users\langson\Desktop\Projects\niliq\docs\decisions.md; C:\Users\langson\Desktop\Projects\niliq\docs\needs-human.md

### ORC-02 | 2026-11-29 | STATUS: DONE
ASKED: Initialise docs/status.md with G0 through G13 and evidence/reviewer columns.
DONE: Confirmed all 14 gate rows exist with status not run; G0 is set to PASS after the required evidence was completed. Confirmed Evidence path and Reviewer response columns exist.
EVIDENCE: docs/status.md has 14 gate rows G0-G13 and Evidence path/Reviewer response columns.
FILES CHANGED: C:\Users\langson\Desktop\Projects\niliq\docs\status.md

### ORC-08 | 2026-11-29 | STATUS: DONE
ASKED: Keep docs/INDEX.md current with files under docs/.
DONE: Added one inventory row for each file under docs/, including the evidence README and project documentation index.
EVIDENCE: docs/INDEX.md; docs/evidence/ORC-08-index-comparison.txt.
FILES CHANGED: C:\Users\langson\Desktop\Projects\niliq\docs\INDEX.md; C:\Users\langson\Desktop\Projects\niliq\docs\evidence\ORC-08-index-comparison.txt

### ORC-07 | 2026-11-29 | STATUS: DONE
ASKED: Keep owner conflicts open until an owner decision is recorded.
DONE: Verified the existing contradiction and gap items NH-003 through NH-014 are open with plain explanations and recommended answers. No agent conflict report has arrived that requires a new NH item.
EVIDENCE: docs/needs-human.md NH-003 through NH-014; no conflict report in agents/00-orchestrator/requested.md.
FILES CHANGED: none

### ORC-05 | 2026-11-30 | STATUS: DONE
ASKED: Gate-keep G1 after the reporting agent submitted its evidence and the independent reviewer reviewed the claim.
DONE: Opened and verified the G1 evidence files and independent review. Confirmed 17 schema.json files, 10 source schemas spot-checked, all 12 snippet patterns, all 10 known defects, all 21 section-5 gap entities represented, and 0 missing required index paths. Wrote G1 PASS with reviewer response ID RES-G1.
EVIDENCE: docs/evidence/G1/schema-file-count.txt; docs/evidence/G1/campus-backend-files.txt; docs/evidence/G1/index-check.txt; docs/review-log.md; agents/10-independent-reviewer/response.md RES-G1.
FILES CHANGED: docs/status.md

### ORC-01 | 2026-11-30 | STATUS: DONE
ASKED: Reconcile the completed decision/open-item seed against workflow updates made after the initial seed.
DONE: Refreshed generated context and agent tasks with create-agents.js --force. Added DEC-012 through DEC-018 to docs/decisions.md. Marked NH-006 answered by DEC-015 and added NH-016 to docs/needs-human.md. Preserved protected executed/request/response ledgers.
EVIDENCE: context.md CURRENT DECISIONS contains DEC-012 through DEC-018; create-agents.js --force reported 26 generated files overwritten and 97 files kept. docs/decisions.md and docs/needs-human.md updated.
FILES CHANGED: docs/decisions.md; docs/needs-human.md

### ORC-08 | 2026-11-30 | STATUS: DONE
ASKED: Reconcile docs/INDEX.md after the generated workflow refresh and baseline build work.
DONE: Added G1/G2 evidence, project-documentation, and existing docs inventory entries so every file under docs/ is represented.
EVIDENCE: docs/INDEX.md has 32 file rows; docs/evidence/ORC-08-index-comparison.txt.
FILES CHANGED: docs/INDEX.md; docs/evidence/ORC-08-index-comparison.txt

### ORC-03 | 2026-12-01 | STATUS: PARTIAL
ASKED: Update the heavy-job queue after the backend builder restored the upload package and requested the next BKD-02 build retry.
DONE: Added a queued BKD-02 upload-package-restoration build-retry row to docs/heavy-jobs.md. The row identifies the 02-backend-builder owner and leaves the end state pending. No build or service was run by the orchestrator.
EVIDENCE: docs/heavy-jobs.md row `BKD-02 upload-package restoration build retry`; agents/02-backend-builder/executed.md notes the upload package and resolve-uri entrypoints restored and records the retry as waiting for the orchestrator.
FILES CHANGED: docs/heavy-jobs.md

### ORC-05 | 2026-12-01 | STATUS: PARTIAL
ASKED: Audit G2 evidence, close the ADM-01 heavy-job pause, notify 05 and 06, and request independent review.
DONE: Opened all five G2 logs. backend-build.log starts with Exit code: 0; sockets-check.log records exit 0 for both node --check commands on line 3; admin-tsc.log records exit: 0 on line 2; student-tsc.log records EXIT_CODE=0 on line 2; web-build.log records EXIT_CODE=0 on its final line. No NILIQ process or listener remained at ports 1343, 3005, 3008, 3011 or 8081, so the ADM-01 physical-phone pause was closed and 05/06 were notified. Sent REQ-ORC-G2-001 to 10-independent-reviewer. G2 was left not run until the reviewer responds.
EVIDENCE: docs/evidence/G2/backend-build.log; docs/evidence/G2/sockets-check.log; docs/evidence/G2/admin-tsc.log; docs/evidence/G2/student-tsc.log; docs/evidence/G2/web-build.log; docs/heavy-jobs.md; agents/05-admin-app-builder/response.md; agents/06-student-app-builder/response.md; agents/10-independent-reviewer/requested.md REQ-ORC-G2-001.
FILES CHANGED: docs/heavy-jobs.md; agents/05-admin-app-builder/response.md; agents/06-student-app-builder/response.md; agents/10-independent-reviewer/requested.md; agents/00-orchestrator/executed.md

### ORC-05-G2-RESPONSE | 2026-12-01 | STATUS: DONE
ASKED: Recheck the independent reviewer answer and record G2 PASS only if the PASS condition is satisfied.
DONE: Reviewer response RES-REQ-ORC-G2-001 explicitly reported FAIL/NOT VERIFIED and said G2 must NOT be marked PASS. The five canonical evidence files exist, but the required first-line command-and-exit format is not met and student-tsc.log does not verify tsc --noEmit. G2 remains not run in docs/status.md; no PASS was recorded.
EVIDENCE: agents/10-independent-reviewer/response.md RES-REQ-ORC-G2-001; docs/review-log.md REV-02 G2; docs/status.md G2 row remains not run; docs/evidence/G2 five canonical logs exist.
FILES CHANGED: agents/00-orchestrator/executed.md

### ORC-02 | 2026-12-01 | STATUS: PARTIAL
ASKED: Record the owner's Android phone build approval and resolve the answered portion of NH-002.
DONE: Added DEC-019 with the G3-only approval and restrictions. Updated NH-002 to reflect the partial answer while leaving it OPEN for unfilled device and PC details. Queued ADM-01 first and STU-01 second, both gated on G2 PASS and serialized. Notified both app agents not to proceed until G2 is PASS; the prior independent audit found G2 evidence insufficient, so no build was started.
EVIDENCE: docs/decisions.md DEC-019; docs/needs-human.md NH-002; docs/heavy-jobs.md ADM-01/STU-01 queued rows; agents/05-admin-app-builder/response.md and agents/06-student-app-builder/response.md owner approval responses; docs/status.md G2 remains not run.
FILES CHANGED: docs/decisions.md; docs/needs-human.md; docs/heavy-jobs.md; agents/05-admin-app-builder/response.md; agents/06-student-app-builder/response.md; agents/00-orchestrator/executed.md

### ORC-03 | 2026-11-29 | STATUS: DONE
ASKED: Open the heavy-job queue and tell all other agents to append start/end rows.
DONE: Added the heavy-job definition and serialisation rule to docs/heavy-jobs.md. Appended 10 P1 requests, one for each other agent folder 01 through 10.
EVIDENCE: docs/heavy-jobs.md; 10 REQ-00-001 through REQ-00-010 entries in agents/00-orchestrator/requested.md.
FILES CHANGED: C:\Users\langson\Desktop\Projects\niliq\docs\heavy-jobs.md; C:\Users\langson\Desktop\Projects\niliq\agents\00-orchestrator\requested.md

### ORC-04 | 2026-11-29 | STATUS: DONE
ASKED: Record G0 after ORC-01 through ORC-03 are DONE.
DONE: Verified ORC-01, ORC-02 and ORC-03 entries as DONE and set G0 Coordination ready to PASS with evidence paths.
EVIDENCE: agents/00-orchestrator/executed.md entries ORC-01, ORC-02 and ORC-03; docs/decisions.md DEC-001 through DEC-011; docs/needs-human.md NH-001 through NH-015; docs/status.md 14 gate rows.
FILES CHANGED: C:\Users\langson\Desktop\Projects\niliq\docs\status.md

### ADM-01-OWNER-RETRY | 2026-12-01 | STATUS: DONE
ASKED: Grant the admin app builder permission to proceed with the requested physical Android development build.
DONE: Recorded the owner's explicit one-attempt override to the earlier G2 prerequisite as DEC-020. Confirmed no niliq-owned build process or relevant listener was active, opened a serialized ADM-01 retry reservation, and notified 05 that it may proceed. Notified 06 and 02 to wait while ADM-01 owns the heavy-job slot. G2 remains not run; this authorization does not imply gate completion.
EVIDENCE: Process/port preflight: no niliq build process; ports 1343, 3005, 3008, 3011, 8081, 1337, 1338 and 8082 free. docs/heavy-jobs.md active ADM-01 reservation. docs/decisions.md DEC-020. docs/status.md G2 not run. Agent responses in agents/05-admin-app-builder/response.md, agents/06-student-app-builder/response.md and agents/02-backend-builder/response.md.
FILES CHANGED: docs/decisions.md; docs/heavy-jobs.md; agents/05-admin-app-builder/response.md; agents/06-student-app-builder/response.md; agents/02-backend-builder/response.md; agents/00-orchestrator/executed.md

### ADM-STU-STANDING-BUILD-APPROVAL | 2026-12-01 | STATUS: DONE
ASKED: Allow agents 05 and 06 to continue serialized build/install attempts until both apps are installed on the device(s).
DONE: Closed the previous ADM-01 retry as failed based on the builder's request (Reanimated CMake/Ninja long-path failure; no APK/install/launch/screenshot). Recorded DEC-021 as standing owner approval for repeated build/install attempts for both apps, superseding the G2 prerequisite for those steps only and DEC-020's one-retry limit. Confirmed no NILIQ build process or relevant listener was active. Opened one new ADM-01 attempt reservation; queued STU-01 after ADM-01 completion and row closure. Notified 05 and 06. G2/G3 remain unpassed; no release, production or database work is authorized.
EVIDENCE: Owner instruction 2026-12-01; agents/05-admin-app-builder/requested.md REQ-05-admin-app-builder-002; process/port preflight result; docs/decisions.md DEC-021; docs/heavy-jobs.md ADM-01 retry close/new reservation and STU-01 queue; agents/05-admin-app-builder/response.md and agents/06-student-app-builder/response.md.
FILES CHANGED: docs/decisions.md; docs/heavy-jobs.md; agents/05-admin-app-builder/response.md; agents/06-student-app-builder/response.md; agents/00-orchestrator/executed.md

### ORC-01-WORKFLOW-UPDATE | 2026-12-01 | STATUS: DONE
ASKED: Reconcile the 2026-12-01 project scope update across decisions, human items, task awareness and documentation index, preserving existing PASS gates.
DONE: Updated DEC-003, DEC-017 and DEC-018 to the regenerated context and aligned DEC-019 through DEC-026 with the current policy decisions. Added a historical note because prior temporary build approvals had used DEC-019..021; their execution history remains in this append-only log and heavy-job queue. Marked NH-003 ANSWERED by DEC-022 and NH-011 ANSWERED by DEC-026; added NH-017 through NH-024. Appended targeted reread requests to agents 02, 04, 05, 06, 07, 08 and 09 for all changed/new tasks and G5-G8/G10. Added the project plan update and all 26 currently missing evidence files to docs/INDEX.md. Did not edit docs/status.md or any gate status.
EVIDENCE: docs/project-plan-update-2026-12-01.md; refreshed context.md; refreshed tasks.md for 02, 04, 05, 06, 07, 08 and 09; docs/decisions.md DEC-003 and DEC-017..026; docs/needs-human.md NH-003, NH-011 and NH-017..024; reread requests in each named agent requested.md. Pre-update index comparison found 59 files, 33 entries, 26 missing, 0 extra; post-update comparison to be verified.
FILES CHANGED: docs/decisions.md; docs/needs-human.md; docs/INDEX.md; docs/evidence/ORC-08-index-comparison.txt; agents/02-backend-builder/requested.md; agents/04-native-attendance/requested.md; agents/05-admin-app-builder/requested.md; agents/06-student-app-builder/requested.md; agents/07-web-builder/requested.md; agents/08-qa/requested.md; agents/09-security-reviewer/requested.md; agents/00-orchestrator/executed.md

### ORC-08-WORKFLOW-UPDATE | 2026-12-01 | STATUS: DONE
ASKED: Verify the refreshed docs index and preserve previously recorded PASS gate statuses.
DONE: Compared the recursive docs inventory against docs/INDEX.md: 59 files, 59 index entries, 0 missing and 0 extra. Confirmed G0 and G1 remain PASS; G2-G13 retain their prior not run statuses. Updated NH-002 to remove stale references to reassigned DEC-019 and the superseded G2 build prerequisite, while retaining the unresolved iPhone/emulator details.
EVIDENCE: PowerShell docs inventory comparison output: file_count=59, index_entries=59, missing_count=0, extra_count=0, INDEX_RESULT=PASS. docs/evidence/ORC-08-index-comparison.txt. docs/status.md checked unchanged.
FILES CHANGED: docs/needs-human.md; agents/00-orchestrator/executed.md

### ORC-09-PORTS-BACKEND-PRIORITY | 2026-12-02 | STATUS: DONE
ASKED: Record the owner's updated port and backend-priority decisions, notify agents 02, 03, 05, 06 and 07 to reread regenerated context/tasks and use the ports consistently, and preserve PASS gates.
DONE: Updated DEC-010 with backend 1387, frontend 3014, main-socket 3005 and device-socket-server 3008; added DEC-027 noting BKD-03..BKD-21 require only G1 and BKD-22..BKD-29 are new, with backend as top priority. Appended targeted reread/port requests to agents 02, 03, 05, 06 and 07; the agent 02 request explicitly prioritizes backend implementation. Added the 2026-12-02 update to the docs index.
EVIDENCE: docs/project-plan-update-2026-12-02.md; context.md DEC-010 and DEC-027; agents/02-backend-builder/tasks.md BKD-22..BKD-29; docs/status.md checked unchanged (G0/G1 PASS, G2-G13 not run).
FILES CHANGED: docs/decisions.md; docs/INDEX.md; agents/02-backend-builder/requested.md; agents/03-sockets-builder/requested.md; agents/05-admin-app-builder/requested.md; agents/06-student-app-builder/requested.md; agents/07-web-builder/requested.md; agents/00-orchestrator/executed.md

### ORC-10-INDEX-VERIFY | 2026-12-02 | STATUS: DONE
ASKED: Verify the docs index after adding the 2026-12-02 project-plan update.
DONE: Compared the recursive docs inventory against docs/INDEX.md and refreshed the index comparison evidence.
EVIDENCE: file_count=60, index_entries=60, missing_count=0, extra_count=0; docs/evidence/ORC-08-index-comparison.txt.
FILES CHANGED: docs/evidence/ORC-08-index-comparison.txt; agents/00-orchestrator/executed.md

### ORC-11-DOCS-INDEX-ANDROID-GUIDE | 2026-12-02 | STATUS: DONE
ASKED: Add the Windows Android Expo build troubleshooting guide to the owner-managed docs index.
DONE: Added docs/windows-android-expo-build-troubleshooting.md to docs/INDEX.md. The guide scopes its advice to matching SDK/path failures, requires G1 and a heavy-job reservation before STU-01, and is not authorization for a build. Also indexed seven newly present ADM-01 evidence files.
EVIDENCE: Docs inventory comparison reports 68 files, 68 index entries, 0 missing and 0 extra; docs/evidence/ORC-08-index-comparison.txt. Agent 05's STU-01 pre-build instruction is recorded in agents/05-admin-app-builder/requested.md REQ-05-admin-app-builder-001.
FILES CHANGED: docs/INDEX.md; docs/evidence/ORC-08-index-comparison.txt; agents/00-orchestrator/executed.md

### ORC-12-STU-BUILD-CLOSE-STRAPI-APPROVAL | 2026-12-03 | STATUS: DONE
ASKED: Close the STU-01 build reservation after retry 9, retain an install-only reservation, and notify 02 of the owner's bounded Strapi development-start approval.
DONE: Verified retry 9 exited 0 with BUILD SUCCESSFUL and app-debug.apk exists. Checked target ports 1387/3014/3005/3008/8081: none listening. No process command line references the NILIQ root; unrelated Strapi develop processes under separate pla project roots were left untouched. Two java.exe processes had Gradle/Kotlin command lines but no identifiable NILIQ project path, so they also were left untouched and this limitation was disclosed to 02. Closed STU-01 build reservation, queued install-only reservation after the Strapi check, and appended responses to agents 02 and 06. Informed 02 the active NILIQ slot is clear for the one approved start, bounded to 10 minutes and ports 1387/3014, while explicitly noting install must wait until Strapi stops. DEC-010/027 and the guide's docs index entry were already present.
EVIDENCE: docs/evidence/G2/student-android-build-retry9.log (exit 0, BUILD SUCCESSFUL); niliqstudent/android/app/build/outputs/apk/debug/app-debug.apk (98,289,772 bytes); port/process preflight; docs/heavy-jobs.md; agents/02-backend-builder/response.md RES-ORC-STRAPI-START-APPROVAL-20261203 and RES-ORC-STRAPI-PREFLIGHT-SUPPLEMENT-20261203; agents/06-student-app-builder/response.md RES-ORC-STU-01-INSTALL-RESERVATION-20261203; docs/status.md unchanged.
FILES CHANGED: docs/heavy-jobs.md; docs/INDEX.md; docs/evidence/ORC-08-index-comparison.txt; agents/02-backend-builder/response.md; agents/06-student-app-builder/response.md; agents/00-orchestrator/executed.md

### ORC-13-INDEX-VERIFY-STUDENT-EVIDENCE | 2026-12-03 | STATUS: DONE
ASKED: Keep docs/INDEX.md complete after new student Android build evidence appeared.
DONE: Added the 15 previously unindexed student Android build, prebuild, CMake, Gradle and dependency-install evidence files. Clarified that student-install.log is dependency-install output, not physical-device installation.
EVIDENCE: Recursive docs inventory comparison: 83 files, 83 index rows, zero missing and zero extra; docs/evidence/ORC-08-index-comparison.txt.
FILES CHANGED: docs/INDEX.md; docs/evidence/ORC-08-index-comparison.txt; agents/00-orchestrator/executed.md

