# API contract
Owner: 02-backend-builder. Only this agent edits this file; others ask through requested.md.

Content types, routes, policies, events. Written by task BKD-03.

## Backend runtime (BKD-22)

- Strapi host: `0.0.0.0`
- Strapi port: `1387`
- Frontend origin: `http://localhost:3014`
- Frontend LAN origins: `http://10.234.50.143:3014`, `http://172.29.80.1:3014`
- CORS credentials: enabled
- backend/.env variable names: `HOST`, `PORT`, `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY`, `DATABASE_CLIENT`, `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_SSL`

## BKD-03 schema change plan

This contract compares the imported Strapi schemas with the campus-backend baseline. Existing routes listed below are generated core CRUD routes, not evidence that the route is safely authorized. The imported APIs have no API-local policies. BKD-07 and BKD-28 must install and test explicit policies before these routes are treated as available to a role. Strapi v5 document identifiers are used for `:documentId` route parameters.

### Existing content types and attributes

| Content type | Existing attributes (type; `*` = required; `?` = relation) |
|---|---|
| `admn-setting` | `admnSettingScope`: enum(platform,country,university,branch)*; `admnSettingKey`: string*; `admnSettingValue`: JSON*; `admnSettingCountry`?: many-to-one country; `admnSettingUniversity`?: many-to-one university; `admnSettingBranch`?: many-to-one branch |
| `attendance-record` | `attendanceRecordOutcome`: enum(present,absent)* default absent; `attendanceRecordMethod`: enum(self,peer); `attendanceRecordCheckedInAt`: datetime; `attendanceRecordFaceScore`: decimal; `attendanceRecordLatitude`, `attendanceRecordLongitude`: decimal; `attendanceRecordBleVerified`: boolean default false; `attendanceRecordDeviceId`: string; `attendanceRecordAbsenceReason`: text; `attendanceRecordAbsenceReasonAt`: datetime; `attendanceRecordLecture`?: many-to-one lecture; `attendanceRecordStudent`?: many-to-one student; `attendanceRecordHostStudent`?: many-to-one student |
| `branch` | `branchName`: string*; `branchIsMain`: boolean default false; `branchGeofence`: JSON; `branchUniversity`?: many-to-one university; `branchTown`?: many-to-one town; `branchBuildings`?: one-to-many building |
| `building` | `buildingName`: string*; `buildingGeofence`: JSON; `buildingBranch`?: many-to-one branch; `buildingRooms`?: one-to-many room |
| `country` | `countryName`: string* unique; `countryCode`: string max 3 unique; `countryGeofence`: JSON; `countryTowns`?: one-to-many town; `countryUniversities`?: one-to-many university |
| `course` | `courseCode`: string*; `courseTitle`: string*; `courseYear`: integer min 1; `courseProgram`?: many-to-one program; `courseLecturer`?: many-to-one staff-member; `courseLecturesByLecturer`: JSON; `courseLectures`?: one-to-many lecture; `courseStudents`?: many-to-many student |
| `face-template` | `faceTemplateVector`: JSON* private; `faceTemplateModel`: string; `faceTemplateVersion`: integer default 1; `faceTemplateStudent`?: one-to-one student |
| `lecture` | `lectureNumber`: integer* min 1; `lectureCode`, `lectureTitle`: string; `lectureDate`: date*; `lectureSessionState`: enum(scheduled,attendance_open,closed)* default scheduled; `lectureAttendanceOpenedAt`, `lectureAttendanceClosedAt`: datetime; `lectureCourse`?: many-to-one course; `lectureLecturer`?: many-to-one staff-member; `lectureRoom`?: many-to-one room; `lectureBuilding`?: many-to-one building; `lectureBranch`?: many-to-one branch; `lectureAttendanceRecords`?: one-to-many attendance-record |
| `otp-code` | `otpCodeChannel`: enum(email,sms)*; `otpCodePurpose`: enum(student_login,staff_login,peer_login,enrollment)*; `otpCodeTarget`: string*; `otpCodeHash`: string* private; `otpCodeExpiresAt`, `otpCodeConsumedAt`: datetime; `otpCodeAttempts`: integer default 0 |
| `program` | `programName`: string*; `programCode`: string; `programUniversity`?: many-to-one university; `programCourses`?: one-to-many course |
| `queue` | `queueName`: string*; `queueDate`: date*; `queueState`: enum(open,paused,closed)* default open; `queueNoShowMinutes`: decimal min 0; `queueBranch`?: many-to-one branch; `queueCreatedBy`?: many-to-one staff-member; `queueEntries`?: one-to-many queue-entry |
| `queue-entry` | `queueEntryPosition`: integer*; `queueEntryState`: enum(waiting,called,done,skipped)* default waiting; `queueEntryJoinedAt`, `queueEntryCalledAt`, `queueEntryDoneAt`: datetime; `queueEntryRequeueCount`: integer default 0; `queueEntryQueue`?: many-to-one queue; `queueEntryStudent`?: many-to-one student; `queueEntryServedBy`?: many-to-one staff-member |
| `room` | `roomName`: string*; `roomGeofence`: JSON; `roomGeofenceSource`: enum(owner,lecturer); `roomBuilding`?: many-to-one building; `roomBoundBy`?: many-to-one staff-member |
| `staff-member` | `staffMemberFullName`: string*; `staffMemberEmail`: email* unique; `staffMemberIsLecturer`, `staffMemberIsQueueAdmin`, `staffMemberIsAppAdmin`: boolean default false; `staffMemberUser`?: one-to-one users-permissions user; `staffMemberUniversity`?: many-to-one university; `staffMemberBranch`?: many-to-one branch; `staffMemberCourses`?: one-to-many course; `staffMemberLectures`?: one-to-many lecture |
| `student` | `studentNumber`: string*; `studentFullName`: string; `studentEmail`: email*; `studentPhone`: string; `studentEnrollmentState`: enum(in_progress,complete)* default in_progress; `studentDeviceId`: string private; `studentSignature`: single image media; `studentUser`?: one-to-one users-permissions user; `studentUniversity`?: many-to-one university; `studentBranch`?: many-to-one branch; `studentProgram`?: many-to-one program; `studentCourses`?: many-to-many course; `studentEnrolledBy`?: many-to-one staff-member; `studentFaceTemplate`?: one-to-one face-template; `studentAttendanceRecords`?: one-to-many attendance-record; `studentQueueEntries`?: one-to-many queue-entry |
| `town` | `townName`: string*; `townGeofence`: JSON; `townCountry`?: many-to-one country; `townBranches`?: one-to-many branch |
| `university` | `universityName`: string*; `universityShortName`: string; `universityType`: enum(university,college,university_college,institute,other)* default university; `universityGeofence`: JSON; `universityCountry`?: many-to-one country; `universityBranches`?: one-to-many branch; `universityPrograms`?: one-to-many program |

