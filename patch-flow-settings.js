#!/usr/bin/env node
/*
 patch-flow-settings.js - applies the 2026-12-01 flow update to create-agents.js and writes the plan addendum.
 Usage: node patch-flow-settings.js [path-to-create-agents.js]
 - Checks every edit first; if any text is missing or ambiguous it changes nothing.
 - Safe to run twice (marker FLOW-UPDATE-2026-12-01).
 - Tests the patched generator with --dry-run before replacing the real file.
 - Backup: create-agents.js.bak5
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const MARKER = 'FLOW-UPDATE-2026-12-01';
const target = path.resolve(process.argv[2] || 'create-agents.js');
if (!fs.existsSync(target)) { console.error('Not found: ' + target); process.exit(1); }
const raw = fs.readFileSync(target, 'utf8');
const crlf = raw.includes('\r\n');
const code = raw.replace(/\r\n/g, '\n');
const baseDir = path.dirname(target);

/* ---------------- the block inserted into create-agents.js ---------------- */
const BLOCK = String.raw`/* FLOW-UPDATE-2026-12-01 (data) */
const FLOW_LINES = [
  '## 11b. Attendance policy settings and flow (DEC-019 to DEC-026; full text in docs/project-plan-update-2026-12-01.md)',
  '- Five settings exist at every level (admn settings, country, university, branch). The most local non-null value wins; null falls through; false and true are real values. allowAttendanceTaking (default false), allowQueueManagement (default true), takeAttendanceWithoutGeofencingVenue (default false), takeAttendanceWithoutBluetooth (default false), takeAttendanceWithoutImageRecognition (default false).',
  '- A takeAttendanceWithout... setting set to true means that check is NOT required. With all three false (default) GPS, Bluetooth and face are all required.',
  '- allowAttendanceTaking false: no session can start and students see no Take attendance area. allowQueueManagement false: no queue can be created or joined and students see no Join queues area.',
  '| Without geofence | Without Bluetooth | Without face | Checks required |',
  '|---|---|---|---|',
  '| false | false | false | GPS + Bluetooth + face (default) |',
  '| true | false | false | Bluetooth + face |',
  '| false | true | false | GPS + face |',
  '| true | true | false | face only (no proximity check) |',
  '| false | false | true | GPS + Bluetooth |',
  '| true | false | true | Bluetooth only |',
  '| false | true | true | GPS only |',
  '| true | true | true | none: login and the bound device are enough |',
  '- The server decides the required checks from the effective settings of the lecture branch, never from the client, and keeps a snapshot of the settings on each session.',
  '- Borrowed phone (peer check-in): the guest face check is ALWAYS required, whatever the settings. The phone must be online. The guest enrolled template (vector, never a photo) is downloaded into memory, matched on the phone, the result is synced, and the template is wiped.',
  '- Strictness: a university admin or branch admin can switch the three checks and allowAttendanceTaking for their own scope from niliqadmin (for example during exams). Every change is audit-logged; it applies to sessions started afterwards (NH-022).',
  '- Device binding: each student with a student ID is bound to one device. Binding id = universityId-branchId-studentId (hyphens). It is a label, not proof of the phone: the app also creates a key pair in secure storage and the server accepts check-ins only when signed with that key.',
  '- Onboarding ALWAYS captures the face template (stored encrypted on the phone and on the server, no photo kept) and ALWAYS uses location to detect the campus, even when the face or geofence check is switched off. Admins can geofence places even when the geofence check is off.',
  '- Face stack, all on the phone: MediaPipe or BlazeFace detection, MobileFaceNet identity, minimum similarity 85 percent (floor). Only results (pass or fail, score, model version) go to the server.',
  ''
];

(function () {
  const upsertDec = (id, status, text, src) => {
    const d = DECISIONS.find(x => x[0] === id);
    if (d) { d[1] = status; d[2] = text; d[3] = src; } else DECISIONS.push([id, status, text, src]);
  };
  const roleOf = slug => ROLES.find(r => r.slug === slug);
  const taskOf = id => { for (const r of ROLES) for (const s of r.sections) for (const t of s.tasks) if (t.id === id) return t; return null; };
  const setStep = (id, prefix, text) => { const t = taskOf(id); if (!t) return; const i = t.steps.findIndex(x => x.startsWith(prefix)); if (i >= 0) t.steps[i] = text; else if (!t.steps.includes(text)) t.steps.push(text); };
  const addStep = (id, text) => { const t = taskOf(id); if (t && !t.steps.includes(text)) t.steps.push(text); };
  const addDone = (id, text) => { const t = taskOf(id); if (t && !t.done.includes(text)) t.done.push(text); };
  const setRule = (slug, prefix, text) => { const r = roleOf(slug); if (!r) return; const i = r.rules.findIndex(x => x.startsWith(prefix)); if (i >= 0) r.rules[i] = text; else r.rules.push(text); };
  const setKnows = (slug, prefix, text) => { const r = roleOf(slug); if (!r) return; const i = r.knows.findIndex(x => x.startsWith(prefix)); if (i >= 0) r.knows[i] = text; else r.knows.push(text); };
  const addTaskTo = (slug, sectionTitle, task) => {
    const r = roleOf(slug); if (!r || taskOf(task.id)) return;
    let sec = r.sections.find(s => s.title === sectionTitle);
    if (!sec) { sec = S(sectionTitle, []); r.sections.push(sec); }
    sec.tasks.push(task);
  };
  const setOpen = (id, rec) => { const o = OPEN.find(x => x[0] === id); if (o) o[2] = rec; };
  const SRC = 'owner message 2026-12-01';

  upsertDec('DEC-003', 'decided', 'A student is present only when every attendance check that is switched on for the school passes (DEC-021); by default all three: GPS, Bluetooth and face. Face matching runs on the phone (DEC-025). Only the face template (vector) is stored, never the selfie. Minimum similarity 85 percent.', 'project plan sections 9, 15; ' + SRC);
  upsertDec('DEC-017', 'decided', 'The student app, once the student is signed in and onboarded, has at most two areas: Take attendance (shown only when allowAttendanceTaking is true) and Join queues (shown only when allowQueueManagement is true). If neither is allowed a plain message is shown. Own records, missed lectures and absence reasons live inside Take attendance.', SRC);
  upsertDec('DEC-018', 'decided', 'The admin app (niliqadmin) has three audiences: lecturers (take attendance, geofence rooms), owners (onboard a school by drawing bounds) and school admins (university admin or branch admin: strictness toggles, DEC-022). Queues are managed on the web frontend only (DEC-015).', SRC);
  upsertDec('DEC-019', 'decided', 'Settings at every level (admn settings, country, university, branch): allowAttendanceTaking (default false) and allowQueueManagement (default true). Lower levels are nullable: null falls through, false and true are real overrides. allowAttendanceTaking false means no session can start and students see no Take attendance area; allowQueueManagement false means no queue can be created or joined. A separate city level is not added (NH-017).', SRC);
  upsertDec('DEC-020', 'decided', 'Three more settings at every level, default false: takeAttendanceWithoutGeofencingVenue, takeAttendanceWithoutBluetooth, takeAttendanceWithoutImageRecognition. Value true means that check is NOT required; false means required (NH-018). Spelling corrected from the owner message (Attendence to Attendance).', SRC);
  upsertDec('DEC-021', 'decided', 'Required checks = the checks whose takeAttendanceWithout setting is false. A check-in passes only if every required check passes. If none is required, an authenticated student on the bound device is enough. The server decides from the effective settings of the lecture branch; the client is never trusted for this. A session keeps a snapshot of the settings it started with. Table of the 8 combinations is in context section 11b.', SRC);
  upsertDec('DEC-022', 'decided', 'University admins and branch admins can toggle allowAttendanceTaking and the three takeAttendanceWithout settings for their own university or branch from niliqadmin, for example during exams. An app admin can do it anywhere. Every change is audit-logged (who, when, old, new). Changes apply to sessions started afterwards (NH-022, assumption). This answers NH-003: university admin and branch admin roles exist.', SRC);
  upsertDec('DEC-023', 'decided', 'Each student with a student ID is bound to one device. Binding id = universityId-branchId-studentId joined with hyphens (example 3-12-20240001). It is a label, not proof of the phone, so the app also creates a key pair in secure storage and the server stores the public key; check-ins must be signed with it (assumption). Rebind only by an audited admin action (NH-019).', SRC);
  upsertDec('DEC-024', 'decided', 'Whatever the institution settings: onboarding always captures the face template (stored encrypted on the phone and on the server, no photo kept) because borrowed-phone check-in always needs it and recognition can be switched on later; onboarding always uses location to detect the campus; admins can always draw geofences. The image hash or signature means the MobileFaceNet embedding vector, because a cryptographic hash cannot be used to match faces.', SRC);
  upsertDec('DEC-025', 'decided', 'Face stack runs on the phone only: MediaPipe face detection (BlazeFace based) or BlazeFace finds the face, blink liveness from face landmarks, MobileFaceNet (TFLite) creates and compares the vector. Minimum similarity is 85 percent and the setting cannot go below it (NH-020). The phone sends only the result (pass or fail, score, model version, session id) signed with the device key; the server stores and synchronises it. Each library must be proven on Expo SDK 58 as a local Expo module (DEC-013).', SRC);
  upsertDec('DEC-026', 'decided', 'Borrowed-phone (peer) check-in: the guest face check is always required, whatever the settings. The host phone must be online, downloads the guest enrolled template (vector, never a photo) into memory, matches locally, syncs the result, then wipes the template (NH-021). No roster of other students is cached, so NH-011 is answered. Own-phone check-in may queue its signed result offline and sync later.', SRC);

  OPEN.push(
    ['NH-017', 'You wrote country, university, branch or city. A city is not a separate level in the plan; a branch sits in a town.', 'Do not add a town or city level; the four levels stay admn settings, country, university, branch.', 'BKD-18'],
    ['NH-018', 'Your note said that if takeAttendanceWithoutBluetooth is true then Bluetooth must be used, but your flow paragraph said disallowed means skipped. I followed the flow paragraph: true means the check is NOT required.', 'Confirm. If you meant the opposite, say so before BKD-18 starts.', 'BKD-18, BKD-19'],
    ['NH-019', 'The binding id contains the branch id and university id. What happens when a student changes branch or university, or loses the phone?', 'Admin-approved rebind with an audit entry; the binding id is regenerated on transfer.', 'BKD-20, STU-04'],
    ['NH-020', 'The 85 percent minimum similarity may reject real students (poor light, glasses, cheap cameras) depending on the similarity metric; 85 percent is not a standard measure.', 'NAT-02 measures false accepts and false rejects on real faces; you decide with the numbers. No lowering below 85 without your verdict.', 'NAT-02, NAT-05'],
    ['NH-021', 'You wrote that the guest image is downloaded to the borrowed phone. Putting another student photo on a phone is a serious privacy risk.', 'Download only the enrolled template (vector), never the photo.', 'NAT-08, STU-06'],
    ['NH-022', 'When an admin changes a check (for example exam mode), does it apply to a session already open, or only to sessions started afterwards?', 'Only sessions started afterwards; the lecturer can end the open session and start a new one.', 'BKD-21, BKD-19'],
    ['NH-023', 'With all three checks off, attendance is only login plus the bound device. With only face on, a student can check in from anywhere. The admin should know the risk.', 'Allow it, show a plain warning to the admin when switching a check off, and record it in the audit log.', 'ADM-09, BKD-19'],
    ['NH-024', 'Face matching runs on the phone, so the server trusts a result computed by the app. A modified app could send a fake pass.', 'Sign results with the device key now; add Android Play Integrity attestation as a hardening step before the pilot.', 'SEC-07, BKD-19']
  );
  setOpen('NH-003', 'ANSWERED by DEC-022: university admin and branch admin roles exist, scoped to their own university or branch.');
  setOpen('NH-011', 'ANSWERED by DEC-026: no roster of other students is cached on any phone.');

  addTaskTo('02-backend-builder', 'Foundation (wave 3)', T('BKD-18', 'Policy settings and the cascade', 'G4',
    ['After BKD-05 add five settings to every level (admn settings, country, university, branch): allowAttendanceTaking (default false), allowQueueManagement (default true), takeAttendanceWithoutGeofencingVenue (default false), takeAttendanceWithoutBluetooth (default false), takeAttendanceWithoutImageRecognition (default false). At country, university and branch they are nullable: null falls through, false and true are real overrides.',
     'Extend the resolver and the effective-settings endpoints to return each value plus the level it came from.',
     'Add a floor: the face similarity threshold cannot be saved below 85 percent; return a clear error.',
     'Document the names and meaning in docs/api-contract.md. True on a takeAttendanceWithout setting means that check is NOT required.'],
    ['Tests (output saved), at least 12 cases: the five defaults; country true over platform false; branch false over university true (false is kept); null falls through at each level; each of the three without-settings resolves from the right level; threshold 84 rejected, 85 accepted.', 'docs/api-contract.md lists the five settings.']));
  addTaskTo('02-backend-builder', 'Foundation (wave 3)', T('BKD-20', 'Device binding id and rebind', 'G5',
    ['Bind each student account with a student ID to one device. Binding id = universityId-branchId-studentId joined with hyphens (example 3-12-20240001), generated by the backend.',
     'The binding id is a label, not proof of the phone. At first sign-in the app creates a key pair in secure storage; the server stores the public key with the binding id and later accepts check-ins only when signed with that key.',
     'Rebind (new phone, lost phone) only through an admin action with an audit log row; on a branch or university transfer the binding id is regenerated (NH-019).'],
    ['Tests (output saved): binding id format; a check-in signed with another key is rejected; rebind without an admin role gets 403; the audit rows exist.']));
  addTaskTo('02-backend-builder', 'Foundation (wave 3)', T('BKD-21', 'Strictness toggles and audit', 'G5',
    ['Define the university admin and branch admin roles with explicit policies (answers NH-003, DEC-022).',
     'Endpoints for a university admin or branch admin to set allowAttendanceTaking and the three takeAttendanceWithout settings for their own university or branch only (scope check); an app admin may do it anywhere.',
     'Every change writes an audit log row: who, when, level, old value, new value. Emit settings:changed through the socket service.',
     'Changes affect sessions started after the change (NH-022).'],
    ['Tests (output saved): a branch admin changing another branch gets 403; a lecturer gets 403; the audit row exists; a session started before the change keeps its snapshot.']));
  addTaskTo('02-backend-builder', 'Attendance (wave 3)', T('BKD-19', 'Policy-driven check-in verification', 'G6',
    ['Compute the required checks for each check-in from the effective settings of the lecture branch, never from the client: GPS unless takeAttendanceWithoutGeofencingVenue is true; Bluetooth unless takeAttendanceWithoutBluetooth is true; face unless takeAttendanceWithoutImageRecognition is true.',
     'Reject every session start and check-in when allowAttendanceTaking is false at the effective level.',
     'A check-in passes only if every required check passed. If none is required, a request signed by the bound device of an authenticated student is enough.',
     'Borrowed-phone guest check-in: the face check is ALWAYS required, whatever the settings; the host phone must satisfy its own required checks; re-verify the required proximity checks at the guest selfie time.',
     'Store a snapshot of the effective settings on each session, and with each record which checks were required and which passed.',
     'Accept a face result only with a score at or above the effective threshold (never below 85 percent), plus model version, session id and binding id (NH-024).'],
    ['Matrix test (output saved): all 8 combinations of the three without-settings, each with all required checks passing (accepted) and with one required check failing (rejected with its own error code); allowAttendanceTaking false rejects; a guest check-in without a face result is rejected in every combination.']));
  addTaskTo('05-admin-app-builder', 'Geofencing and attendance', T('ADM-09', 'School admin strictness screen', 'G5',
    ['Add a third audience to niliqadmin: school admins (university admin or branch admin). After email OTP they see one screen with switches for allow attendance taking and for the three checks (geofence, Bluetooth, facial recognition) for their own university or branch, each showing the effective value and the level it comes from.',
     'Show a plain warning before a check is switched off (for example: students will no longer be checked by location) and a note that the change applies to sessions started afterwards (NH-022, NH-023).'],
    ['Screenshots on the physical phone: the switches, the warning, and a changed value; the backend shows the audit row (query output saved).']));
  addTaskTo('06-student-app-builder', 'Attendance', T('STU-12', 'Policy-aware home screen and checks', 'G5',
    ['After sign-in and onboarding fetch the effective settings of the student branch. Show Take attendance only if allowAttendanceTaking is true and Join queues only if allowQueueManagement is true.',
     'If neither is allowed show one plain message that this school has not switched on attendance or queues yet.',
     'During a check-in run only the checks the settings require: proximity checks first, then face. Cache the settings but refresh them when a session starts.'],
    ['Screenshots of 4 combinations on the phone: both, only attendance, only queues, neither.']));
  addTaskTo('04-native-attendance', 'Modules (wave 3)', T('NAT-08', 'Guest template download and local match', 'G6',
    ['Online-only guest flow: the host phone downloads the guest enrolled template (vector, never a photo), keeps it in memory only, runs the match locally, sends the signed result, then wipes the memory (DEC-026, NH-021).',
     'When the phone is offline refuse the guest check-in with a clear message.'],
    ['Log showing download, local match, result sync and memory cleared; an offline attempt is refused.']));
  addTaskTo('08-qa', 'Plan and execution', T('QA-07', 'Policy matrix tests', 'G7',
    ['With allowAttendanceTaking true, run the 8-combination matrix of BKD-19 on two phones with a real lecturer session; also test allowAttendanceTaking false and allowQueueManagement false.',
     'Test the borrowed-phone guest in every combination: the face check is always required.',
     'Test the strictness switches by a branch admin, by a university admin, and by the wrong admin.'],
    ['Table of scenario, result and evidence path, with phone models.']));
  addTaskTo('09-security-reviewer', 'Reviews', T('SEC-07', 'Trust review of on-device face results', 'G7',
    ['Review how the server trusts a face result computed on the phone: signature with the device key, score floor, model version, session id, replay protection; assess Android Play Integrity attestation and report the residual risk (NH-024).',
     'Check that no photo leaves the phone, that a downloaded guest template exists only in memory and is wiped, and that an all-checks-off setting is shown to the admin as a risk (NH-023).'],
    ['Findings in docs/security-findings.md with severity; the attestation recommendation sent to the owner.']));

  setStep('BKD-05', 'Include queue no-show wait', 'Include queue no-show wait 0.5 min, BLE rotation interval, face threshold (minimum 85 percent), face retry limit, peer cap, and the five policy settings of BKD-18.');
  addDone('BKD-05', 'false overrides are kept at every level (covered again by BKD-18).');
  addStep('BKD-09', 'Detection and geofence endpoints work whether or not the geofence check is switched off (DEC-024).');
  addStep('BKD-10', 'Generate Bluetooth tokens only when Bluetooth is required; the session still opens when it is not.');
  setStep('BKD-11', 'Server verifies:', 'Server verifies, per BKD-19: session open, allowAttendanceTaking true, student subscribed, one record per student per lecture, request signed by the bound device key, then ONLY the checks the effective settings require (GPS inside the margin and mock-location flag false; valid Bluetooth token; face result at or above the threshold).');
  setStep('BKD-11', 'Peer check-in:', 'Peer check-in: the host phone must have passed its own required checks; the guest face check is always required; cap per phone per session from settings; re-verify the required proximity checks at the guest selfie time.');
  setStep('NAT-02', 'Run detection', 'Run face detection with MediaPipe (BlazeFace based) or BlazeFace, blink liveness from face landmarks, and vector creation with MobileFaceNet (TFLite) on a phone; prove each library on Expo SDK 58 as a local Expo module (DEC-013, DEC-025).');
  addStep('NAT-02', 'Measure on the volunteer data whether the 85 percent minimum similarity gives an acceptable false accept and false reject rate; report both numbers and the similarity metric used (NH-020).');
  addDone('NAT-02', 'The table states the similarity metric and the false accept and false reject counts at 85 percent.');
  setStep('NAT-05', 'Detect, liveness', 'Detect (MediaPipe or BlazeFace), liveness, vector (MobileFaceNet), and compare with the effective threshold, never below 85 percent, and the retry limit from settings; everything runs on the phone.');
  setStep('NAT-06', 'Encrypt the roster cache', 'Store the own face template locally, encrypted with a key in secure storage. No roster of other students is cached (DEC-026).');
  addStep('ADM-04', 'Geofence drawing works at every level even when the geofence check is switched off for that place (DEC-024).');
  addStep('ADM-05', 'If the effective settings do not require Bluetooth, do not advertise and say so on screen; if attendance taking is not allowed for this branch, refuse to start and explain.');
  addStep('STU-03', 'Face capture, template creation (stored encrypted on the phone and on the server) and campus location detection ALWAYS happen at onboarding, whatever the institution settings; no photo is kept (DEC-024).');
  setStep('STU-04', 'Student ID plus email OTP', 'Student ID plus email OTP; bind the account to this device with the binding id universityId-branchId-studentId and a device key pair (DEC-023, BKD-20).');
  setStep('STU-05', 'Receive the start notification', 'Receive the start notification; run only the checks the effective settings require: GPS in the boundary, Bluetooth token, then liveness plus an on-device face match of at least 85 percent; send the signed result to the backend; with no check required confirm and send.');
  setStep('STU-06', 'Host taps Check in a classmate', 'Host taps Check in a classmate; the phone must be online; the guest enters the student ID; the guest enrolled template (vector, never a photo) is downloaded into memory; the match runs locally and the face check is ALWAYS required, whatever the settings; re-verify the proximity checks the settings require at selfie time; show the cap; sync the result; wipe the template.');
  const t9 = taskOf('STU-09');
  if (t9) {
    t9.title = 'Own-phone offline check-in log sync';
    t9.steps = ['Own-phone check-in whose required checks can run on the phone works offline: queue the signed result on the device and sync when online.', 'Guest check-in on another phone always needs internet (DEC-026); show a clear message when offline.'];
    t9.done = ['Airplane-mode test log and the synced record; an offline guest attempt is refused (screenshot).'];
  }
  addStep('WEB-06', 'The settings editor lists the five policy settings with the effective value and the level it comes from; a university or branch admin sees and edits only their own scope.');

  setRule('06-student-app-builder', 'MUST keep the signed-in home screen', 'MUST show Take attendance only when allowAttendanceTaking is true and Join queues only when allowQueueManagement is true; never a third home item (DEC-017, DEC-019).');
  setRule('05-admin-app-builder', 'MUST keep niliqadmin to', 'MUST keep niliqadmin to three audiences only: lecturers (take attendance, geofence rooms), owners (onboard a school by drawing bounds) and school admins (strictness switches); no queue screens (DEC-018, DEC-022).');
  setRule('04-native-attendance', 'MUST run detection', 'MUST run detection, liveness and matching on the phone only (MediaPipe or BlazeFace plus MobileFaceNet); the server receives results, never photos (DEC-025).');
  setRule('02-backend-builder', 'MUST decide required checks', 'MUST decide the required checks on the server from the effective settings, never from the client; MUST reject a face result below 85 percent; MUST NOT allow a threshold below 85 (DEC-019 to DEC-025).');
  setKnows('04-native-attendance', 'Face detection and liveness', 'Face detection with MediaPipe (BlazeFace based) or BlazeFace, liveness from face landmarks, identity vector from MobileFaceNet (TFLite), all on the phone (DEC-025).');
  setKnows('04-native-attendance', 'The plan says about 80%', 'The minimum similarity is 85 percent, a floor (DEC-025, NH-020).');

  const gate = id => GATES.find(g => g.id === id);
  const g5 = gate('G5'); if (g5 && !g5.meaning.includes('BKD-18')) g5.meaning += ' The five policy settings resolve correctly (at least 12 cases, BKD-18); the binding id and the strictness API pass their tests (BKD-20, BKD-21).';
  const g6 = gate('G6'); if (g6 && !g6.meaning.includes('switched off')) g6.meaning += ' Campus detection works during onboarding even when the geofence check is switched off.';
  const g7 = gate('G7'); if (g7) g7.meaning = 'Lecturer phone starts a session; the student phone passes every check the settings require; the 8-combination matrix of BKD-19 passes; each required check failing alone is rejected; the borrowed-phone guest face check is always enforced; a Bluetooth token older than 2 rotation intervals is rejected when Bluetooth is required; the first tuning round at the 85 percent floor is logged.';
  const g8 = gate('G8'); if (g8) g8.meaning = g8.meaning.replace('offline roster check-in syncs after reconnect', 'own-phone offline check-in syncs after reconnect and guest check-in is refused offline');
  const g10 = gate('G10'); if (g10 && !g10.meaning.includes('allowQueueManagement')) g10.meaning += ' With allowQueueManagement false no queue can be created or joined.';
})();

`;

