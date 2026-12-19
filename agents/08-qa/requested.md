# Requested (requests TO this agent) - 08-qa
Other agents append here requests addressed to 08-qa. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-08 | 2026-12-01 | from: 00-orchestrator | to: 08-qa | priority: P1
NEED: Re-read the regenerated context.md and agents/08-qa/tasks.md. Review the changed G5-G8/G10 definitions and new QA-07 policy matrix: all 8 check combinations, attendance disabled, queues disabled, peer guest face always required, and scoped strictness changes for branch/university/wrong admin. Re-read docs/project-plan-update-2026-12-01.md and DEC-019..026/NH-017..024.
BLOCKS: QA-07 and affected QA planning
ACCEPTANCE: Append a response confirming reread and updating the test-plan implications/task reassessment. Do not alter any gate already recorded PASS.
REPLY IN: agents/08-qa/response.md


## [2026-12-16T03:44:38.908Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
Create a focused v2 QA implementation plan and static/automated test coverage now. Verify existing unit evidence, identify failing or missing test layers, and add only tests that can run without live services, database writes, dev servers or device hardware. Cover settings matrix, queue requirements, enrollment atomicity, device binding, peer face rules, routes/policies and app two-area behavior. Do not run Metro/dev servers or start services.

## [2026-12-16T04:18:04.576Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Execute the director directive in C:\Users\langson\Desktop\Projects\niliq. Read root context.md, agents/08-qa/context.md, tasks.md, requested.md, executed.md, and agents/README.md before work. Create a focused v2 QA implementation plan and add only static/automated tests that run without live services, database writes, dev servers, Metro, or device hardware. Cover settings matrix, queue requirements, enrollment atomicity, device binding, peer face rules, routes/policies, and app two-area behavior. Verify existing unit evidence, identify failing or missing test layers, and preserve all gate constraints. Do not run Metro/dev servers or start services. Append verifiable ASKED / DONE / EVIDENCE to agents/08-qa/executed.md and write completion reply to agents/super-agent/response.md or agents/08-qa/response.md. Do not claim runs you did not perform.

## [2026-12-16T04:19:05.345Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Completion follow-up. Read current 08-qa context/tasks/requested/executed and implement the exact focused v2 QA work: verify existing unit evidence, identify failing/missing test layers, and add only tests runnable without live services/database/dev servers/Metro/device hardware. Required coverage: settings matrix, queue requirements, enrollment atomicity, device binding, peer face rules, routes/policies, and app two-area behavior. Do not run Metro/dev servers or services. Append an ASKED/DONE/EVIDENCE/FILES CHANGED entry to executed.md and write completion response to agents/08-qa/response.md (or agents/super-agent/response.md). Do not claim prohibited runs.

## [2026-12-16T04:24:12.186Z] From 08-qa (Directive)
Execute the director directive for QA v2. First, read root context.md, agents/08-qa/context.md, agents/08-qa/tasks.md, agents/08-qa/requested.md, agents/08-qa/executed.md, agents/README.md, howtoai.md, docs/test-plan.md, docs/status.md, and relevant project docs. For the latest follow-up entry, implement a focused v2 QA implementation plan and add only static/automated tests runnable without live services, database writes, dev servers, Metro, or device hardware. Required coverage: settings matrix, queue requirements, enrollment atomicity, device binding, peer face rules, routes/policies, and app two-area behavior. Verify existing unit evidence; identify failing/missing test layers. Preserve all gate constraints. Do not run Metro/dev servers or start any service. Append ASKED/DONE/EVIDENCE/FILES CHANGED to agents/08-qa/executed.md and write completion reply to agents/08-qa/response.md. Report exactly what was added and any commands actually run.

## [2026-12-16T06:54:32.296Z] From super-agent (Directive)
Owner explicitly requests comprehensive test-and-fix work. Execute the portion possible without APIACCESSTOKEN, database writes, live services, dev servers/Metro, or device hardware. Read the v2 plan and current gate/evidence first. Run focused existing static/unit tests for current implementation including QA v2 coverage and known route inventory; run app type/build checks only if they fit current disk/resource safeguards and are not dev servers. Do not seed data, start services, change gate statuses, or claim runtime/device tests. Do not edit application code; if failures are attributable to a clear issue, append a precise bug/REQ via project protocol for the matching builder and report. Check docs/heavy-jobs before any job considered heavy; sequentialize and append evidence to your own executed.md plus response. The live token is unavailable; owner declined/was unavailable to provide it, so record authenticated flows as blocked. Return exact command/exit counts and what is not run.

