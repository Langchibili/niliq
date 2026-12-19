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

## BKD-05/BKD-18 effective settings

The settings resolver precedence is `branch > university > country > platform` (`admn-setting` scope `platform`). Only `null` or an unset value falls through; explicit `false` and numeric `0` are retained. The effective response includes both the resolved value and the level that supplied it.

Additional settings keys:

| Key | Platform default | Meaning |
|---|---:|---|
| `allowAttendanceTaking` | `false` | Prevents a session or check-in when false |
| `allowQueueManagement` | `true` | Prevents queue create/join when false |
| `takeAttendanceWithoutGeofencingVenue` | `false` | `true` means GPS is not required |
| `takeAttendanceWithoutBluetooth` | `false` | `true` means Bluetooth is not required |
| `takeAttendanceWithoutImageRecognition` | `false` | `true` means face recognition is not required for own-device check-in |
| `queueNoShowWaitMinutes` | `0.5` | Queue no-show wait |
| `bleRotationIntervalSeconds` | `45` | Bluetooth token rotation interval |
| `attendanceSessionMaxDurationMinutes` | `525600` | Maximum attendance-session duration (365 days); integer values from 1 to 525600 may be overridden by scope |
| `faceSimilarityThresholdPercent` | `85` | Minimum face similarity; values below 85 are rejected |
| `faceRetryLimit` | `3` | Face retry limit |
| `peerCheckInCap` | `3` | Maximum guest check-ins per phone per session; integer from 3 to 5 |

### Startup defaults and scheduled jobs (BKD-27)

Bootstrap idempotently inserts a platform-scoped `admn-setting` row for each setting default when that key is absent. Development seed data is created only when `NODE_ENV=development`. The users-permissions plugin role records for NILIQ account types are created without route permissions; permission grants remain a manual Strapi Admin operation.

Scheduled jobs run the queue no-show sweep every 15 seconds, OTP expiry cleanup every minute, expired-pending-enrollment cleanup every five minutes, and retention purge every 15 minutes. Each task skips overlapping local runs and logs a single count/status line; failures are logged and do not escape the scheduled callback. Pending-enrollment cleanup safely skips while the content type is absent and deletes records at their stored 24-hour expiry; only a successful email OTP verification refreshes the pending flow, while phone-OTP requests do not extend its lifetime. Session auto-close uses the effective `attendanceSessionMaxDurationMinutes` included in each session's settings snapshot.

The backend event bridge posts allow-listed attendance and queue events to `SOCKET_INGRESS_URL` (default `http://127.0.0.1:3005/internal/events`) using the shared `SOCKET_BACKEND_SECRET`. Missing secret configuration disables delivery with a startup warning. The bridge never forwards Bluetooth tokens or unrecognized event fields and does not block the originating domain operation on delivery failures.

Custom effective-settings routes require authentication:

| Method and route | Purpose | Policy |
|---|---|---|
| `GET /api/settings/effective/:branchId` | Resolve effective settings for a branch | `not-revoked`; app, university, or branch admin; institution scope |
| `GET /api/settings/effective/university/:universityId` | Resolve effective settings for a university | `not-revoked`; app or university admin; institution scope |
| `PUT /api/settings/university/:universityId/strictness` | Update university strictness settings | `not-revoked`; app, university, or branch admin; institution scope |
| `PUT /api/settings/branch/:branchId/strictness` | Update branch strictness settings | `not-revoked`; app, university, or branch admin; institution scope |

## BKD-03 schema change plan

This contract compares the imported Strapi schemas with the campus-backend baseline. Existing routes listed below are generated core CRUD routes. BKD-28 now applies route policies to every generated core router; the enforced limits are summarized below. Strapi v5 document identifiers are used for `:documentId` route parameters.

### Existing content types and attributes