/* ---------------- simple find/replace edits for the root context ---------------- */
const EDITS = [
  ['Root section 1: presence rule',
   'a student is present only if GPS (on campus), Bluetooth (lecturer signal, room) and face (identity) all pass.',
   'a student is present only if every check switched on for the school passes (by default all three: GPS on campus, Bluetooth lecturer signal in the room, face identity; see section 11b).'],
  ['Root section 4: required checks',
   '- MUST require all three checks (GPS, Bluetooth, face) inside an open session; a single failing check rejects.',
   '- MUST require every check that the effective settings switch on (GPS, Bluetooth, face; all three by default) inside an open session, decided by the server; a failing required check rejects (section 11b).'],
  ['Root section 4: threshold',
   '- Face similarity threshold starts at 80% (range 75-85%); retry limit default 3 (NH-014); both are settings.',
   '- Face similarity threshold: minimum 85% (floor, cannot be set lower; NH-020); retry limit default 3 (NH-014); both are settings.'],
  ['Root section 6: student flow',
   "- Student: notification, GPS in boundary,",
   "- Student (checks that the settings switch on, section 11b): notification, GPS in boundary,"],
  ['Root: insert section 11b',
   "'## 12. Waves and gates',",
   "FLOW_LINES,\n    '## 12. Waves and gates',"]
];
const ANCHOR = '/* ======================= COMMON TEXT ======================= */';

