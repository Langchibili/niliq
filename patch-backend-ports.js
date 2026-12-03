#!/usr/bin/env node
/*
 patch-backend-ports.js - 2026-12-02: ports (backend 1387, frontend 3014), backend work decoupled from G4-G7,
 backend completeness tasks BKD-22..BKD-29.
 Usage: node patch-backend-ports.js [path-to-create-agents.js]
 Checks first, dry-runs the patched generator before replacing the file, safe to run twice. Backup: .bak6
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const MARKER = 'BACKEND-PORTS-2026-12-02';
const target = path.resolve(process.argv[2] || 'create-agents.js');
if (!fs.existsSync(target)) { console.error('Not found: ' + target); process.exit(1); }
const raw = fs.readFileSync(target, 'utf8');
const crlf = raw.includes('\r\n');
const code = raw.replace(/\r\n/g, '\n');
const baseDir = path.dirname(target);
const ANCHOR = '/* ======================= COMMON TEXT ======================= */';

const BLOCK = String.raw`/* BACKEND-PORTS-2026-12-02 (data) */
(function () {
  const SRC = 'owner message 2026-12-02';
  const upsertDec = (id, status, text, src) => {
    const d = DECISIONS.find(x => x[0] === id);
    if (d) { d[1] = status; d[2] = text; d[3] = src; } else DECISIONS.push([id, status, text, src]);
  };
  const roleOf = slug => ROLES.find(r => r.slug === slug);
  const taskOf = id => { for (const r of ROLES) for (const s of r.sections) for (const t of s.tasks) if (t.id === id) return t; return null; };
  const addStep = (id, text) => { const t = taskOf(id); if (t && !t.steps.includes(text)) t.steps.push(text); };
  const addTaskTo = (slug, title, task) => {
    const r = roleOf(slug); if (!r || taskOf(task.id)) return;
    let sec = r.sections.find(s => s.title === title);
    if (!sec) { sec = S(title, []); r.sections.push(sec); }
    sec.tasks.push(task);
  };

  upsertDec('DEC-010', 'decided', 'Ports, reflected everywhere: backend Strapi 1387, frontend Next.js 3014, main-socket 3005, device-socket-server 3008. Real-device gates are verified on Android first, iPhone second. backend/.env must set PORT=1387 (the owner edits .env; agents never read it). Strapi CORS and both socket servers allow the origin http://localhost:3014. Sockets, apps and web call the backend on port 1387 (a phone uses the PC LAN address, or adb reverse tcp:1387 tcp:1387 over USB; never localhost on a phone).', SRC);
  upsertDec('DEC-027', 'decided', 'Backend work is decoupled from the device gates: every BKD task except BKD-01 and BKD-02 needs only G1, so agent 02 can build the complete backend now (lifecycle methods, custom controllers, services, policies, cron, bootstrap, tests) without waiting for G4 to G7. Backend evidence is API tests and logs; device verification stays in the gates that need a phone. This overrides the run-as-is-first part of DEC-002 for the backend only. Other agents keep their gates.', SRC);

  const r2 = roleOf('02-backend-builder');
  if (r2) {
    r2.sections.forEach(s => s.tasks.forEach(t => {
      if (/^BKD-/.test(t.id) && t.id !== 'BKD-01' && t.id !== 'BKD-02' && ['G4', 'G5', 'G6', 'G7'].includes(t.needs)) t.needs = 'G1';
    }));
    const order = 'Recommended work order for the backend (DEC-027): BKD-22, 03, 04, 05, 18, 28, 23, 24, 06, 07, 21, 20, 25, 26, 08, 09, 10, 11, 19, 12, 13, 14, 17, 15, 16, 27, 29. Finish a task and its tests before the next. Record each task in executed.md.';
    if (!r2.knows.includes(order)) r2.knows.push(order);
    const rule = 'MUST finish all backend work the apps depend on (lifecycle methods, custom controllers, services, routes, policies, bootstrap, cron) with tests; MUST NOT wait for G4 to G7 (DEC-027); MUST ask the owner in docs/needs-human.md before each server start, and MUST NOT read .env (variable names only).';
    if (!r2.rules.includes(rule)) r2.rules.push(rule);
  }

  const SEC = 'Backend completeness (owner priority, DEC-027)';
  addTaskTo('02-backend-builder', SEC, T('BKD-22', 'Ports, CORS, environment and the Strapi listen failure', 'G1',
    ['Set the server config to host 0.0.0.0 and the port from the PORT variable with default 1387 (DEC-010). Set CORS origins: http://localhost:3014 and the PC LAN origin of the frontend; list the .env variable NAMES in .env.example with no values. Ask the owner in docs/needs-human.md to set PORT=1387 in backend/.env himself, since you never read .env.',
     'Diagnose why the one approved production-mode start migrated on the niliq database but never listened (BKD-01 PARTIAL): read the saved start log, config/server, src/index.ts (register, bootstrap, destroy), every lifecycle, cron and service that runs at startup, and the middleware order. Quote the last 30 log lines and state the single most likely cause with evidence. Fix it in backend/ only, never in campus-backend.',
     'Ask the owner for approval, then do one production-mode start with a 90-second limit; call one public endpoint on port 1387; save output to docs/evidence/G3/backend-start.log and the response to docs/evidence/G3/backend-start.endpoint.json; stop only your own process.'],
    ['The log shows Strapi listening on 1387 and the endpoint answers (response saved); the PORT line and every CORS origin are listed in docs/api-contract.md; no secret value appears in any file.']));
  addTaskTo('02-backend-builder', SEC, T('BKD-23', 'User model extension and user lifecycle methods', 'G1',
    ['Extend the users-permissions user with: fullName, studentId, phoneNumber, accountType (student, lecturer, queueAdmin, appAdmin, universityAdmin, branchAdmin), university, branch, emailVerified, tokenVersion (revocation counter), bindingId, devicePublicKey, signature reference, status. Keep the plugin extension in the Strapi 5 way (strapi-server and register).',
     'Register lifecycle methods with strapi.db.lifecycles.subscribe (beforeCreate, afterCreate, beforeUpdate, afterUpdate, beforeDelete, afterDelete): normalise email to lower case, reject a duplicate studentId within one university, set the shared identity when a queue admin email matches a lecturer account, generate the bindingId when university, branch and studentId are all present (BKD-20), bump tokenVersion on sign-out or revoke.',
     'Do not copy the snippet pattern of creating related records after the user exists: anything that must exist together is created in one transaction (BKD-08). A failure in a lifecycle must never leave a half-built user and must be logged without secrets.'],
    ['Tests (output saved): duplicate email and duplicate studentId rejected; queue admin and lecturer with one email become one account with both roles; bindingId has the format 3-12-20240001; tokenVersion changes on revoke; a forced failure leaves zero partial rows.']));
  addTaskTo('02-backend-builder', SEC, T('BKD-24', 'OTP lifecycle, messaging service and auth controllers', 'G1',
    ['OTP content type with lifecycle: beforeCreate replaces any active OTP for the same identifier (never fails on unique), generates a 6-digit code with crypto.randomInt, stores only a hash, sets a 10-minute expiry and 3 attempts. Never log the code outside development.',
     'Messaging service (email and SMS) behind one interface; provider credentials only from environment variables; a development stub that records the message to a file the owner can open, switched off in production; sends are awaited and failures returned as errors (not fire and forget).',
     'Custom auth controllers and routes under /api/auth-flow: request-otp, verify-otp, student sign-in (student ID plus email OTP), staff sign-in (lecturer, app admin, school admin: email OTP), queue admin sign-in (email OTP plus full name), borrowed-phone sign-in (SMS OTP to the student own number, NH-004), me, sign-out (revoke). Token life 365 days carrying tokenVersion; a revoked token is rejected by a policy.',
     'The request-otp response must be identical whether or not the account exists (no account enumeration).'],
    ['Tests (output saved): wrong OTP three times locks; expired OTP rejected; second request replaces the first; same response for unknown and known identifiers; decoded token life at least 365 days; revoked token rejected; a stored OTP row contains no plain code.']));
  addTaskTo('02-backend-builder', SEC, T('BKD-25', 'Domain controllers, services and routes', 'G1',
    ['For each domain build a custom controller, service and routes file (not only the default CRUD): places (detect from coordinates, in-bounds list, search), rooms (save a walked boundary, list saved rooms, reuse), programs and courses (any admin or lecturer creates, only the app admin edits), lectures (numbered per course), enrollment (start, save step, finish with the face template, resume), subscriptions (program and courses), absence reasons, signatures, devices (register, rebind), settings (effective values per branch and university), queues and queue entries (create, join, position, Done, next, requirements).',
     'Every action takes the user from ctx.state.user, never from a body field; every list endpoint is paginated with a maximum page size; every route has an explicit policy (BKD-28).',
     'Write each route, method, role and payload into docs/api-contract.md, and keep a route inventory test that fails if a route exists that is not in the contract.'],
    ['The inventory test passes (output saved); a request with a spoofed user id in the body is ignored (test output); every list endpoint returns at most the maximum page size.']));
  addTaskTo('02-backend-builder', SEC, T('BKD-26', 'Lifecycle methods for the content types', 'G1',
    ['lecture: beforeCreate assigns the next number per course inside a transaction; afterUpdate on a lecturer change writes lecturesByLecturer and keeps the original lecturer on past lectures (BKD-12).',
     'room and place: beforeCreate sets createdBy from the signed-in user and validates the polygon (at least 3 points, no self-crossing, size within sane limits).',
     'attendance session: beforeCreate allows only one open session per lecturer and room, stores the settings snapshot and the per-session secret; afterUpdate on close emits the event.',
     'attendance record: unique per student and lecture; afterCreate writes the audit row and emits the event; peer records link to the host record.',
     'queue entry: position computed in a transaction; afterUpdate on Done calls next and emits queue events; queue: validate title and requirements on every create and update (BKD-17).',
     'settings and role changes: afterUpdate writes the audit row with who, when, level, old and new value (BKD-21).'],
    ['Tests (output saved): two parallel lecture creates get different numbers; a second open session for the same lecturer is rejected; a duplicate record is rejected; a self-crossing polygon is rejected; each audit row exists.']));
  addTaskTo('02-backend-builder', SEC, T('BKD-27', 'Bootstrap and scheduled jobs', 'G1',
    ['Bootstrap, idempotent (safe to run on every start): create the admn settings single type with the defaults of DEC-019 and DEC-020 if absent; create the roles and their permissions; create the development seed only when NODE_ENV is development.',
     'Cron tasks in config/cron-tasks: queue no-show sweep (moves an absent student to the end after the effective wait, every 15 seconds), expire old OTP rows, auto-close sessions after the effective maximum duration, delete stale pending enrollments (older than 24 hours), apply the retention deletions of NH-012.',
     'Every job logs one line per run with counts and never overlaps itself; a job error never stops the server.'],
    ['Tests (output saved): bootstrap run twice creates no duplicates; the no-show sweep moves an absent student after 0.5 minute and honours a branch override; an expired OTP and a stale enrollment are removed; a failing job does not stop the server.']));
  addTaskTo('02-backend-builder', SEC, T('BKD-28', 'Policies and middlewares', 'G1',
    ['Policies: has-role, scoped-to-institution (university admin and branch admin only within their own scope), is-lecturer-of-course, owns-record, device-signed (request signed by the bound device key), not-revoked (tokenVersion).',
     'Middlewares: rate limit on request-otp and place detection, request id on every response, one error format for the whole API with no stack traces in production, input size limits, and removal of private fields (face template, OTP hash, secrets) from every response.',
     'Apply the policies in every routes file and keep the policy table in docs/api-contract.md.'],
    ['Tests (output saved): 401 without a token, 403 for the wrong role or scope, a rate-limited request returns 429, no response ever contains a face template or an OTP hash.']));
  addTaskTo('02-backend-builder', SEC, T('BKD-29', 'End-to-end API flow test', 'G1',
    ['Write one repeatable script, run against the local backend on port 1387, that exercises the whole flow through the API only: owner creates a country, university, branch, building and room; school admin sets the policy settings; lecturer creates a program, course and lecture; student enrolls (OTP, face template, signature, courses); lecturer starts a session; student checks in under the matrix combinations; guest peer check-in; absence reason; records and print data; queue with title and requirements, join, Done, no-show; strictness toggle and audit row; revoke.',
     'Save the request and response log (with tokens and codes masked) to docs/evidence/G5/api-flow.log and a REST client collection to docs/evidence/G5/api-flow.http.',
     'List every route used in docs/api-contract.md and mark any route no flow step covers.'],
    ['The log shows every step passing with its HTTP status; any uncovered route is listed; no secret or real OTP appears in the saved files.']));

  addStep('SKT-02', 'Allow browser origins http://localhost:3014 (frontend) and the PC LAN origin; call the backend at http://localhost:1387 (DEC-010); main-socket stays 3005 and device-socket-server 3008.');
  addStep('ADM-02', 'Read the API base URL from one config file: http://<PC LAN address>:1387/api on a phone, or localhost after adb reverse tcp:1387 tcp:1387 over USB (DEC-010).');
  addStep('STU-04', 'Read the API base URL from one config file: http://<PC LAN address>:1387/api on a phone, or localhost after adb reverse tcp:1387 tcp:1387 over USB (DEC-010).');
  addStep('WEB-02', 'Make the dev and start scripts use port 3014 and call the backend at port 1387 (DEC-010).');
})();

`;