## [2026-12-16T23:24:36.815Z] From 00-orchestrator (Follow-Up)
Owner requires a comprehensive current-source test/fix pass. Wait until both the 02-backend-builder route triage and 03-sockets-builder runtime test are recorded complete and docs/heavy-jobs.md has no active reservation; do not overlap their same-file edits or runtime job. Then run the full relevant safe, automated suite sequentially: all backend test:* scripts that do not access DB/services, `npm run test:route-inventory` (verify the route contract fix), `npx tsc --noEmit` in both Expo apps, and both app policy test scripts. Include socket static test results if 03 did not run them. Do not start Strapi, Next, socket servers, Metro, emulator, or change code; do not read .env, use API tokens, write database data, change gates, or overrule expected auth policy. Capture exact command output/exit codes, summarize failures vs stale warnings, append agent-ledger evidence and update bug board only through 00 request. If any command unexpectedly tries to access a service or heavy build, stop and report. Keep tests sequential due machine policy.

## [2026-12-16T23:28:53.606Z] From 00-orchestrator (Follow-Up)
Sequence update from 00: run QA immediately after 02-backend-builder finishes the route fix and `docs/heavy-jobs.md` has no active reservation. Do NOT wait for 03-sockets-builder; QA must run before socket runtime verification. Keep tests sequential. The 03 task will wait for QA completion.

## [2026-12-16T23:45:22.770Z] From super-agent (Follow-Up)
03 has now completed SKT-COMPREHENSIVE-VERIFY-20261217 with tests passed and task-owned processes stopped. The heavy-job row is being reconciled by 00 because it currently has contradictory end cells. Wait until 02 route triage is recorded complete, 00 confirms a single truthful closed row, and no active reservation remains; then run the requested QA suite sequentially. Do not stop at another PARTIAL just because socket work is done.

## [2026-12-16T23:48:34.463Z] From super-agent (Follow-Up)
Socket runtime tests are complete per 03's first SKT-COMPREHENSIVE-VERIFY-20261217 entry. 00 is reconciling its contradictory heavy-job close record. Resume immediately after 02 route triage is complete and 00 confirms the heavy-job row has one truthful closed completion entry; don't wait for further socket work.

## [2026-12-16T23:58:50.784Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Resume QA task QA-COMPREHENSIVE-20261217. Search agents/08-qa/executed.md first: the latest matching entry is PARTIAL, so continue. The latest request is in agents/08-qa/requested.md. Verify: (1) agents/02-backend-builder/executed.md has a 2026-12-17 route-triage completion matching REQ-02-ROUTE-TRIAGE-20261216 or the route fix request, (2) docs/heavy-jobs.md has a single truthful closed completion entry for SKT-COMPREHENSIVE-VERIFY-20261217 and no active blank-ended row, (3) 00 ledger confirms reconciliation. Only then run the full relevant safe suite sequentially: all backend test:* scripts that do not access DB/services, npm run test:route-inventory, npx tsc --noEmit in both Expo apps, and both app policy test scripts. Include socket static tests only if 03 did not run them. Do not start services, .env, tokens, DB writes, Metro, emulator, socket runtime, dev servers, or change application code/gates. If code failures clear, use project protocol: append precise bug/REQ via 00 only, no direct builder edits. Before heavy job check docs/heavy-jobs.md; machine is under 90%. Append ASKED/DONE/EVIDENCE/FILES CHANGED to agents/08-qa/executed.md and write completion reply to agents/08-qa/response.md (or super-agent). Report exact command/exit codes. If resource pause occurs despite under 90%, record immediately in executed.md.

## [2026-12-16T23:59:28.437Z] From super-agent (Follow-Up)
The heavy-job row is closed (though 00 is correcting its misleading not-run description against 03's recorded successful execution). No active reservation/process remains. Do not block your test suite solely on that ledger correction. Wait only for 02's docs fix and passing route-inventory run, then run all requested QA tests sequentially. Keep the reservation clear while doing so.

## [2026-12-17T00:03:04.647Z] From super-agent (Follow-Up)
Add linting to the current safe suite where available: run `npm run lint` in each Expo app only if required ESLint dependencies are already present and the command will not trigger install/prompt; otherwise report skipped with the missing prerequisite. Do not install packages. Keep tests sequential.

## [2026-12-18T07:25:39.579Z] From super-agent (Directive)
Owner authorization: CLEARED by owner fast mode (DEC-032). Bounded QA documentation task only. Read super-agent-prompt.md section 6 and the existing docs/evidence/superagent artifacts, prior agent evidence, and project howtoai.md rules. Create docs/superagent/TEST-MATRIX.md with one row per required test, classifying only evidence-supported checks as PASS; use NOT RUN / NOT TESTABLE HERE / BLOCKED-HUMAN with precise reasons for everything else. Create docs/evidence/superagent/FINAL-REPORT.md using the required report format and evidence links. Do not start/stop services, use the emulator/browser, submit OTPs, create data, inspect secrets, or claim work from this live continuation (it is still underway). Record your commands/evidence and completion in agents/08-qa/executed.md; stop immediately after writing these files. Do not edit docs/status.md or other agents' protected files.