`?` relations are nullable unless constrained by the existing schema; the schema inventory remains authoritative for exact inverse relation names. No `absence-reason`, `device`, `attendance-session`, `pending-enrollment`, or `audit-log` content type currently exists.

### Change plan against campus-backend

| Entity | Plan |
|---|---|
| Country | KEEP name, code, geofence and town/university relations. ADD the country settings scope to effective settings; keep location detection independent from the attendance geofence toggle. |
| Town | KEEP name/geofence/country relation. CHANGE detection so town/campus lookup remains available during onboarding even when attendance geofencing is disabled. |
| University | KEEP name, short name, type enum, geofence and country/program/branch relations. ADD university-admin scope and nullable policy/settings overrides. |
| Branch | KEEP stored name, main flag, geofence and town/university/building relations. CHANGE display name to `<branch or city name> campus`; ADD branch-admin scope and nullable policy/settings overrides. |
| Building | KEEP name/geofence/branch/room relations. ADD explicit ownership and shared-building handling to place services; keep geofence data in the existing JSON representation. |
| Room | KEEP name, geofence, source, building and bound-staff fields. ADD creator/ownership semantics and reusable-room service; validate polygon geometry and preserve use by other lecturers. |
| Program | KEEP name, code, university and course relations. ADD scoped program/course service behavior; no campus schema field is removed. |
| Course | KEEP code, title, year, program, lecturer, student and lecture relations. CHANGE uniqueness/validation to be year-specific and preserve lecturer history when assignment changes; `courseLecturesByLecturer` remains the history representation. |
| Lecture | KEEP number, code, title, date, current lecturer, room/building/branch and record relations. CHANGE numbering to be transaction-safe per course and preserve the lecturer captured by each past lecture; ADD attendance-session/settings-snapshot data through the session entity. |
| Student | KEEP student number, email, phone, enrollment, signature and academic/place relations. CHANGE identity/device enforcement to use the users-permissions extension and signed device binding; ADD verified-phone/status/retention metadata where required. `studentDeviceId` remains private and is not accepted as proof by itself. |
| Staff member | KEEP staff profile and course/lecture relations. CHANGE account-role source to shared users-permissions identity; ADD university-admin and branch-admin scoped roles without broadening access. |
| Face template | KEEP one-to-one student relation, model and version. CHANGE writes to encrypted vector-only storage and keep the vector private; never accept or persist a selfie/raw frame. |
| Attendance record | KEEP student, lecture, outcome, method, check-in time, location, BLE flag and host relation. CHANGE server validation to the effective session policy; ADD required/passed-check provenance, signed device evidence references and idempotency as implemented. Separate absence reasons into the planned entity. |
| Absence reason | ADD a dedicated student/lecture/text entity (BKD-12); keep the existing attendance-record text fields only for migration/compatibility decisions, not as the new source of truth. |
| Queue | KEEP branch, date, state, no-show wait, creator and entries. CHANGE `queueName` to the required trimmed 3-120 character title (`queueTitle`) and ADD an ordered requirements list (0-20 unique nonblank items, 1-100 characters each). Requirements are informational and omitted from presentation when empty. |
| Queue entry | KEEP queue/student/served-by relations, position, state and timestamps. CHANGE position/no-show transitions to atomic queue service operations; ADD idempotency/sync metadata if required by the offline API. |
| Settings (`admn-setting`) | KEEP the four scope values and generic key/value storage. CHANGE resolution to branch > university > country > platform, with null/unset falling through and false/0 retained; ADD the five DEC-019/020 policy keys, defaults and source-level metadata in effective-setting responses. Face threshold floor is 85%. |
| Device | ADD `bindingId` and `devicePublicKey` to the users-permissions user extension (BKD-23); bind one student account to one public key. Binding id is universityId-branchId-studentId and is a label, not cryptographic proof. Rebind is admin-only and audited. No standalone device collection is required by the current tasks. |
| OTP code | KEEP channel, purpose, target, private hash, expiry, consumed timestamp and attempt count. CHANGE issuance/verification to `crypto.randomInt`, hash-only persistence, 10-minute expiry, three attempts, replacement of active OTPs, constant public request response and no account enumeration. |
| Signature | KEEP the existing student signature media reference. CHANGE access/retention according to NH-012; do not expose through public API. |
| Attendance session | ADD one open session per lecturer/room, a per-session secret, effective policy snapshot, start/close times and event integration. Bluetooth tokens are generated only when required. |
| Pending enrollment | ADD resumable pending state keyed by student identifier; create student and linked records atomically only after the face template arrives. |
| Audit log | ADD immutable who/when/scope/old/new/action records for enrollment, attendance, peer check-in, policy changes, rebind and deletion; never include OTPs, tokens, private keys, selfies or face vectors. |