const ADDENDUM = String.raw`# Update 2026-12-02 - ports and backend priority

Decisions: DEC-010 (ports) and DEC-027 (backend decoupled from the device gates). Where this differs from earlier text, this file wins.

| Service | Port |
|---|---|
| backend (Strapi) | 1387 |
| frontend (Next.js) | 3014 |
| main-socket | 3005 |
| device-socket-server | 3008 |

The owner sets PORT=1387 in backend/.env himself. Agents never read .env.

Backend tasks BKD-03 to BKD-21 need only G1. New tasks BKD-22 to BKD-29 cover ports and CORS, the Strapi listen failure, user lifecycle methods, OTP and auth controllers, domain controllers, content-type lifecycle methods, bootstrap and cron, policies and middlewares, and an end-to-end API flow test. Work order is in the backend builder context.
`;

const count = (h, n) => h.split(n).length - 1;
if (!code.includes(MARKER) && count(code, ANCHOR) !== 1) {
  console.error('Nothing changed: anchor found ' + count(code, ANCHOR) + ' times, expected 1.'); process.exit(1);
}
let out = code;
if (code.includes(MARKER)) console.log('SKIP (already applied): backend block');
else { out = out.split(ANCHOR).join(BLOCK + ANCHOR); console.log('APPLIED: backend block'); }