| Content type | Existing attributes (type; `*` = required; `?` = relation) |
|---|---|
| `admn-setting` | `admnSettingScope`: enum(platform,country,university,branch)*; `admnSettingKey`: string*; `admnSettingValue`: JSON*; `admnSettingCountry`?: many-to-one country; `admnSettingUniversity`?: many-to-one university; `admnSettingBranch`?: many-to-one branch |
| `attendance-record` | `attendanceRecordOutcome`: enum(present,absent)* default absent; method; checked-in time; face score/model version; coordinates/mock-location flag; Bluetooth result; device/binding ID; required/passed-check snapshots; unique idempotency and lecture-student keys; lecture/session/student/host relations; legacy absence-reason text and timestamp |
| `absence-reason` | `absenceReasonStudent` (required many-to-one student); `absenceReasonLecture` (required many-to-one lecture); `absenceReasonText` (required text) |
| `branch` | `branchName`: string*; `branchIsMain`: boolean default false; `branchGeofence`: JSON; `branchUniversity`?: many-to-one university; `branchTown`?: many-to-one town; `branchBuildings`?: one-to-many building |
| `building` | `buildingName`: string*; `buildingGeofence`: JSON; `buildingBranch`?: many-to-one branch; `buildingRooms`?: one-to-many room |
| `country` | `countryName`: string* unique; `countryCode`: string max 3 unique; `countryGeofence`: JSON; `countryTowns`?: one-to-many town; `countryUniversities`?: one-to-many university |
| `course` | `courseCode`: string*; `courseTitle`: string*; `courseYear`: integer min 1; `courseProgram`?: many-to-one program; `courseLecturer`?: many-to-one staff-member; `courseLecturesByLecturer`: JSON history entries `{fromStaffMemberId,toStaffMemberId,changedAt}`; `courseLectures`?: one-to-many lecture; `courseStudents`?: many-to-many student |
| `face-template` | `faceTemplateVector`: JSON* private AES-256-GCM envelope (`version`, `algorithm`, `iv`, `authTag`, `ciphertext`); `faceTemplateModel`: string; `faceTemplateVersion`: integer default 1; `faceTemplateStudent`?: one-to-one student |
| `lecture` | `lectureNumber`: integer* min 1; `lectureCode`, `lectureTitle`: string; `lectureDate`: date*; `lectureSessionState`: enum(scheduled,attendance_open,closed)* default scheduled; `lectureAttendanceOpenedAt`, `lectureAttendanceClosedAt`: datetime; `lectureCourse`?: many-to-one course; `lectureLecturer`?: many-to-one staff-member; `lectureRoom`?: many-to-one room; `lectureBuilding`?: many-to-one building; `lectureBranch`?: many-to-one branch; `lectureAttendanceRecords`?: one-to-many attendance-record |
| `otp-code` | `otpCodeChannel`: enum(email,sms)*; `otpCodePurpose`: enum(student_login,staff_login,peer_login,enrollment,enrollment_phone)*; `otpCodeTarget`: string*; `otpCodeHash`: string* private; `otpCodePlain`: transient private input, removed and hashed before persistence; `otpCodeExpiresAt`, `otpCodeConsumedAt`: datetime; `otpCodeAttempts`: integer default 0 |
| `pending-enrollment` | `pendingEnrollmentStudentId`, `pendingEnrollmentEmail`: required lookup identity; `pendingEnrollmentPhone`, `pendingEnrollmentPhoneVerifiedAt`; private `pendingEnrollmentData` JSON and SHA-256 `pendingEnrollmentCredentialHash`; `pendingEnrollmentExpiresAt` (24-hour credential/pending lifetime); `pendingEnrollmentState`: enum(pending)*. No face vector or image is stored. |
| `program` | `programName`: string*; `programCode`: string; `programUniversity`?: many-to-one university; `programCourses`?: one-to-many course |
| `queue` | `queueTitle`: string* (trimmed, 3-120); `queueRequirements`: repeatable `queue.requirement` component (0-20 items, ordered, unique); `queueDate`: date*; `queueState`: enum(open,paused,closed)* default open; `queueNoShowMinutes`: decimal min 0 (when omitted, queue creation snapshots the effective branch setting, falling back through university, country and platform to 0.5 min); `queueBranch`?: many-to-one branch; `queueCreatedBy`?: many-to-one staff-member; `queueEntries`?: one-to-many queue-entry |
| `queue-entry` | `queueEntryPosition`: integer*; `queueEntryState`: enum(waiting,called,done,skipped)* default waiting; `queueEntryJoinedAt`, `queueEntryCalledAt`, `queueEntryDoneAt`: datetime; `queueEntryRequeueCount`: integer default 0; `queueEntryQueue`?: many-to-one queue; `queueEntryStudent`?: many-to-one student; `queueEntryServedBy`?: many-to-one staff-member |
| `room` | `roomName`: string*; `roomGeofence`: closed simple GeoJSON Polygon with valid coordinates and a maximum 20 km bounding diagonal; `roomGeofenceSource`: enum(owner,lecturer); `roomBuilding`?: many-to-one building; `roomCreatedBy`, `roomBoundBy`?: many-to-one staff-member |
| `staff-member` | `staffMemberFullName`: string*; `staffMemberEmail`: email* unique; `staffMemberIsLecturer`, `staffMemberIsQueueAdmin`, `staffMemberIsAppAdmin`: boolean default false; `staffMemberUser`?: one-to-one users-permissions user (app-admin create/update auto-connects an account with the same normalized email when no relation is explicitly supplied); `staffMemberUniversity`?: many-to-one university; `staffMemberBranch`?: many-to-one branch; `staffMemberCourses`?: one-to-many course; `staffMemberLectures`?: one-to-many lecture |
| `student` | `studentNumber`: string*; `studentFullName`: string; `studentEmail`: email*; `studentPhone`: string; `studentEnrollmentState`: enum(in_progress,complete)* default in_progress; `studentDataDeletionRequestedAt`, `studentWithdrawnAt`, `studentSensitiveDataDeletedAt`: datetime; `studentDeviceId`: string private; `studentSignature`: single image media; `studentUser`?: one-to-one users-permissions user; `studentUniversity`?: many-to-one university; `studentBranch`?: many-to-one branch; `studentProgram`?: many-to-one program; `studentCourses`?: many-to-many course; `studentEnrolledBy`?: many-to-one staff-member; `studentFaceTemplate`?: one-to-one face-template; `studentAttendanceRecords`?: one-to-many attendance-record; `studentQueueEntries`?: one-to-many queue-entry |
| `town` | `townName`: string*; `townGeofence`: JSON; `townCountry`?: many-to-one country; `townBranches`?: one-to-many branch |
| `university` | `universityName`: string*; `universityShortName`: string; `universityType`: enum(university,college,university_college,institute,other)* default university; `universityGeofence`: JSON; `universityCountry`?: many-to-one country; `universityBranches`?: one-to-many branch; `universityPrograms`?: one-to-many program |