Context section 9 coverage: country, town, university, branch, building, room, program, course, lecture, student, face template, signature, attendance record, absence reason, queue, queue entry, settings, device and OTP are each represented above or in the change plan. Staff-member remains the baseline staff identity profile. Attendance session, pending enrollment and audit log are explicit supporting entities introduced by BKD-23 through BKD-27.

### New planned fields and settings

| Addition | Planned attributes / relation |
|---|---|
| `absence-reason` | `reasonText` (text, required); `student` (many-to-one student); `lecture` (many-to-one lecture); `createdBy` (authenticated user/staff identity); created timestamp. One reason belongs to one student and lecture. |
| `attendance-session` | `lecture` (many-to-one lecture); `lecturer` (many-to-one staff-member); `room` (many-to-one room); `state` (open/closed); `startedAt`, `closedAt`; private per-session secret; immutable effective-settings snapshot; session token rotation metadata. One open session per lecturer and room. |
| `pending-enrollment` | `studentId` (required lookup key); `state` and completed-step data; university, branch, program and course selections; expiry/created/updated timestamps. Must not contain a raw photo or face vector; final student/profile/template creation is transactional when the vector arrives. |
| `audit-log` | actor user, action, scope/type/id, timestamp, old value and new value; immutable. Exclude secrets, OTPs, tokens, private keys, selfies and face vectors. |
| Queue requirements component | `text` (1-100 characters, required); `order` (integer). Repeatable on queue, maximum 20, no blank or duplicate text; expose an empty array when absent. |
| User extension (users-permissions) | `fullName`, `studentId`, `phoneNumber`, `accountType` (student/lecturer/queueAdmin/appAdmin/universityAdmin/branchAdmin), university, branch, `emailVerified`, `tokenVersion`, `bindingId`, `devicePublicKey`, signature reference and status. Exact plugin extension shape is implemented in BKD-23. |

