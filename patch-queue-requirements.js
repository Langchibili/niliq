#!/usr/bin/env node
/*
 patch-queue-requirements.js - adds queue title + requirements, the student two-area home and the
 admin two-audience rule to create-agents.js.
 Usage: node patch-queue-requirements.js [path-to-create-agents.js]
 Checks every edit first; if any text is missing or ambiguous it changes nothing. Safe to run twice.
 Saves a backup as create-agents.js.bak4 and syntax-checks before writing.
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const target = path.resolve(process.argv[2] || 'create-agents.js');
if (!fs.existsSync(target)) { console.error('Not found: ' + target); process.exit(1); }
const raw = fs.readFileSync(target, 'utf8');
const crlf = raw.includes('\r\n');
const code = raw.replace(/\r\n/g, '\n');

const EDITS = [
  ['DEC-016 to DEC-018 added',
`']
];

const OPEN = [`,
`'],
  ['DEC-016', 'decided', 'Every queue has a required title (example: Registration for first years) and an optional list of requirements that the queue admin adds, edits and removes: short items a student must have to join and be served, such as NRC or result slip. A queue shows a Requirements section only when at least one requirement is listed; with none listed nothing is shown (no heading, no empty message). Requirements are informational: no upload and no verification. Initial limits: at most 20 items, 1-100 characters each, title 3-120 characters (generator assumption, see NH-016).', 'owner message 2026-11-30'],
  ['DEC-017', 'decided', 'The student app, once the student is signed in and onboarded, has exactly two areas: Take attendance and Join queues. Own attendance records, missed lectures and absence reasons live inside the Take attendance area, not as a third home item.', 'owner message 2026-11-30'],
  ['DEC-018', 'decided', 'The admin app (niliqadmin) has exactly two audiences: lecturers, who take attendance and may geofence rooms, and owners (the app owner or a member of the owner team), who onboard a school by drawing the bounds of countries, towns, universities, branches, buildings and rooms. Queues are managed on the web frontend only (DEC-015).', 'owner message 2026-11-30']
];

const OPEN = [`],

  ['NH-016 added',
`'ORC-06']
];

const GATES = [`,
`'ORC-06'],
  ['NH-016', 'Queue requirements: are they informational only (listed text), or must the queue admin tick each requirement off per student before pressing Done? What limits apply (20 items, 100 characters each, title 3-120)?', 'Informational only for now; the admin checks documents by eye. Keep the limits as set. A tick-off step can be a later change request.', 'BKD-17, WEB-08, STU-10']
];

const GATES = [`],

  ['Root context: queue rule',
`- Queue no-show wait default 0.5 min in "admn settings", overridable at country, university, branch.'`,
`- Queue no-show wait default 0.5 min in "admn settings", overridable at country, university, branch.',
    '- Queue: required title; optional requirements list added by the queue admin on the web frontend; students see a Requirements section only if the list is not empty (DEC-016).'`],

  ['Root context: data model',
`queue (branch, date, name, no-show wait), queue entry,`,
`queue (title, branch or campus, date, no-show wait, requirements list of text items), queue entry,`],

  ['Root context: app scope',
`- Native apps reach the main socket only through the device-socket server; the web app connects to the main socket directly.'`,
`- Native apps reach the main socket only through the device-socket server; the web app connects to the main socket directly.',
    '- App scope: niliqstudent has two areas after sign-in and onboarding (Take attendance, Join queues). niliqadmin serves lecturers (attendance) and owners (onboard schools by drawing bounds). Queues are run on the web frontend (DEC-015, DEC-017, DEC-018).'`],

  ['Backend rule: queue content',
`'MUST write an OTP expiry of 10 minutes and a limit of 3 attempts; MUST hash OTPs.'`,
`'MUST write an OTP expiry of 10 minutes and a limit of 3 attempts; MUST hash OTPs.', 'MUST give every queue a required title and an optional requirements list; MUST return an empty list when none exist (DEC-016).'`],

  ['BKD-17 added',
`['Events appear in the main-socket log in a test (log saved).'])`,
`['Events appear in the main-socket log in a test (log saved).']),
        T('BKD-17', 'Queue title and requirements', 'G5',
          ['Extend the queue content type: title (required string, 3-120 characters, trimmed) and a repeatable requirements component (text 1-100 characters, order number), at most 20 items, no blank or duplicate items. If BKD-14 is already DONE add these as a schema change and record it in executed.md.', 'Create and update endpoints accept title and requirements; only the queue admin of that branch or an app admin may change them (explicit policy, not public). Students read them through the queue endpoints; return an empty list when none exist so clients show nothing.', 'Include title and requirements in the queue payload and emit queue:updated when requirements change; send the payload change to agents/03-sockets-builder/requested.md.', 'Document the fields and routes in docs/api-contract.md.'],
          ['Tests (output saved): create with 3 requirements returns them in order; create with none returns an empty list; blank title, 21 items, a 101-character item and duplicate items are rejected; a lecturer-only account and a student get 403 on edit.', 'docs/api-contract.md lists the new fields and routes.'])`],

  ['Student rule: two areas',
`'MUST show a consent screen before the face capture.'`,
`'MUST show a consent screen before the face capture.', 'MUST keep the signed-in home screen to exactly two items, Take attendance and Join queues (DEC-017).', 'MUST show a queue Requirements section only when the queue has at least one requirement; with none show nothing (DEC-016).'`],

  ['STU-10 steps',
`['List the queues of the branch; join; show position and up-next notification.'],`,
`['List the queues of the branch, each with its title; join; show position and up-next notification.', 'On a queue that has requirements show a Requirements section listing them before the student joins; on a queue with none show nothing (no heading, no empty text).'],`],

  ['STU-10 done and STU-11 added',
`['Screenshot of a join and an up-next notice.'])`,
`['Screenshots of a queue with 3 requirements (section shown), a queue with none (no section), a join, and an up-next notice.']),
        T('STU-11', 'Home screen with two areas', 'G5',
          ['After sign-in and onboarding the home screen shows exactly two items: Take attendance and Join queues.', 'An account that is not onboarded goes to Set up attendance profile instead of the home screen.', 'Own records, missed lectures and absence reasons open from inside Take attendance; there is no third home item.'],
          ['Screenshot of the home screen with two items; a search of the niliqstudent navigation finds no third top-level item (output saved).'])`],

  ['WEB-05 steps',
`['Create queues, see the live line, mark Done; show the no-show timer.'],`,
`['Create queues with a title, see the live line, mark Done; show the no-show timer.', 'The queue page shows the title and, only when requirements exist, a Requirements section listing them.'],`],

  ['WEB-05 done',
`['Screenshot sequence of create, join, Done, next.'])`,
`['Screenshot sequence of create with a title, join, Done, next.'])`],

  ['WEB-08 added',
`['Screenshot inside both apps.'])`,
`['Screenshot inside both apps.']),
        T('WEB-08', 'Queue title and requirements form', 'G5',
          ['In the queue create and edit form add a required Title field (example: Registration for first years) and a Requirements editor: add an item, remove an item, reorder items; quick-add suggestions such as NRC and result slip are examples only and are never saved unless the admin adds them.', 'Validate as in BKD-17 (title 3-120, at most 20 items, 1-100 characters, no blanks or duplicates) with plain-language error messages.', 'Show a preview exactly as a student sees it; with no requirements the preview shows no Requirements section and no heading.', 'Only a queue admin or app admin can edit; a lecturer-only account sees the queue read-only.'],
          ['Screenshots: a queue with 3 requirements, a queue with none (no section), and a queue where the last requirement is removed so the section disappears.', 'A lecturer-only account cannot edit (screenshot or 403 output saved).'])`],

  ['G10 meaning',
`'Create, join, Done and next work; a no-show is moved`,
`'Create a queue with a title and optional requirements, join, Done and next work; requirements show on the queue only when listed; a no-show is moved`],

  ['Admin app rule: two audiences',
`'MUST warn iPhone lecturers to keep the app open on screen during check-in.'`,
`'MUST warn iPhone lecturers to keep the app open on screen during check-in.', 'MUST keep niliqadmin to two audiences only: lecturers (take attendance, geofence rooms) and owners (onboard a school by drawing bounds); no queue screens (DEC-018).'`]
];

const count = (hay, needle) => hay.split(needle).length - 1;
const plan = [];
const problems = [];
for (const [name, find, rep] of EDITS) {
  if (count(code, rep) >= 1) { console.log('SKIP (already applied): ' + name); continue; }
  const n = count(code, find);
  if (n === 1) plan.push([name, find, rep]);
  else if (n === 0) problems.push(name + ': text to replace not found (file edited by hand?)');
  else problems.push(name + ': text found ' + n + ' times, expected 1');
}
if (problems.length) { console.error('Nothing was changed. Problems:\n- ' + problems.join('\n- ')); process.exit(1); }
if (!plan.length) { console.log('Nothing to do. All edits are already applied.'); process.exit(0); }

let out = code;
for (const [name, find, rep] of plan) { out = out.split(find).join(rep); console.log('APPLIED: ' + name); }

try { new vm.Script(out.replace(/^#!.*\n/, ''), { filename: 'create-agents.js' }); }
catch (e) { console.error('Syntax error, nothing written:\n' + e.message); process.exit(1); }

fs.writeFileSync(target + '.bak4', raw, 'utf8');
fs.writeFileSync(target, crlf ? out.replace(/\n/g, '\r\n') : out, 'utf8');
console.log('\nDone. Backup saved as ' + path.basename(target) + '.bak4');
console.log('Next: node create-agents.js --dry-run   then   node create-agents.js --force');