`?` relations are nullable unless constrained by the existing schema; the schema inventory remains authoritative for exact inverse relation names. BKD-10 adds `attendance-session`; BKD-08 adds `pending-enrollment`; BKD-12 adds `absence-reason`. Device binding fields live on the users-permissions user and no standalone device collection is required. The `audit-log` content type is present and stores audit actions without secret values.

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
| Absence reason | Use the dedicated student/lecture/text entity; keep the existing attendance-record text fields only for migration/compatibility decisions, not as the new source of truth. |
| Queue | KEEP branch, date, state, no-show wait, creator and entries. CHANGE `queueName` to the required trimmed 3-120 character title (`queueTitle`) and ADD an ordered requirements list (0-20 unique nonblank items, 1-100 characters each). Requirements are informational and returned as `[]` when empty. |
| Queue entry | KEEP queue/student/served-by relations, position, state and timestamps. CHANGE position/no-show transitions to atomic queue service operations; ADD idempotency/sync metadata if required by the offline API. |
| Settings (`admn-setting`) | KEEP the four scope values and generic key/value storage. CHANGE resolution to branch > university > country > platform, with null/unset falling through and false/0 retained; ADD the five DEC-019/020 policy keys, defaults and source-level metadata in effective-setting responses. Face threshold floor is 85%. |
| Device | ADD `bindingId` and `devicePublicKey` to the users-permissions user extension (BKD-23); bind one student account to one public key. Binding id is universityId-branchId-studentId and is a label, not cryptographic proof. Rebind is admin-only and audited. No standalone device collection is required by the current tasks. |
| OTP code | KEEP channel, purpose, target, private hash, expiry, consumed timestamp and attempt count. CHANGE issuance/verification to `crypto.randomInt`, hash-only persistence, 10-minute expiry, three attempts, replacement of active OTPs, constant public request response and no account enumeration. |
| Signature | KEEP the existing student signature media reference. CHANGE access/retention according to NH-012; do not expose through public API. |
| Attendance session | ADD one open session per lecturer/room, a per-session secret, effective policy snapshot, start/close times and event integration. Bluetooth tokens are generated only when required. |
| Pending enrollment | ADD resumable pending state keyed by student identifier; create student and linked records atomically only after the face template arrives. |
| Audit log | Store who/when/scope/old/new/action records for enrollment OTP verification, attendance, peer check-in, policy changes, rebind and deletion; never include OTPs, identifiers, tokens, private keys, selfies or face vectors. Final enrollment completion audit remains part of BKD-08. |

