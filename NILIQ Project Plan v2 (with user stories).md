# NILIQ Campus Attendance and Queue Platform: Project Plan v2

Owner: Langson. Version 2, 16 December 2026. This replaces the plan of 26 Nov 2026 and the updates of 1 Dec and 2 Dec 2026. Where an older text differs, this document wins.

Status words used below: **DECIDED** (owner confirmed), **ASSUMPTION** (proposed by the planning team, owner can change it), **OPEN** (needs the owner, a measurement or a lawyer).

## 0. Read this first (summary for a new AI agent)

NILIQ lets African universities and colleges do two separate things from phones and PCs: take verified class attendance, and run student service queues (registration and similar). Every country, university and branch can switch each function on or off and tune how strict attendance is.

The five ideas that explain most of the design:

1. **Attendance is a set of checks:** GPS (on campus), Bluetooth (in the room, heard from the lecturer's phone) and face (the student is who they claim). Which checks apply is a setting per country, university and branch. By default all three apply.
2. **Face matching runs on the student's phone.** Only a face template (a numeric vector), never a photo, is stored. The phone sends the result to the server.
3. **A student without a smartphone checks in on a classmate's phone** (peer check-in). The face check for that guest is always required.
4. **Each student ID is tied to one device.** Borrowed-phone check-in is the controlled exception.
5. **Queues are managed only on the web.** Students join from the student app. A queue has a title and an optional list of requirements (for example NRC, result slip).

Market and constraints: African institutions where feature phones, patchy data and printed attendance sheets are common. Start country: Zambia (Data Protection Act applies to biometric data).

## 1. Scope

**In the MVP**

- Country, town, university, branch, building and room hierarchy, all geofenced
- Campus auto-detection from the phone's location, with manual override
- Student enrollment: student ID, phone number, face template, signature, program and courses
- Lecturer room geofencing (walk the edges) or choosing a saved room
- Attendance sessions with GPS, Bluetooth and face checks, each switchable by policy; peer check-in
- Programs, courses and lectures with lecturer history preserved
- Absence reasons with warning and red colour coding
- Queues with title, requirements and no-show timeout
- Web frontend: attendance viewing and printing, queue management, settings
- Layered settings and strictness toggles for school admins
- Email OTP sign-in, SMS OTP on borrowed phones, one-year sessions

**Future features only (not built):** ongoing attendance that measures how many hours a student stays in a lecture. It must appear only under future features.

## 2. Repository, stack and ports (DECIDED)

| Folder | What | Port |
| --- | --- | --- |
| backend | Strapi (version 5 assumed) on MySQL database `niliq` | 1387 |
| frontend | Next.js web app for lecturers, queue admins, school admins | 3014 |
| niliqstudent | Expo SDK 58 student app (development build, not Expo Go) | none |
| niliqadmin | Expo SDK 58 app for lecturers, owners, school admins | none |
| sockets/main-socket | Socket.IO server connecting Strapi and web | 3005 |
| sockets/device-socket-server | Socket.IO server for the native apps, forwards to main-socket | 3008 |

The first four folders already exist as scaffolds; agents must never re-run create-strapi, create-next-app or create-expo-app over them. Native code (Bluetooth, face) lives in local Expo modules inside each app. A phone reaches the backend through the PC's LAN address or `adb reverse tcp:1387 tcp:1387` over USB, never `localhost`. Secrets live only in `backend/.env`, which agents never read.

## 3. Audiences and apps

| Audience | Does | Where |
| --- | --- | --- |
| Student | Enroll, take attendance, see own records and write absence reasons, join queues | niliqstudent |
| Lecturer | Geofence or pick a room, start attendance, view records, run Enrollment Mode | niliqadmin; frontend (records) |
| Owner (app admin: you or your team) | Onboard a school by drawing bounds of countries, towns, universities, branches, buildings, rooms; manage courses and platform and country settings | niliqadmin; frontend |
| School admin (university admin or branch admin) | Switch attendance strictness for their own scope, edit their settings, approve device rebinds | niliqadmin (switches); frontend |
| Queue admin | Create and run queues. Email OTP plus full name | **frontend only** |

Rules (DECIDED): the admin app front screen offers Lecturer and App admin, and school admins enter through the same OTP sign-in once their role is attached; it has **no queue screens and no queue admin sign-in**. A person whose email matches a lecturer account and a queue admin account has one account with both roles; on the web they choose *See lecture attendances* or *Manage queues*. After sign-in and onboarding the student app shows at most two areas: **Take attendance** and **Join queues**. Own records, missed lectures and absence reasons live inside Take attendance, not as a third item. The mobile apps stay thin; detailed data opens in webviews, with the session passed by message, never in the URL.

## 4. Policy settings and required checks (DECIDED)

Five settings exist at every level: admn settings (platform), country, university, branch. The most local non-null value wins. `null` falls through; `false` and `true` are real overrides. The top level is spelled exactly **admn settings**. No separate city level exists.

| Setting | Default | Meaning |
| --- | --- | --- |
| allowAttendanceTaking | false | False: no session can start and students see no Take attendance area |
| allowQueueManagement | true | False: no queue can be created or joined and students see no Join queues area |
| takeAttendanceWithoutGeofencingVenue | false | True: the GPS check is NOT required |
| takeAttendanceWithoutBluetooth | false | True: the Bluetooth check is NOT required |
| takeAttendanceWithoutImageRecognition | false | True: the face check is NOT required |

Other settings on the same cascade: queue no-show wait (0.5 minutes), Bluetooth token rotation (30 to 60 s, initial 45 s), face similarity threshold (never below 85%), face retry limit (3), peer check-in cap (3, range 3 to 5).

**Required checks** (when allowAttendanceTaking is true):

| Without geofence | Without Bluetooth | Without face | Checks required |
| --- | --- | --- | --- |
| false | false | false | GPS + Bluetooth + face (default) |
| true | false | false | Bluetooth + face |
| false | true | false | GPS + face |
| true | true | false | face only |
| false | false | true | GPS + Bluetooth |
| true | false | true | Bluetooth only |
| false | true | true | GPS only |
| true | true | true | none: sign-in on the bound device is enough |

The **server** decides the required checks from the effective settings of the lecture's branch, never the client. Each session keeps a snapshot of the settings it started with. A guest on a borrowed phone always needs the face check, and the host phone must pass its own required checks.

**Strictness toggles:** a university admin or branch admin can switch allowAttendanceTaking and the three checks for their own scope (for example during exams). The owner can do it anywhere. Each change is audit-logged (who, when, level, old, new). A change applies to sessions started afterwards. The app shows a plain warning before a check is switched off. Risk accepted by the owner: with all checks off, or face only, attendance can be faked.

## 5. Data model

**Place chain:** country, town, university (type: university by default, college, university college, institute, other), branch (sits in a town, shown as `<branch or city name> campus`), building, room (boundary polygon, creator, reusable by other lecturers).

**Academic chain:** program, course (year-specific code such as P310 or DS210, program, lecturer), lecture (numbered 1, 2, 3 per course; room, building, branch, lecturer, date, time attendance was taken).

| Entity | Key fields and relations |
| --- | --- |
| Student account | university, branch, student ID, phone number, program, subscribed courses, face template (encrypted), signature, binding id, device public key |
| Attendance session | lecture, lecturer, room, settings snapshot, per-session secret, open or closed |
| Attendance record | student, lecture, which checks were required and passed, device-signed result, optional host link for peer check-ins |
| Absence reason | student, lecture, text |
| Queue | queueTitle (required, 3 to 120 characters), queueRequirements (repeatable component, each item text 1 to 100 characters plus order, at most 20, no blanks or duplicates), branch or campus, date, no-show wait |
| Queue entry | queue, student, position, status |
| Settings | five policy settings plus numeric settings at each of the four levels |
| Audit log | strictness changes, rebinds, enrollment, check-ins, deletions |
| OTP | hashed code, 10-minute expiry, 3 attempts |

User accounts extend the Strapi user with full name, student ID, phone number, account type (student, lecturer, queueAdmin, appAdmin, universityAdmin, branchAdmin), university, branch, token version for revocation, binding id and device public key.

## 6. Geofencing

Every level with a physical footprint carries a boundary polygon. The owner draws countries, towns, universities, branches and buildings (and rooms where convenient). Lecturers can add rooms; rooms saved by one lecturer can be reused by others.

**Room by walking the edges:** the lecturer opens room mode, walks the perimeter and the app draws the boundary live; a Pin button marks a corner, otherwise the boundary builds from the track; the room is named with the building and room pattern (for example Humanities Building, Room 1) and saved. Or pick a saved room.

**Detection on the student app:** with location on, match the phone to a university and branch (list all if buildings are shared); if none, list the in-bounds universities of the country plus search; always show **Select another university** and **Select another campus**.

Indoor GPS drifts 50 to 100 m, so campus and branch boundaries must be generous; room-level proof comes from Bluetooth. **Admins can always draw geofences, and onboarding always uses location to detect the campus, even when a school has switched the geofence check off.**

## 7. Student onboarding (DECIDED)

An account exists only if the face template is stored. Any interruption before that leaves no account and the student resumes from Set up attendance profile.

1. Allow location; the app shows the detected campus or a searchable list.
2. Enter the school student ID.
3. Verify by email OTP; enter and verify a phone number (needed for borrowed-phone SMS sign-in).
4. Accept the consent screen, then capture the face on the phone: detection, liveness, template creation. No photo is kept.
5. Draw a signature on a canvas (used on printed sheets only).
6. Choose the program, then the courses.
7. The device is bound to the student ID (section 8).

**Whatever the school's settings, onboarding always captures the face template and uses location**, because borrowed-phone check-in always needs the template and a school may switch recognition on later. The template is stored encrypted on the phone and on the server. A student can also enroll on another person's phone, or through Enrollment Mode run by a lecturer, class rep or department admin for students with no smartphone. Account creation is one transaction with the template; a half-finished setup is expired after 24 hours.

## 8. Authentication and device binding

| Situation | Method |
| --- | --- |
| Student, own phone | Student ID plus email OTP |
| Student, borrowed phone | SMS OTP to the student's own number |
| Lecturer, owner, school admin | Email OTP |
| Queue admin | Email OTP plus full name, on the web |

OTP: 6 digits from a secure random source, stored hashed, 10 minutes, 3 attempts, one active code per identifier. The request response never reveals whether an account exists. Sessions last 365 days, with a server-side token version so a lost phone's session can be revoked.

**Device binding (DECIDED):** each student with a student ID is bound to one device. Binding id = `universityId-branchId-studentId` joined with hyphens (example `3-12-20240001`). The id is only a label, so the app also creates a key pair in secure storage; the server stores the public key and accepts check-ins only when signed by it. A new or lost phone, or a branch or university transfer, needs an audited admin rebind and a regenerated id. The only exceptions to binding are peer check-in and SMS sign-in on a borrowed phone.

## 9. Attendance flow

**Lecturer:** choose or geofence the room, enter the lecture code or title, tap **Start attendance taking** (refused if attendance is not allowed for that branch). Students' apps are notified. If Bluetooth is required the lecturer's phone broadcasts a token that rotates every 30 to 60 s (HMAC of a session secret and the time interval; the server accepts the current and previous interval only). On iPhone the app must stay open on screen; a warning says so.

**Student, own phone:** notification, then only the required checks: GPS inside the boundary; Bluetooth token heard (typically 10 to 30 m, cutoff to be measured); liveness (blink) and the on-phone face match at 85% or more. The phone sends a result signed with the device key. With no check required, the signed confirmation is enough. Own-phone check-ins that can run offline are queued and synced later.

Each lecture record keeps its number, date, time attendance was taken, room, building, branch and lecturer.

## 10. Peer check-in (borrowed phone)

1. The host student is signed in and has passed the checks the settings require.
2. Host taps **Check in a classmate**. **The phone must be online.**
3. The guest enters their student ID. The phone downloads that guest's enrolled **template (a vector, never a photo)** into memory only.
4. The guest does liveness and the match runs on the phone. **The face check is mandatory whatever the school settings.**
5. The required proximity checks are re-verified at selfie time so nobody can check in a friend remotely.
6. The result is synced and the template is wiped. No roster of other students is cached on any phone.

Cap: 3 peer check-ins per phone per session (settings range 3 to 5). Optional SMS receipt to the guest's feature phone.

## 11. Face recognition architecture (DECIDED)

Everything runs locally on the phone: **MediaPipe face detection (BlazeFace based) or BlazeFace** finds the face, blink liveness uses face landmarks, and **MobileFaceNet (TFLite)** produces and compares the vector. Minimum similarity is **85%** and the setting cannot be lowered below it. The phone sends only the result (pass or fail, score, model version, session id), signed with the device key. Each library must be proven on Expo SDK 58 as a local module. Open: whether 85% gives acceptable false rejects on real faces, and the stored vector size; the native spike measures both. Residual risk accepted for now: a modified app could send a false pass, so Android Play Integrity attestation is to be added before the pilot.

## 12. Programs, courses, lectures

A program has courses and a course has lectures. Any admin or lecturer can create a course code and entry; only the owner can edit it afterwards. Students choose a program and courses at onboarding. When a course's lecturer changes, past lectures keep the original lecturer and the backend writes `lecturesByLecturer` JSON. A subscribed student can see missed lectures. Colour on the lecturer's screen: present normal, absent with a written reason warning colour, absent with no reason red.

## 13. Queues (DECIDED)

An admin creates a queue on the web with a required **title** (example: Registration for first years) for a branch or campus. The admin may add **requirements**: short items a person must have to join and be served (NRC, result slip). Requirements are informational only: no upload, no ticking per student. In the student app and on the queue page a **Requirements section appears only when at least one item exists**; with none there is no heading and no empty message. Students at that branch join, see their position and an up-next notice. The admin presses **Done** and the next student is called. A no-show is moved to the end after the effective wait (0.5 minutes by default). Queues can be disabled for a place with allowQueueManagement.

## 14. Web frontend

Sign in with email OTP (queue admins add their full name). Lecturers browse by program, course and lecture and see the three statuses; print attendance sheets with each student's signature; school admins edit their scope's settings and see the effective value and the level it comes from; the owner manages courses. Queue admins create queues, edit requirements, watch the live line and press Done. Pages that open inside the apps accept the session by message.

## 15. Security and privacy

| Threat | Control |
| --- | --- |
| Faking GPS | Bluetooth proof; Android mock-location and developer-mode detection |
| Replaying the Bluetooth signal | Rotating token, current and previous interval only |
| Checking in a friend | Face match with liveness |
| Photo or screen at the camera | Active liveness prompt |
| Remote peer check-in | Re-verify proximity at selfie time; per-phone cap; guest face always required |
| Two phones for one account | Device binding plus key-signed requests |
| Leaking face data | Templates only, encrypted, wiped from guest memory, no photo kept |
| Weak school settings | Server decides checks; audit log; warning to the admin |
| Faked on-phone result | Signed results, score floor, attestation before pilot |
| Account enumeration, brute force | Uniform OTP responses, attempt limits, rate limits |

Privacy: consent screen before face capture; templates deleted within 30 days of withdrawal or request; signatures used on printed sheets only. **OPEN:** a legal review for Zambia and each launch country before the pilot. Agents may draft consent wording but never claim legal compliance. Location permission is While using the app only; no background tracking.

## 16. Fallbacks

Enrollment interrupted: no account, resume. No location match: country list plus search. Poor connectivity: own-phone results queue and sync; guest check-in refuses to run offline with a clear message. Face fails: retry with tips, 3 attempts, then the lecturer is notified. Permission denied: say which permission and how to enable it. Queue no-show: move to the end.

## 17. Decisions and open items

**Decided since the first plan:** policy settings and the check matrix; strictness toggles and school admin roles; device binding id; onboarding always captures the template and location; on-phone face stack at 85%; online-only guest flow with template download; queue title and requirements; student app two areas; queue admins web only; ports; no city level; phone number collected at enrollment; tokens 365 days with revocation; initial retention 30 days.

**Open:** legal review (Zambia and later countries); Bluetooth RSSI cutoff and iPhone behaviour (measured by the native spike); face vector size and the 85% floor on real faces; SMS provider and who pays (development stub until then); owner's verdict on the baseline once it runs on a phone; Play Integrity before the pilot.

## 18. Roadmap and how it is built

Order: foundation (backend, settings, auth, geofencing tools); enrollment; attendance core; peer and shared-phone flows; records and web; queues; hardening and a pilot at one university branch. The backend is the owner's priority and can be built ahead of device testing: lifecycle methods, custom controllers, policies, bootstrap and cron jobs, and an end-to-end API test.

The work is done by AI agents (orchestrator, documenter, backend, sockets, native attendance, admin app, student app, web, QA, security reviewer, independent reviewer) that collaborate only through files under `agents/` and `docs/`, with gates G0 to G13 as quality checkpoints and a howtoai file of machine-safety rules that overrides everything. A **Lead Agent** (folder `LeadAgentDocs`) verifies the real state, including the phone and browser, and hands the owner the next prompts. Nothing is passed without evidence; unrun checks are written as not run.

## 19. User stories

Format: story, then acceptance criteria (AC).

### Student

- **S1 Find my campus.** As a student I want the app to detect my university and campus so I do not search. AC: shows the detected `<name> campus`; if none, a searchable list of in-bounds universities; Select another university and Select another campus always visible; works even if the school switched the geofence check off.
- **S2 Enroll.** As a new student I want to set up my profile once. AC: student ID, email OTP, phone verification, consent screen, face capture, signature, program and courses; killing the app at any step leaves zero accounts and offers Set up attendance profile; no photo is stored.
- **S3 Sign in.** As a student I want to sign in on my phone with my student ID and an emailed code. AC: works only on the bound device; the wrong or expired code is rejected with a clear message.
- **S4 See only what my school allows.** AC: Take attendance appears only if attendance is allowed, Join queues only if queues are allowed; if neither, one plain message; never a third home item.
- **S5 Take attendance (full checks).** As a student I want to check in during an open session. AC: I get a notification; GPS, Bluetooth and face all pass; a failing check names itself; success is logged.
- **S6 Take attendance under relaxed rules.** AC: the app runs only the checks my branch requires; with none required I confirm and I am marked present.
- **S7 Retry a failed face check.** AC: tips for light and angle; 3 attempts; then the lecturer is notified.
- **S8 Fix permissions.** AC: the app says which permission is missing and how to enable it.
- **S9 Check in offline.** AC: my own check-in that can run offline is queued signed and syncs when I reconnect.
- **S10 Missed lectures and absence reasons.** AC: I see lectures I missed in my courses and can write a reason; my lecturer sees it in the warning colour.
- **S11 Join a queue.** As a student I want to join my branch's queue. AC: I see the title; a Requirements section only if the admin listed items; my position and an up-next notice.
- **S12 Check in on a classmate's phone.** As a student with no smartphone I want to check in on a friend's phone. AC: phone online; I enter my student ID; my template downloads to memory; liveness and match run locally; the face check is required even if my school switched it off; proximity checks are re-verified at selfie time.
- **S13 Host a classmate.** AC: Check in a classmate is capped at 3 per session; the guest template is wiped after use.
- **S14 Replace a lost phone.** AC: I ask my school admin; after an audited rebind my new phone works and the old one is refused.

### Lecturer

- **L1 Sign in.** AC: email OTP in the admin app under Lecturer.
- **L2 Geofence a room by walking.** AC: boundary draws live, Pin marks corners, named like Humanities Building, Room 1, saved and reusable by other lecturers.
- **L3 Start attendance.** AC: choose a room, enter the lecture code or title, tap Start attendance taking; refused with an explanation if attendance is not allowed for the branch; Bluetooth advertising only when required.
- **L4 Watch check-ins.** AC: live count; iPhone warning to keep the app open.
- **L5 Read records.** AC: on the web, browse program, course, lecture; present normal, absent with reason warning, absent without reason red.
- **L6 Print sheets.** AC: printable sheet with each student's signature, shown only to authorised users.
- **L7 Create a course.** AC: any lecturer can create a course code; only the owner can edit it.
- **L8 Enroll students without smartphones.** AC: Enrollment Mode on my phone; nothing of the student remains on my phone afterwards.

### Queue admin

- **Q1 Sign in on the web** with email OTP and full name. AC: lands on queue management; has no access in the admin app.
- **Q2 Create a queue with a title.** AC: title 3 to 120 characters.
- **Q3 Manage requirements.** AC: add, edit, remove, reorder up to 20 items of 1 to 100 characters, no blanks or duplicates; suggestions such as NRC are never saved unless added; preview matches what students see; removing the last item removes the section.
- **Q4 Run the line.** AC: live line, Done calls the next student, no-shows move to the end after 0.5 minutes or the branch override.
- **Q5 Dual role.** AC: with a matching lecturer email I choose See lecture attendances or Manage queues.

### School admin (university or branch admin)

- **A1 Tighten or loosen checks.** As an admin I want to switch geofence, Bluetooth, face and attendance for my scope, for example during exams. AC: each switch shows its effective value and level; a warning before switching a check off; applies to later sessions; audit row written; another branch's admin is refused.
- **A2 Edit my settings** on the web with the effective value and its source level.
- **A3 Approve a device rebind** with an audit entry.

### Owner (app admin)

- **O1 Onboard a school.** AC: draw country, town, university, branch, building and room bounds in the admin app, even if the geofence check is off for that school.
- **O2 Set platform and country settings** and manage courses.
- **O3 Revoke a session or rebind anywhere,** and read the audit log.

### System

- **Y1** The server decides required checks from effective settings and stores a settings snapshot on each session.
- **Y2** Bluetooth tokens older than one interval are rejected.
- **Y3** Enrollment is atomic; stale pending enrollments are removed after 24 hours.
- **Y4** No response ever contains a face template or an OTP hash.
- **Y5** Retention jobs delete templates and signatures per the owner's rule.

## 20. Glossary

**Template:** the numeric face vector, not a photo. **Binding id:** label tying a student to one device. **Peer check-in:** checking in on a classmate's phone. **Effective setting:** the value after the cascade. **Gate:** a numbered quality checkpoint with evidence. **admn settings:** platform-level settings, spelled exactly so.