/* ---------------- plan addendum ---------------- */
const ADDENDUM = String.raw`# Project plan update - 2026-12-01 (attendance policy settings and flow)

This update changes the project plan. Where it differs from the plan, THIS FILE WINS. Decisions: DEC-003, DEC-017 to DEC-026 (context.md). Open questions: NH-017 to NH-024.

## Plan sections affected
| Plan section | Change |
|---|---|
| 2 Scope | Attendance checks are configurable per country, university and branch. Queue and attendance can each be switched off per place. |
| 3 Users, roles and apps | niliqadmin has three audiences: lecturers, owners, and school admins (university admin or branch admin). niliqstudent shows Take attendance and Join queues only when allowed. |
| 6 Geofencing | Admins can geofence even when the geofence check is switched off. Campus detection at onboarding always uses location. |
| 7 Enrollment | Face capture and the face template are ALWAYS done at onboarding, even if recognition is off for the school. No photo is kept. |
| 8 Authentication | Each student with a student ID is bound to one device: binding id universityId-branchId-studentId plus a device key pair. |
| 9 Attendance flow | Required checks depend on the settings (below). Minimum face similarity is 85 percent. Face matching is MediaPipe or BlazeFace plus MobileFaceNet, on the phone. |
| 10 Peer check-in | The guest face check is always required. The phone must be online. The guest template (vector, never a photo) is downloaded into memory, matched locally, result synced, template wiped. The offline roster of other students is dropped. |
| 14 Settings hierarchy | Five new settings (below). |
| 15 Security | New controls: server-decided checks, device key signature, audit log of strictness changes. New risks: all-checks-off, results computed on the phone (NH-023, NH-024). |
| 17 Open questions | NH-017 to NH-024 added. NH-003 (university and branch admin roles) and NH-011 (roster caching) are answered. |

## Settings (every level: admn settings, country, university, branch)
| Setting | Default | Meaning |
|---|---|---|
| allowAttendanceTaking | false | Students and lecturers of this place can take attendance. False: no session can start; no Take attendance area. |
| allowQueueManagement | true | Queues can be created and joined here. False: no queue can be created or joined; no Join queues area. |
| takeAttendanceWithoutGeofencingVenue | false | True: the GPS or geofence check is NOT required. |
| takeAttendanceWithoutBluetooth | false | True: the Bluetooth check is NOT required. |
| takeAttendanceWithoutImageRecognition | false | True: the face check is NOT required. |

Most local non-null value wins. null falls through; false and true are real values. The face threshold setting cannot go below 85 percent.

## Which checks are required (allowAttendanceTaking must be true)
| Without geofence | Without Bluetooth | Without face | Checks required |
|---|---|---|---|
| false | false | false | GPS + Bluetooth + face (default) |
| true | false | false | Bluetooth + face |
| false | true | false | GPS + face |
| true | true | false | face only |
| false | false | true | GPS + Bluetooth |
| true | false | true | Bluetooth only |
| false | true | true | GPS only |
| true | true | true | none: login and the bound device are enough |

Rules: all required checks must pass. The server decides the required checks from the effective settings of the lecture branch. A session keeps a snapshot of the settings it started with. A guest on a borrowed phone always needs the face check, and the host phone must satisfy its own required checks.

## Strictness toggles
A university admin or branch admin can change allowAttendanceTaking and the three takeAttendanceWithout settings for their own scope in niliqadmin (for example during exams). An app admin can do it anywhere. Every change is audit-logged and applies to sessions started afterwards.

## Student flow (own phone)
1. Sign in with student ID and email OTP on the bound device.
2. Home shows Take attendance and/or Join queues, only as allowed.
3. Take attendance: the lecturer session notification arrives; the phone runs the required proximity checks (GPS, Bluetooth) and then, if required, liveness and the on-device face match (85 percent or more); the signed result is sent to the server.
4. If no check is required, the signed confirmation alone is sent.

## Student flow (borrowed phone)
1. The host student is signed in and has passed the checks the settings require.
2. Host taps Check in a classmate. The phone must be online.
3. The guest enters the student ID. The guest enrolled template is downloaded into memory.
4. The guest does liveness and the match runs on the phone. The face check is mandatory, whatever the settings.
5. The required proximity checks are re-verified at selfie time; the result is synced; the template is wiped.

## Onboarding (always, whatever the settings)
Location detects the campus; student ID; email OTP; face capture builds the MobileFaceNet template, stored encrypted on the phone and on the server (no photo kept); signature; program and courses; device binding.
`;