Context section 9 coverage: country, town, university, branch, building, room, program, course, lecture, student, face template, signature, attendance record, absence reason, queue, queue entry, settings, device and OTP are each represented above or in the change plan. Staff-member remains the baseline staff identity profile. Attendance session and pending enrollment are supporting entities; audit-log is implemented as an immutable supporting entity.

### New planned fields and settings

| Addition | Planned attributes / relation |
|---|---|
| `absence-reason` | `reasonText` (text, required); `student` (many-to-one student); `lecture` (many-to-one lecture); `createdBy` (authenticated user/staff identity); created timestamp. One reason belongs to one student and lecture. |
| `attendance-session` | `attendanceSessionLecture`, `attendanceSessionLecturer`, `attendanceSessionRoom`; `attendanceSessionState` (open/closed); `attendanceSessionStartedAt`, `attendanceSessionClosedAt`; private `attendanceSessionOpenKey` unique while open (`lecturerId:roomId`, cleared on close), `attendanceSessionSecret` and settings snapshot; Bluetooth-required flag and rotation interval. The unique key prevents concurrent opens for the same lecturer/room. |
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
| `geofenceMarginMeters` | `100` | GPS boundary allowance for campus and branch detection; valid range 50-100 metres. Detection remains available when GPS attendance checking is disabled. |
| `bleRotationIntervalSeconds` | `45` | HMAC Bluetooth token interval; integer from 1 to 3600 seconds. |
| `attendanceSessionMaxDurationMinutes` | `525600` | Maximum open session duration of 365 days; integer 1-525600, with branch > university > country > platform override precedence. |
| `peerCheckInCap` | `3` | Maximum guest check-ins per phone per session; integer from 3 to 5. |

The five attendance-policy values exist at platform (`admn-setting`), country, university and branch scope. The geofence margin uses those same scopes. At a more-specific scope, `null`/unset inherits; explicit `false` and `0` are values, not missing data. Effective precedence is branch > university > country > platform. The face similarity threshold is separately constrained to a minimum of 85%.

### Route inventory: imported core CRUD

The imported core routers are:

| API | Default route family | Documented access (enforcement details follow below) |
|---|---|---|
| `admn-settings` | `GET/POST /api/admn-settings`, `GET/PUT/DELETE /api/admn-settings/:documentId` | app admin; scoped settings reads only via effective-settings endpoint |
| `setings` | `GET/PUT /api/setings` | app admin; single platform settings record under the owner-requested misspelling |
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

### Custom route contract

The auth-flow, settings, device, retention, records and queue-entry routes in this table are implemented with explicit policies, but live HTTP behavior has not been verified. Other custom operations remain proposed until BKD-25 reconciles them against the route inventory.

For unimplemented operations, the task descriptions require the behavior but do not prescribe exact route strings. The paths below are proposed contract names; BKD-25 must reconcile them against implementation and make the route-inventory test authoritative.