| Setting key | Platform default | Meaning |
|---|---:|---|
| `allowAttendanceTaking` | `false` | No attendance session or check-in when false. |
| `allowQueueManagement` | `true` | No queue create/join when false. |
| `takeAttendanceWithoutGeofencingVenue` | `false` | When true, GPS geofence is not required for attendance; location detection remains available. |
| `takeAttendanceWithoutBluetooth` | `false` | When true, Bluetooth proof is not required and no Bluetooth token is generated. |
| `takeAttendanceWithoutImageRecognition` | `false` | When true, face recognition is not required for own-device attendance. Peer/guest face verification remains mandatory. |

The five values exist at platform (`admn-setting`), country, university and branch scope. At a more-specific scope, `null`/unset inherits; explicit `false` and `0` are values, not missing data. Effective precedence is branch > university > country > platform. The face similarity threshold is separately constrained to a minimum of 85%.

### Route inventory: imported core CRUD

The imported core routers are:

| API | Default route family | Intended access (to be enforced/tested by BKD-07/BKD-28) |
|---|---|---|
| `admn-settings` | `GET/POST /api/admn-settings`, `GET/PUT/DELETE /api/admn-settings/:documentId` | app admin; scoped settings reads only via effective-settings endpoint |
| `attendance-records` | `GET/POST /api/attendance-records`, `GET/PUT/DELETE /api/attendance-records/:documentId` | student own read; lecturer scoped read; server-only create/update |
| `branches` | `GET/POST /api/branches`, `GET/PUT/DELETE /api/branches/:documentId` | app admin; scoped school admins for own scope |
| `buildings` | `GET/POST /api/buildings`, `GET/PUT/DELETE /api/buildings/:documentId` | app admin; scoped lecturer place workflow |
| `countries` | `GET/POST /api/countries`, `GET/PUT/DELETE /api/countries/:documentId` | app admin; public coordinate detection only through the dedicated detection route |
| `courses` | `GET/POST /api/courses`, `GET/PUT/DELETE /api/courses/:documentId` | lecturer/admin create; only app admin edit; scoped reads |
| `face-templates` | `GET/POST /api/face-templates`, `GET/PUT/DELETE /api/face-templates/:documentId` | no public CRUD; service/device-authorized access only |
| `lectures` | `GET/POST /api/lectures`, `GET/PUT/DELETE /api/lectures/:documentId` | lecturer scoped create/manage; student scoped read; session service owns state changes |
| `otp-codes` | `GET/POST /api/otp-codes`, `GET/PUT/DELETE /api/otp-codes/:documentId` | no public CRUD; auth-flow service only |
| `programs` | `GET/POST /api/programs`, `GET/PUT/DELETE /api/programs/:documentId` | lecturer/admin create; scoped reads; app admin edit |
| `queues` | `GET/POST /api/queues`, `GET/PUT/DELETE /api/queues/:documentId` | queue admin of branch or app admin writes; student reads; disabled when allowQueueManagement is false |
| `queue-entries` | `GET/POST /api/queue-entries`, `GET/PUT/DELETE /api/queue-entries/:documentId` | student joins/reads own; scoped queue admin operates entries; server controls position/state |
| `rooms` | `GET/POST /api/rooms`, `GET/PUT/DELETE /api/rooms/:documentId` | app admin and permitted lecturer place workflow; scoped reads |
| `staff-members` | `GET/POST /api/staff-members`, `GET/PUT/DELETE /api/staff-members/:documentId` | app admin/scope-bound school admin; users read own profile only |
| `students` | `GET/POST /api/students`, `GET/PUT/DELETE /api/students/:documentId` | enrollment service creates; student reads own; scoped admin/lecturer access only |
| `towns` | `GET/POST /api/towns`, `GET/PUT/DELETE /api/towns/:documentId` | app admin; public coordinate detection only through the dedicated detection route |
| `universities` | `GET/POST /api/universities`, `GET/PUT/DELETE /api/universities/:documentId` | app admin writes; university admin limited to own scope |