/* ---------------- run ---------------- */
const count = (hay, needle) => hay.split(needle).length - 1;
const problems = [];
const plan = [];
const blockDone = code.includes(MARKER);
if (!blockDone && count(code, ANCHOR) !== 1) problems.push('Block anchor (COMMON TEXT comment) found ' + count(code, ANCHOR) + ' times, expected 1');
for (const [name, find, rep] of EDITS) {
  if (count(code, rep) >= 1 && count(code, find) === 0) { console.log('SKIP (already applied): ' + name); continue; }
  const n = count(code, find);
  if (n === 1) plan.push([name, find, rep]);
  else problems.push(name + ': text found ' + n + ' times, expected 1');
}
if (problems.length) { console.error('Nothing was changed. Problems:\n- ' + problems.join('\n- ')); process.exit(1); }

let out = code;
for (const [name, find, rep] of plan) { out = out.split(find).join(rep); console.log('APPLIED: ' + name); }
if (blockDone) console.log('SKIP (already applied): policy block');
else { out = out.split(ANCHOR).join(BLOCK + ANCHOR); console.log('APPLIED: policy block (decisions, tasks, gates, open items)'); }

if (out === code) { console.log('Nothing to change in create-agents.js.'); }
else {
  try { new vm.Script(out.replace(/^#!.*\n/, ''), { filename: 'create-agents.js' }); }
  catch (e) { console.error('Syntax error, nothing written:\n' + e.message); process.exit(1); }
  const tmp = path.join(baseDir, '.create-agents.test.js');
  fs.writeFileSync(tmp, out, 'utf8');
  try {
    const res = execFileSync(process.execPath, [tmp, baseDir, '--dry-run'], { encoding: 'utf8' });
    console.log('Dry run of the patched generator OK: ' + res.split('\n').filter(l => /^(Created|WARNING|Self-check)/.test(l)).join(' | '));
  } catch (e) {
    console.error('The patched generator failed its dry run, nothing was written:\n' + (e.stdout || '') + (e.stderr || ''));
    fs.unlinkSync(tmp);
    process.exit(1);
  }
  fs.unlinkSync(tmp);
  fs.writeFileSync(target + '.bak5', raw, 'utf8');
  fs.writeFileSync(target, crlf ? out.replace(/\n/g, '\r\n') : out, 'utf8');
  console.log('create-agents.js updated. Backup: ' + path.basename(target) + '.bak5');
}

/* plan addendum (new file, never overwritten) and pointer line */
const docs = path.join(baseDir, 'docs');
fs.mkdirSync(docs, { recursive: true });
const addFile = path.join(docs, 'project-plan-update-2026-12-01.md');
if (fs.existsSync(addFile)) console.log('KEPT: docs/project-plan-update-2026-12-01.md already exists');
else { fs.writeFileSync(addFile, ADDENDUM, 'utf8'); console.log('CREATED: docs/project-plan-update-2026-12-01.md'); }
const planFile = path.join(docs, 'project-plan.md');
if (fs.existsSync(planFile)) {
  const p = fs.readFileSync(planFile, 'utf8');
  if (!p.includes('project-plan-update-2026-12-01')) {
    fs.appendFileSync(planFile, '\n\n> UPDATE 2026-12-01: attendance policy settings and flow changed. Read docs/project-plan-update-2026-12-01.md; where it differs from this plan, the update wins.\n');
    console.log('APPENDED pointer line to docs/project-plan.md');
  }
}
console.log('\nNext: node create-agents.js --dry-run   then   node create-agents.js --force');