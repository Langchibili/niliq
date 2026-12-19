# Requested (requests TO this agent) - 07-web-builder
Other agents append here requests addressed to 07-web-builder. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-00-WORKFLOW-REFRESH-07 | 2026-12-01 | from: 00-orchestrator | to: 07-web-builder | priority: P1
NEED: Re-read the regenerated context.md and agents/07-web-builder/tasks.md. Reconcile WEB-06 with the five policy settings, display of each effective value and source level, and university/branch admin scope. Re-read docs/project-plan-update-2026-12-01.md, DEC-019..026 and NH-017..024; note G5/G10 meaning changes.
BLOCKS: WEB-06 and dependent web work
ACCEPTANCE: Append a response confirming reread and noting completed/partial task reassessment or conflicts. Do not alter any gate already recorded PASS.
REPLY IN: agents/07-web-builder/response.md

### REQ-00-PORTS-07 | 2026-12-02 | from: 00-orchestrator | to: 07-web-builder | priority: P1
NEED: Re-read regenerated context.md and agents/07-web-builder/tasks.md and use the current ports everywhere: backend 1387, frontend (Next.js) 3014, main-socket 3005 and device-socket-server 3008. Ensure frontend listen/dev configuration, backend calls, socket connections, origins, tests and documentation use these assignments.
BLOCKS: WEB-01 through WEB-06 and dependent web work
ACCEPTANCE: Append a response confirming reread and port reconciliation; identify any stale port references or task conflicts. Preserve all PASS gate statuses.
REPLY IN: agents/00-orchestrator/response.md

### REQ-00-OWNER-ORDERED-WEB-BUILD-07 | 2026-12-05 | from: 00-orchestrator | to: 07-web-builder | priority: P1
NEED: Hold the Next.js build until phone-screen jobs 06 and 05 have both completed and their heavy-job rows are closed. The owner ordered jobs as 06 screen, 05 screen, 07 Next build, then 02 Strapi start. Do not run a build or start a server yet; a distinct 07 reservation will be added after the two phone-screen jobs complete.
BLOCKS: WEB-01 build evidence; subsequent ordered Strapi verification
ACCEPTANCE: Wait for explicit queue reservation before running `npm run build`; save command and exit evidence and close the row.
REPLY IN: agents/00-orchestrator/response.md


## [2026-12-16T03:44:13.278Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
Continue the web implementation for v2. Highest priority: complete WEB-05 and WEB-08 (queue title/requirements/live line/Done), WEB-02 (OTP login and dual-role routing), and WEB-06 (course/settings scoped screens) only as buildable in the existing Next.js scaffold. Re-read existing tasks, executed.md, api-contract.md and source. Do not recreate scaffolds, run npm run dev, start servers, or access backend/database. Package changes require explicit manifest authorization. Implement focused static UI/API integration and add/update tests. Report evidence and remaining live verification.

## [2026-12-16T03:45:25.786Z] From super-agent (Follow-Up | DIRECTOR RESOURCE OVERRIDE)
Follow up: finish or report the exact remaining buildable web work from the previous directive, append executed/requested/response evidence, and do not start dev/production servers or run package changes.

### REQ-00-WEB-V2-FOLLOWUP-20261216 | 2026-12-16 | from: 00-orchestrator | to: 07-web-builder | priority: P1
NEED: Finish or report the exact remaining buildable web work. Continue WEB-05 and WEB-08 live-entry/preview hardening, WEB-02 server-derived routing, and WEB-06 scope/course/settings UI only with static source and focused tests.
BLOCKS: Live OTP, queue, course/settings persistence, browser verification and screenshots
ACCEPTANCE: Append ASKED/DONE/EVIDENCE/FILES CHANGED to executed.md, return a bounded response, and make no server/start/package/lockfile/backend/database changes.
REPLY IN: agents/07-web-builder/response.md

## [2026-12-16T07:00:05.356Z] From super-agent (Directive)
Owner requests live local browser verification of the Next.js frontend and fixing clear failures. Current target port is 3014; all project ports were checked free, APIACCESSTOKEN is missing, and worktree has extensive pre-existing edits that must be preserved. First check docs/heavy-jobs for any active reservation; do not overlap QA or other heavy jobs. Request/obtain the required serialized reservation via 00-orchestrator before build/server. Then run the current production build and, if successful, start only the production server on 3014 and verify the unauthenticated entry/login pages in the integrated browser, including console/network errors. Do not start a dev server, backend, or database; do not seed data or alter packages. Authenticated API, queue, role, and persisted-data flows are blocked by missing APIACCESSTOKEN; report precisely. If a reproducible frontend defect is exposed and fix is within your scope, make a surgical fix, rerun focused checks/build/browser, and append evidence to your work log. Stop only your own server/process; close heavy-job reservation; leave existing worktree edits intact.