These are route shapes generated by the current core-router declarations. Final paths, methods, parameter names, custom endpoints and policy identifiers must be checked against the Strapi route inventory test in BKD-25/BKD-28. Core CRUD must be disabled where a custom operation is the only safe write path; do not grant public access just because a route exists.

### Proposed custom routes (not implemented or verified)

The task descriptions require these operations, but most do not prescribe exact route strings. The paths below are the proposed contract names; BKD-25 must reconcile each against the implementation and make the route-inventory test authoritative.

| Method and route | Purpose / payload outline | Intended policy |
|---|---|---|
| `POST /api/auth-flow/request-otp` | channel, purpose, identifier; uniform response whether account exists | public allow-list; rate limited |
| `POST /api/auth-flow/verify-otp` | identifier, purpose, code; returns 365-day revocable session | public allow-list; rate limited |
| `POST /api/auth-flow/sign-in/student` | studentId, email OTP, device public key | authenticated OTP flow |
| `POST /api/auth-flow/sign-in/staff` | email OTP, intended staff role | authenticated OTP flow |
| `POST /api/auth-flow/sign-in/queue-admin` | email OTP and full name | authenticated web queue-admin flow |
| `POST /api/auth-flow/sign-in/borrowed-phone` | studentId and SMS OTP | authenticated peer flow; guest-face policy always applies |
| `GET /api/auth-flow/me`, `POST /api/auth-flow/sign-out` | current account / revoke token version | authenticated user |
| `GET /api/places/detect` | coordinates; bounded detection results, independent of attendance geofence toggle | public allow-list; rate limited |
| `GET /api/places/in-bounds`, `GET /api/places/search` | country/query; bounded in-bounds list or search | authenticated user; explicit read policy |
| `POST /api/rooms/:documentId/reuse` | reuse an existing room without changing its creator | scoped lecturer/app admin |
| `GET /api/settings/effective/:branchId`, `GET /api/settings/effective/university/:universityId` | effective values and source level | authenticated scoped admin/lecturer; app admin |
| `POST /api/enrollments`, `PUT /api/enrollments/:studentId`, `GET /api/enrollments/:studentId` | start, save step, finish with vector, resume | authenticated enrollment flow; no student row before final transaction |
| `POST /api/devices/register`, `POST /api/devices/rebind` | register public key or admin-authorized audited rebind | authenticated device / scoped admin |
| `POST /api/lectures/:documentId/sessions`, `POST /api/sessions/:documentId/close` | start/close and snapshot settings | lecturer of course |
| `POST /api/sessions/:documentId/check-ins`, `POST /api/check-ins/sync` | signed check-in / idempotent offline sync | authenticated student, bound-device signature |
| `GET /api/records`, `GET /api/records/missed-lectures`, `GET /api/records/print` | paginated records, missed lectures, printable signature references | authenticated owner/student/lecturer scoped policy |
| `POST /api/queues/:documentId/join`, `GET /api/queues/:documentId/position` | join and own position | student; queue must be enabled |
| `POST /api/queues/:documentId/next`, `POST /api/queue-entries/:documentId/done` | admin next/Done/no-show transitions | queue admin of branch or app admin |
| `GET /api/health` | readiness/health without sensitive details | public allow-list |

### Policy invariants

- Only OTP request, OTP verify, rate-limited place detection, and health may be public. All other routes require an explicit policy.
- Derive the acting identity only from the authenticated server context; never trust a body `userId`, `deviceId`, or role.
- Paginate every collection/list endpoint with a bounded maximum page size. Exclude private fields, especially face vectors, OTP hashes, keys, tokens and session secrets.
- Effective settings and role/scope checks are server-side. The client cannot choose required attendance checks or claim another user's scope.
- For session/check-in operations, use the session's immutable settings snapshot; require only the enabled checks, always require the guest face match for peer check-in, and require a device-key signature.
- Keep any unimplemented or unverified route marked planned; this contract is not evidence that implementation or role-permission configuration is complete.