| Method and route | Purpose / payload outline | Intended policy |
|---|---|---|
| `POST /api/auth-flow/request-otp` | channel, purpose, identifier; `studentId` for student/peer/enrollment; `purpose=enrollment_phone` additionally requires an active `Authorization: Bearer <enrollment-token>` and E.164 phone target | public OTP allow-list; rate limited; enrollment phone request also requires scoped credential |
| `POST /api/auth-flow/verify-otp` | identifier, purpose, code, and `studentId` for student/peer/enrollment; email enrollment OTP resumes or creates pending state and returns a 24-hour opaque enrollment token; phone enrollment verification requires that token and returns `verified` | public OTP allow-list; rate limited; phone enrollment verification also requires scoped credential |
| `POST /api/auth-flow/sign-in/student` | studentId, email, OTP | public OTP verification; student ID must match the account |
| `POST /api/auth-flow/sign-in/staff` | email and OTP; only lecturer/app-admin/school-admin accounts | public OTP verification; role checked server-side |
| `POST /api/auth-flow/sign-in/queue-admin` | email, OTP and full name | public OTP verification; queue-admin staff flag and name must match |
| `POST /api/auth-flow/sign-in/borrowed-phone` | studentId, phone number and SMS OTP | public OTP verification; number and student ID must match a student account |
| `GET /api/auth-flow/me`, `POST /api/auth-flow/sign-out` | current account / revoke token version | authenticated user |
| `POST /api/students/me/sensitive-data-deletion-request` | authenticated, email-verified student requests sensitive-data deletion; response includes the 30-day purge date | authenticated student, non-revoked token; identity is taken from the token |
| `POST /api/students/:documentId/withdraw` | record student withdrawal to start the 30-day sensitive-data retention period | app admin, matching university admin, or matching branch admin |
| `GET /api/places/detect` | `lat`, `lng` (WGS84); all matching universities and branches, including overlapping/shared sites; scans records in bounded database pages to avoid silently truncating matches | exact public allow-list policy; 10 requests/minute per IP; independent of attendance geofence toggle |
| `GET /api/places/in-bounds` | `countryId`, `lat`, `lng`, `page`, `pageSize`; matching universities in the country, margin-aware and paginated (page size capped at 100) | authenticated, non-revoked account with an explicit account role |
| `GET /api/places/search` | `q`, `page`, `pageSize`; case-insensitive university name/short-name and branch-name search, independently paginated (page size capped at 100) | authenticated, non-revoked account with an explicit account role |
| `POST /api/attendance-sessions/start` | lecturer-owned `lectureDocumentId`; opens a session and returns a rotating Bluetooth token only when required | lecturer or app admin; attendance must be enabled in effective settings |
| `POST /api/attendance-sessions/:documentId/close` | closes the open session | owning lecturer or app admin |
| `GET /api/attendance-sessions/:documentId/bluetooth-token` | current HMAC token; current and previous rotation windows are accepted by the verifier | owning lecturer or app admin; rejected when Bluetooth is not required |
| `POST /api/attendance-sessions/:documentId/check-ins` | required `clientEventId`; signed student check-in evaluated against the session settings snapshot, geofence, Bluetooth and face requirements | authenticated student, non-revoked token, and bound-device signature |
| `POST /api/attendance-sessions/:documentId/check-ins/sync` | signed batch of up to 100 offline check-ins; each event requires a unique `clientEventId`, and retries return the original result | authenticated student, non-revoked token, and bound-device signature |
| `POST /api/attendance-sessions/:documentId/peer-check-ins` | required `clientEventId` and enrolled `guestStudentNumber`; online peer check-in requires the host's own successful check-in, re-runs required checks at selfie time, always requires face, and enforces the per-session cap | authenticated student host, non-revoked token, and bound-device signature |
| `GET /api/records` | paginated lecture roster/status results; filter by `programDocumentId`, `courseDocumentId`, or `lectureDocumentId`; status is `present`, `absent_with_reason`, or `absent_without_reason` | authenticated lecturer scoped to assigned lectures or app admin |
| `GET /api/records/missed-lectures` | paginated missed closed lectures for the authenticated student; pagination applies after attended lectures are excluded | authenticated student; identity is taken from the token |
| `GET /api/records/print` | same scoped roster/status data with student signature media IDs as print-only references | authenticated lecturer scoped to assigned lectures or app admin |
| `GET /api/records/signatures/:signatureId` | authorized local upload bytes for one signature referenced in a scoped printable lecture roster; requires `lectureDocumentId` and `studentDocumentId` query parameters | authenticated lecturer assigned to the lecture or app admin; both document IDs are checked against the scoped roster |

