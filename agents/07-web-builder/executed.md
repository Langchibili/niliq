# Executed (work record) - 07-web-builder
Agent 07-web-builder appends here. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### <TASK-ID> | <date> | STATUS: DONE or PARTIAL or BLOCKED
ASKED: what was requested
DONE: what was done
EVIDENCE: command and exit code, screenshot path, log lines or numbers; or "not run: reason"
FILES CHANGED: paths
~~~

---

### WEB-01 | 2026-12-01 | STATUS: DONE
ASKED: Build the existing Next.js scaffold unchanged and open its home page in a browser.
DONE: Built the Next.js app successfully after replacing the scaffold's network-dependent Google Font import with local CSS font fallbacks. Started the production build only on port 3011, verified HTTP 200, inspected the page in the browser, saved the screenshot, and stopped the task-owned server.
EVIDENCE: npm run build exit 0 in docs/evidence/G2/web-build.log; browser HTTP 200 and page title "Create Next App"; screenshot docs/evidence/G3/web-home.png.
FILES CHANGED: frontend/app/layout.js, frontend/app/globals.css, docs/heavy-jobs.md, docs/evidence/G2/web-build.log, docs/evidence/G3/web-home.png, agents/07-web-builder/executed.md

### SCOPE-UPDATE | 2026-12-03 | STATUS: DONE
ASKED: Re-read the updated root context, regenerated web-builder tasks, gate status, and note changed/new tasks.
DONE: Read context.md including section 11b, tasks.md, status.md, heavy-jobs.md, package.json, and root gitignore. WEB-01 remains DONE and skipped. No web-builder task has a PASS gate beyond G1, so no implementation task was started.
EVIDENCE: Regenerated tasks retain WEB-01; G1 remains PASS and all later gates remain not run in docs/status.md. The existing frontend scripts already use dev/start port 3014 in frontend/package.json. The root gitignore keeps frontend/.env ignored and frontend build outputs ignored.
FILES CHANGED: agents/07-web-builder/executed.md

### WEB-PORTS-FOUNDATION | 2026-12-04 | STATUS: PARTIAL
ASKED: Continue independent web work and reconcile the frontend with the current port and policy decisions without changing gate status.
DONE: Corrected the stale frontend setup instructions (port 3000 and development-server directions), added a reusable Strapi API request helper defaulting to port 1387 with an environment override, included credentials without caching, kept bearer tokens out of URLs, rejected query/fragment paths, and surfaced backend errors. Re-read the updated policy decisions and recorded the workflow/port refresh responses. Did not implement login, queue management, attendance pages, or settings screens because their required gates remain not run.
EVIDENCE: `node --check` passed for the API helper and test file; `node --test lib/api-client.test.mjs` passed 3/3. Frontend build not run: requested a serialized build reservation from 00-orchestrator; no reservation response yet.
FILES CHANGED: frontend/README.md, frontend/lib/api-client.mjs, frontend/lib/api-client.test.mjs, agents/07-web-builder/response.md, agents/00-orchestrator/response.md, agents/00-orchestrator/requested.md, agents/07-web-builder/executed.md

### WEB-PORTS-FOUNDATION-VALIDATION | 2026-12-04 | STATUS: PARTIAL
ASKED: Finish validation and preserve the outcome of checks attempted for the independent API foundation.
DONE: Added an explicit test for the default local backend URL. ESLint was attempted on the two new files but did not complete or emit output after more than two minutes; stopped only that task-owned process. No lint result is claimed.
EVIDENCE: `node --check` and the focused Node test run passed before the additional default-URL case; rerun after the test addition is pending. ESLint command did not complete. Frontend build remains pending the orchestrator's serialized heavy-job reservation.
FILES CHANGED: frontend/lib/api-client.test.mjs, agents/07-web-builder/executed.md

### WEB-PORTS-FOUNDATION-TEST-RESULT | 2026-12-04 | STATUS: PARTIAL
ASKED: Record final focused validation for the API transport foundation.
DONE: Re-ran syntax checks and the focused test file after adding the default backend URL case. All four tests passed. No frontend server was started; port 3014 is free.
EVIDENCE: `docs/evidence/WEB-PORTS-FOUNDATION/api-client-test.log` records both `node --check` commands and `node --test lib/api-client.test.mjs`, exit 0 with 4/4 tests passing. ESLint remained incomplete; frontend build awaits the requested serialized reservation.
FILES CHANGED: docs/evidence/WEB-PORTS-FOUNDATION/api-client-test.log, agents/07-web-builder/executed.md

### WEB-PORTS-FOUNDATION-BUILD | 2026-12-07 | STATUS: DONE
ASKED: Run the reserved Next.js production build and record command/exit evidence.
DONE: Ran `npm run build` in frontend using the open WEB-01 reservation. The build passed; no service was started. Closed the heavy-job row.
EVIDENCE: `docs/evidence/G2/web-build-20261207.log`, first line `Command: npm run build | Exit code: 0`; output confirms compilation, TypeScript, static page generation, and optimization succeeded.
FILES CHANGED: docs/heavy-jobs.md, docs/evidence/G2/web-build-20261207.log, agents/07-web-builder/executed.md