const reps = [['1343', '1387'], ['Next 3000', 'Next 3014'], ['(Next.js, 3000)', '(Next.js, 3014)']];
for (const [a, b] of reps) { const n = count(out, a); if (n) { out = out.split(a).join(b); console.log('PORT: ' + a + ' -> ' + b + ' (' + n + ' places)'); } }

if (out === code) console.log('Nothing to change in create-agents.js.');
else {
  try { new vm.Script(out.replace(/^#!.*\n/, ''), { filename: 'create-agents.js' }); }
  catch (e) { console.error('Syntax error, nothing written:\n' + e.message); process.exit(1); }
  const tmp = path.join(baseDir, '.create-agents.test.js');
  fs.writeFileSync(tmp, out, 'utf8');
  try {
    const res = execFileSync(process.execPath, [tmp, baseDir, '--dry-run'], { encoding: 'utf8' });
    console.log('Dry run OK: ' + res.split('\n').filter(l => /^(Created|WARNING|Self-check)/.test(l)).join(' | '));
  } catch (e) {
    console.error('Patched generator failed its dry run, nothing written:\n' + (e.stdout || '') + (e.stderr || ''));
    fs.unlinkSync(tmp); process.exit(1);
  }
  fs.unlinkSync(tmp);
  fs.writeFileSync(target + '.bak6', raw, 'utf8');
  fs.writeFileSync(target, crlf ? out.replace(/\n/g, '\r\n') : out, 'utf8');
  console.log('create-agents.js updated. Backup: ' + path.basename(target) + '.bak6');
}
const docs = path.join(baseDir, 'docs');
fs.mkdirSync(docs, { recursive: true });
const f = path.join(docs, 'project-plan-update-2026-12-02.md');
if (fs.existsSync(f)) console.log('KEPT: ' + path.basename(f)); else { fs.writeFileSync(f, ADDENDUM, 'utf8'); console.log('CREATED: docs/' + path.basename(f)); }
console.log('\nNext: node create-agents.js --dry-run   then   node create-agents.js --force');