Record-list pagination accepts `pageSize` up to 100 and an offset up to 10,000; invalid or unsafe pagination values are rejected. Record list and missed-list controllers whitelist only record filters and pagination fields; a caller-supplied `userId` is ignored and account identity is taken only from `ctx.state.user`.

Check-in failures have distinct codes for duplicate (`DUPLICATE_CHECKIN`), expired (`SESSION_EXPIRED`), over-cap (`PEER_CHECKIN_LIMIT`) and unsubscribed (`STUDENT_NOT_SUBSCRIBED`) attempts.

Starting a session emits internal Strapi event `attendance.session.started` with the course student user IDs, session/lecture IDs and Bluetooth requirement; accepted check-ins emit internal `attendance.checkin.accepted` and write a separate audit row with method and timestamp only. Peer check-ins use the distinct audit action `attendance.peer-checkin.accepted`. Queue title/requirement changes and queue-entry transitions emit internal `queue:updated` payloads containing queue document ID, title, ordered `{text, order}` requirements, and (for entry transitions only) a minimal entry document ID/position/state; selecting the next entry emits `queue:up-next` with the same bounded queue fields and selected entry. Event-handler exceptions are logged without exception messages and do not change the completed session-start, check-in or queue operation. These are local Strapi eventHub signals only; authenticated main-socket transport is still blocked on BKD-16/SKT-03.
| `POST /api/rooms/:documentId/reuse` | reuse an existing room without changing its creator | scoped lecturer/app admin |
| `GET /api/settings/effective/:branchId`, `GET /api/settings/effective/university/:universityId` | effective values and source level | app admin, university admin, or branch admin scoped to the target |
| `PUT /api/settings/university/:universityId/strictness` | update university attendance strictness settings | app admin or university admin scoped to the target |
| `PUT /api/settings/branch/:branchId/strictness` | update branch attendance strictness settings | app admin, university admin of the parent university, or branch admin scoped to the target |
| `POST /api/queues` | create queue with `queueTitle`, optional `queueRequirements`, branch and date | queue admin of branch or app admin; `global::queue-admin-scope` |
| `PUT /api/queues/:documentId` | update queue title/requirements | queue admin of owning branch or app admin; `global::queue-admin-scope` |
| `GET /api/queues`, `GET /api/queues/:documentId` | list/read queue title and ordered requirements; empty list when none | authenticated queue/student reads; requirements are informational |
| `GET /api/queues/:documentId/entries` | list entries for a queue | `queueAdmin` of the owning branch or `appAdmin`; `global::not-revoked`; `global::has-role`; `global::queue-admin-scope` |
| `GET /api/enrollments/me` | resume/read the pending state bound to the short-lived enrollment credential returned by email OTP verification | `auth:true`, `enrollment-token` strategy, `global::enrollment-token` policy |
| `PUT /api/enrollments/me` | save only full name, university/branch/program/course document IDs, and a signature image file ID; student ID/email/phone cannot be changed here | `auth:true`, `enrollment-token` strategy, `global::enrollment-token` policy |
| `POST /api/enrollments/me/finalize` | verified-phone enrollment plus face vector/model; validates scoped academic relations and student ID uniqueness, encrypts the vector, then creates user/student/template and audit in one transaction | `auth:true`, `enrollment-token` strategy, `global::enrollment-token` policy |
| `POST /api/devices/register` | student registers the first supported public key for the server-generated binding ID | active authenticated student; an existing different key requires admin rebind |
| `POST /api/devices/:userId/rebind` | app admin changes a student's public key, regenerates the binding ID and revokes existing tokens | authenticated app admin; transactionally audited |
| `POST /api/lectures/:documentId/sessions`, `POST /api/sessions/:documentId/close` | start/close and snapshot settings | lecturer of course |
| `POST /api/sessions/:documentId/check-ins`, `POST /api/check-ins/sync` | signed check-in / idempotent offline sync | authenticated student, bound-device signature |
| `GET /api/records`, `GET /api/records/missed-lectures`, `GET /api/records/print` | implemented paginated roster/status, student missed-lecture and print-reference operations | authenticated student or lecturer/app-admin policy, with service-side ownership/scope checks |
| `POST /api/queues/:documentId/join` | idempotently join an open queue; position is assigned transactionally | authenticated, complete student; effective `allowQueueManagement` must be true |
| `GET /api/setings`, `PUT /api/setings` | read/update the single platform settings record under the owner-requested `setings` spelling | app admin; `global::not-revoked` and app-admin role |
| `GET /api/queues/:documentId/entries` | return bounded active queue entries with display-safe student name/number and position/state/time | authenticated queue admin of the queue's branch or app admin; `global::not-revoked`, role and queue-admin scope policies |
| `GET /api/queues/:documentId/position` | read only the authenticated student's active entry | authenticated student; identity is taken from the token |
| `GET /api/queues/:documentId/position` | `queueLength` is the actual number of active waiting/called entries; optional `queueSpeedInMinutes` and `etaMinutes` are returned only when the queue has at least 5 active entries and a completed service speed is available | authenticated student; ETA is `(position - 1) * queueSpeedInMinutes` |
| `POST /api/queues/:documentId/next` | call the first waiting entry if no entry is currently called | queue admin of the queue's branch or app admin |
| `POST /api/queue-entries/:documentId/done` | mark the called entry done and call the next waiting entry in the same transaction | queue admin of the entry's branch or app admin |
| `GET /api/health` | readiness/health without sensitive details | public allow-list |