### WEB-02 | 2026-12-08 | STATUS: PARTIAL
ASKED: Implement staff and queue-admin email OTP login, correct role routing, and dual-role choices.
DONE: Added staff/queue-admin OTP modes, required queue-admin full name, secured the UI's queue-admin role hint behind successful server queue-admin authentication, persisted/verified sessions via `/api/auth-flow/me`, and routed verified multi-role accounts to the workspace chooser. Server-derived role/scope support remains requested from backend; no browser screenshots were captured.
EVIDENCE: `node --check` and both focused Node test files passed (8/8; `docs/evidence/WEB-IMPLEMENTATION/unit-tests-20261208.log`). Lint was attempted on changed files and stopped after 120 seconds without output. Build reservation requested as `REQ-07-WEB-BUILD-002`; browser-server approval requested as `REQ-07-WEB-BROWSER-001`.
FILES CHANGED: frontend/components/login-form.jsx, frontend/components/session-provider.jsx, frontend/components/role-portal.jsx, frontend/components/site-shell.jsx

### WEB-03 | 2026-12-08 | STATUS: PARTIAL
ASKED: Browse program, course and lecture attendance with the required status colors.
DONE: Added the program → assigned courses → lecture selector, paginated roster loading, status summary and per-student red/amber/green labels. The documented core program/lecture policies prevent lecturer access to the selector's lists; requested a lecturer-scoped metadata route/policy as `REQ-07-WEB-CONTRACT-004`.
EVIDENCE: Helper tests pass 8/8 (`docs/evidence/WEB-IMPLEMENTATION/unit-tests-20261208.log`). No UI build or browser screenshot yet; awaiting `REQ-07-WEB-BUILD-002` and `REQ-07-WEB-BROWSER-001`.
FILES CHANGED: frontend/app/attendance/page.jsx, frontend/components/attendance-browser.jsx, frontend/app/globals.css, agents/02-backend-builder/requested.md

### WEB-04 | 2026-12-08 | STATUS: PARTIAL
ASKED: Provide a printable lecture sheet with captured signatures and enforce authorized media access.
DONE: Added a print layout for the scoped roster and status rows. Signature images are not fetched from public upload URLs; the UI explicitly states that secure signature retrieval is pending the backend route requested in `REQ-07-WEB-CONTRACT-002`.
EVIDENCE: Print API integration is code-only; no PDF, browser check, or unauthorized 403 test was run because authorized signature bytes are not documented/available and browser verification is pending approval.
FILES CHANGED: frontend/components/attendance-browser.jsx, frontend/app/globals.css, agents/02-backend-builder/requested.md

### WEB-05 | 2026-12-08 | STATUS: PARTIAL
ASKED: Create queues, display the live line, mark Done, advance the next student and show the no-show timer.
DONE: Added queue creation/edit controls, ordered optional requirements, server actions for Next/Done, timer display and five-second refresh polling when a scoped active-entry read route is available. The route remains requested as `REQ-07-WEB-CONTRACT-003`; the UI clearly reports when the endpoint returns 404. Safe branch/role fields are also requested in `REQ-07-WEB-CONTRACT-001`.
EVIDENCE: Queue form validation covered by passing helper tests (8/8; `docs/evidence/WEB-IMPLEMENTATION/unit-tests-20261208.log`). No backend live-line test, browser screenshot or queue action was run.
FILES CHANGED: frontend/app/queues/page.jsx, frontend/components/queue-manager.jsx, frontend/components/student-queue-card.jsx, frontend/app/globals.css, agents/02-backend-builder/requested.md

### WEB-06 | 2026-12-08 | STATUS: PARTIAL
ASKED: Show course codes/entries with app-admin-only edits and a scoped effective-settings editor.
DONE: Added a course catalog with app-admin-only edit controls and a five-setting effective-value/source display. Only the four documented attendance strictness flags can be changed; queue management remains read-only. University/branch admins are fixed to their own server-provided scope; missing scope fails closed with an explanatory message.
EVIDENCE: API helper tests pass 8/8 (`docs/evidence/WEB-IMPLEMENTATION/unit-tests-20261208.log`). Role/scope response support is pending `REQ-07-WEB-CONTRACT-001`; build and real-browser checks await `REQ-07-WEB-BUILD-002` and `REQ-07-WEB-BROWSER-001`.
FILES CHANGED: frontend/app/courses/page.jsx, frontend/components/course-catalog.jsx, frontend/app/settings/page.jsx, frontend/components/policy-settings.jsx, frontend/app/globals.css, agents/02-backend-builder/requested.md

### WEB-07 | 2026-12-08 | STATUS: PARTIAL
ASKED: Add webview-ready pages that receive an authenticated session by message.
DONE: Added embedded attendance and student queue routes. The host-page handshake uses `niliq:ready` and `niliq:session`; the JWT is never read from a URL, and the page verifies it with `/api/auth-flow/me` before storing it in session storage.
EVIDENCE: Session transport is code-only; no native app message integration or in-app screenshot has been verified. Build/browser checks await the requested reservation and owner approval.
FILES CHANGED: frontend/app/embed/attendance/page.jsx, frontend/app/embed/queues/page.jsx, frontend/components/webview-session-gate.jsx, frontend/components/student-queue-card.jsx, docs/web-spec.md

### WEB-08 | 2026-12-08 | STATUS: PARTIAL
ASKED: Add title/requirements create-edit UI, constraints, student preview and role-based read-only behavior.
DONE: Added title and requirements validation (3–120 title characters; at most 20 unique, nonblank 1–100 character items), reorder/remove controls, explicit quick-add suggestions, and a shared student queue-card preview that omits the Requirements section when empty. Lecturer-only accounts cannot edit.
EVIDENCE: Focused API/session tests pass 8/8 (`docs/evidence/WEB-IMPLEMENTATION/unit-tests-20261208.log`). Build, screenshots and a real lecturer 403 check were not run; build reservation and browser approval are requested.
FILES CHANGED: frontend/components/queue-manager.jsx, frontend/components/student-queue-card.jsx, frontend/lib/session.mjs, frontend/lib/session.test.mjs, frontend/app/globals.css