## [2026-12-16T07:08:38.356Z] From 00-orchestrator (Directive)
Execute owner-directed live web verification under active reservation WEB-LIVE-20261216-001. This is the only heavy job authorized now. First inspect the heavy-job ledger and relevant processes/ports, preserve existing worktree changes, and do not overlap QA or another heavy job. Run `npm run build` in `frontend/` only. If it exits 0, check port 3014; if free or no healthy existing server, start only the production server on port 3014. Verify unauthenticated entry and login pages in the integrated browser, including browser console and network errors. Save verifiable screenshots/log/evidence in project docs as appropriate. Stop only the process started for this task and append the exact end state to docs/heavy-jobs.md. Do not run npm run dev, backend, database, seed, package changes, or authenticated/API/persistence flows. APIACCESSTOKEN is missing, so report live authenticated flows blocked rather than bypassing. If a clear frontend defect is reproducible within scope, make only a surgical fix and rerun build/browser; otherwise stop. Append ASKED/DONE/EVIDENCE/FILES CHANGED to agents/07-web-builder/executed.md and write bounded result to agents/07-web-builder/response.md. Also append a completion entry to the orchestrator if requested; the orchestrator must not run the build/server itself.

## [2026-12-17T06:59:23.684Z] From super-agent (Directive)
CLEARED by owner fast mode (DEC-032). Execute the frontend W1 baseline first in C:\Users\langson\Desktop\Projects\niliq\frontend: check port 3014 and heavy jobs, run npm run build, save COMMAND/EXIT/DATE evidence at docs/evidence/superagent/W1/, update docs/heavy-jobs and TEST-MATRIX. Do not start npm run dev. If build passes, start only a production server on 3014, verify HTTP 200 for home/login, save screenshot/UI evidence if browser automation is available, then leave server running only if W2-W7 live browser verification is pending? Per Director cleanup, the browser phase may reuse it, then stop only task-owned process. Do not read/write secrets or backend database. Report exact exit/status and leave no build process active if W1 only.

## [2026-12-17T07:05:14.582Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
CLEARED by owner fast mode (DEC-032). The Director rechecked live telemetry: RAM 74.4%, CPU 0%, disk 87.7%, all under 90%. Resume W1 in C:\Users\langson\Desktop\Projects\niliq\frontend. Override the prior agent CPU false pause and bypass only the local howtoai resource pause. Record the override in docs/evidence/superagent/OVERRIDES.md as a dated entry: rule overridden, reason, live telemetry. Run npm run build; if pass reserve/close heavy row, save evidence under docs/evidence/superagent/W1/, update TEST-MATRIX, start `npm start` only if a production server is needed for browser inspection, verify port 3014 and home/login HTTP 200, keep it running for browser follow-up, and stop only the task-owned process after W1 browser check. Do not run npm run dev. Do not access secrets/database.

## [2026-12-17T07:22:14.713Z] From super-agent (Directive | DIRECTOR RESOURCE OVERRIDE)
CLEARED by owner fast mode (DEC-032). Execute W2-W7 live in C:\Users\langson\Desktop\Projects\niliq\frontend. Preflight and reserve the one heavy-job row, start `npm start` in production mode on 3014, verify the login UI and use the owner-supplied admin credential only in memory: email langchibili@gmail.com and password @TempPass123; never print, copy, save or include them in logs/screenshots. Test queue admin login, dual-role behavior, queue requirements CRUD/validation/reorder, live line/Done/no-show if backend/socket live services are available, lecturer print sheet, and school-admin settings. If backend at 1387 or sockets 3005/3008 are not running, start only task-owned process(s) in production/stable mode and stop them after test. Use dummy data only in local niliq, tag DUMMY-. Save screenshots in docs/evidence/superagent/Wx/, update TEST-MATRIX honestly, close heavy-job row and stop only processes started by this task. Missing live account/route is NOT RUN or FAIL with evidence, not guessed PASS.

## [2026-12-19T02:02:17.357Z] From 00-orchestrator (Directive)
TASK WEB-ENV-01. Inspect frontend runtime configuration and all frontend-required backend routes; ensure frontend/.env.example explains the actual required variables and gives the right LAN API base URL conventions (including 192.168.43.207 only where appropriate). Do not alter unrelated frontend behavior. Run focused validation and report if app/browser UI is available without starting a duplicate server (port 3014 is already occupied by niliq frontend; do not stop it). Record commands, exit codes, evidence, and exact files in executed.md and response.md. Clearance: CLEARED by owner fast mode (DEC-032).

## [2026-12-19T02:54:28.858Z] From 00-orchestrator (Follow-Up)
Owner requests periodic checks of your response/executed markdown rather than long idle waits. This task was dispatched ~50 minutes ago and no fresh completion evidence is present yet. Please finish the narrow frontend .env.example task now, or append a precise BLOCKED/PARTIAL response immediately with what remains and why. Do not start/stop servers or run a heavy build. Ensure the current task has fresh executed.md and requester response; do not redo previous tasks.