`queue.requirement` component file: `backend/src/components/queue/requirement.json`. It has `text` (required string, 1-100 characters) and `order` (required integer, 0-based). Queue entity fields are declared in `backend/src/api/queue/content-types/queue/schema.json`.

### Policy invariants

- Only OTP request/verify and their sign-in aliases, rate-limited place detection, and health may be public. All other routes require an explicit policy.
- Derive the acting identity only from the authenticated server context; never trust a body `userId`, `deviceId`, or role.
- Paginate every collection/list endpoint with a bounded maximum page size. Exclude private fields, especially face vectors, OTP hashes, keys, tokens and session secrets.
- Development OTP messaging records only channel and timestamp metadata; recipient addresses and OTP contents are never written to the stub log. Email/SMS provider delivery is not implemented outside the development stub.
- Enrollment issues a cryptographically random 24-hour credential after email OTP verification, stores only its SHA-256 hash, and uses a registered `auth:true` strategy for save/resume/finalize. Phone OTP request and verification require that credential. The numeric face vector is AES-256-GCM encrypted before persistence with `FACE_TEMPLATE_ENCRYPTION_KEY` (base64-encoded 32-byte key); the key is required at runtime and is never stored in the database. Student, user, face-template, audit, and pending-state removal share one transaction; failure must roll back all writes.
- Device registration is student-self-only and accepts one supported public key for the server-generated binding ID; changing an existing key requires the audited app-admin rebind route, which increments tokenVersion.
- Effective settings and role/scope checks are server-side. The client cannot choose required attendance checks or claim another user's scope.
- Face vectors and signature media are eligible for deletion 30 days after the earlier of a verified student request or a scoped administrator withdrawal. Shared signature media is retained for other records while detached from the withdrawn/requesting student. BKD-27 schedules the retention purge every 15 minutes.
- Enrollment email/phone OTP verification and completion, accepted self/peer check-ins, scoped withdrawal, deletion requests and completed purges create audit rows. OTP identifiers/codes, face results/vectors, signatures, GPS coordinates, Bluetooth tokens and keys are excluded from audit payloads.
- Queue join and next/Done operations are transactional. A queue-entry Done operation advances the line atomically; BKD-27 schedules the no-show sweep every 15 seconds and moves called entries to the end using the queue's snapshotted effective wait.
- Strictness update routes persist one scoped `admn-setting` row per policy key and create one audit row in the same transaction. `auditOldValue` records the prior explicit scope values (null when no override existed), `auditNewValue` records the submitted values, and `auditActor` is the authenticated user. Emitting `settings:changed` remains pending the socket client service.
- For session/check-in operations, use the session's immutable settings snapshot; require only the enabled checks, always require the guest face match for peer check-in, and require a device-key signature.
- Keep any unimplemented or unverified route marked planned; this contract is not evidence that implementation or role-permission configuration is complete.

### BKD-28 enforced route policies

Each generated core CRUD action uses Strapi's default authenticated route behavior and has `global::not-revoked` plus `global::has-role`. Empty role lists deny access. The `find` and `findOne` actions below are reads; `create`, `update`, and `delete` are writes.

| Core API route family | Enforced roles and additional policy |
|---|---|
| `/api/admn-settings` | app admin for all actions |
| `/api/attendance-records` | app admin or student may read; students are filtered/checked through `attendanceRecordStudent.studentUser`; all writes are disabled |
| `/api/branches` | app admin for all actions |
| `/api/buildings` | app admin for all actions |
| `/api/countries` | app admin for all actions |
| `/api/courses` | app admin or assigned lecturer may read; app admin or assigned lecturer may create only for their own staff profile; app admin only may update/delete |
| `/api/face-templates` | direct CRUD denied; use an authorized service route |
| `/api/lectures` | app admin for all actions |
| `/api/otp-codes` | direct CRUD denied; auth-flow service only |
| `/api/programs` | app admin for all actions |
| `/api/queues` | app admin, same-branch student, or owning-branch staff user with the queue-admin flag may read; app admin or owning-branch staff user with the queue-admin flag may write |
| `/api/queue-entries` | direct CRUD denied; use queue service routes |
| `/api/rooms` | app admin for all actions |
| `/api/staff-members` | app admin for all actions; authenticated staff roles may only read their own profile |
| `/api/students` | app admin or student may read; students are filtered/checked through `studentUser`; all writes are disabled |
| `/api/towns` | app admin for all actions |
| `/api/universities` | app admin for all actions |

The admin-only/disabled core CRUD policies are fail-closed while the corresponding scoped business workflow routes are absent. They do not imply that planned workflows are implemented. A single staff-member record can carry both lecturer and queue-admin flags for one shared user identity. Auth-flow OTP and sign-in endpoints are the only current `auth: false` routes: each is guarded by `global::public-otp` and the global rate limiter; `/me` and `/sign-out` require authentication, an unrevoked token, and a recognized account role. Settings routes use `global::scoped-to-institution`; university admins are checked against the parent university for branch settings.

App-admin staff-member create/update operations auto-connect a users-permissions account when its normalized email matches the staff-member email and no explicit `staffMemberUser` relation was provided. This supports a lecturer and queue-admin role sharing one linked staff identity without assigning unrelated accounts by name.

Device routes require `global::not-revoked` plus `global::has-role`: student for `/api/devices/register` and app admin for `/api/devices/:userId/rebind`.

`global::device-signed` checks the current user's bound public key and binding ID on self, sync and peer check-in routes. The signature is base64-encoded over UTF-8 lines containing the uppercase HTTP method, request path, recursively key-sorted query JSON, binding ID, and recursively key-sorted body JSON. Ed25519/Ed448 use their native verification algorithm; RSA/ECDSA use SHA-256.
The device registration route requires an active student and an existing backend-generated binding ID. The rebind route requires an app admin, updates the student key and binding ID, increments tokenVersion, and writes old/new key fingerprints (not key material) to the audit log in the same transaction.

The backend adds `X-Request-ID` to each response, formats uncaught errors without production stack traces, and recursively removes face vectors, OTP hashes, private keys, and session secrets. Body parser limits are 1 MiB JSON/text, 56 KiB form data, and 10 MiB per uploaded file (maximum three files). The in-memory IP/path rate limiter allows at most 10 matching requests per minute for OTP and place-detection endpoints.
