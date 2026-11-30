# Campus Backend Schema Inventory

Source root: `niliq/campus-backend/src`. The campus-backend is the read-only starting schema.

Evidence: [schema-file-count.txt](../evidence/G1/schema-file-count.txt). Excluded directories: `node_modules`, `.env*`, `.tmp`, `dist`, `build`, `.cache`. No secret values are reproduced.

## Documented schema count

On-disk `schema.json` count: 17.

## Common implementation

All 17 collections use Strapi core factories: each API folder has a core controller, core service, and core router. No API-local lifecycle files or policy files were found. The route and policy fields below are therefore core-router defaults with no documented custom override.

## Collections

### Admn Setting

- Schema: `niliq/campus-backend/src/api/admn-setting/content-types/admn-setting/schema.json`
- Collection name: `admn_settings`
- Kind: `collectionType`
- Display/singular/plural: `Admn Setting` / `admn-setting` / `admn-settings`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `admnSettingScope`: enumeration, required, enum `[platform|country|university|branch]`
  - `admnSettingKey`: string, required
  - `admnSettingValue`: json, required
  - `admnSettingCountry`: relation (manyToOne -> `api::country.country`)
  - `admnSettingUniversity`: relation (manyToOne -> `api::university.university`)
  - `admnSettingBranch`: relation (manyToOne -> `api::branch.branch`)

### Attendance Record

- Schema: `niliq/campus-backend/src/api/attendance-record/content-types/attendance-record/schema.json`
- Collection name: `attendance_records`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `attendanceRecordOutcome`: enumeration, required, default `absent`, enum `[present|absent]`
  - `attendanceRecordMethod`: enumeration, enum `[self|peer]`
  - `attendanceRecordCheckedInAt`: datetime
  - `attendanceRecordFaceScore`: decimal
  - `attendanceRecordLatitude`: decimal
  - `attendanceRecordLongitude`: decimal
  - `attendanceRecordBleVerified`: boolean, default `false`
  - `attendanceRecordDeviceId`: string
  - `attendanceRecordAbsenceReason`: text
  - `attendanceRecordAbsenceReasonAt`: datetime
  - `attendanceRecordLecture`: relation (manyToOne -> `api::lecture.lecture`, inversedBy `lectureAttendanceRecords`)
  - `attendanceRecordStudent`: relation (manyToOne -> `api::student.student`, inversedBy `studentAttendanceRecords`)
  - `attendanceRecordHostStudent`: relation (manyToOne -> `api::student.student`)

### Branch

- Schema: `niliq/campus-backend/src/api/branch/content-types/branch/schema.json`
- Collection name: `branches`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `branchName`: string, required
  - `branchIsMain`: boolean, default `false`
  - `branchGeofence`: json
  - `branchUniversity`: relation (manyToOne -> `api::university.university`, inversedBy `universityBranches`)
  - `branchTown`: relation (manyToOne -> `api::town.town`, inversedBy `townBranches`)
  - `branchBuildings`: relation (oneToMany -> `api::building.building`, mappedBy `buildingBranch`)

### Building

- Schema: `niliq/campus-backend/src/api/building/content-types/building/schema.json`
- Collection name: `buildings`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `buildingName`: string, required
  - `buildingGeofence`: json
  - `buildingBranch`: relation (manyToOne -> `api::branch.branch`, inversedBy `branchBuildings`)
  - `buildingRooms`: relation (oneToMany -> `api::room.room`, mappedBy `roomBuilding`)

### Country

- Schema: `niliq/campus-backend/src/api/country/content-types/country/schema.json`
- Collection name: `countries`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `countryName`: string, required, unique
  - `countryCode`: string, maxLength 3, unique
  - `countryGeofence`: json
  - `countryTowns`: relation (oneToMany -> `api::town.town`, mappedBy `townCountry`)
  - `countryUniversities`: relation (oneToMany -> `api::university.university`, mappedBy `universityCountry`)

### Course

- Schema: `niliq/campus-backend/src/api/course/content-types/course/schema.json`
- Collection name: `courses`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `courseCode`: string, required
  - `courseTitle`: string, required
  - `courseYear`: integer, minimum 1
  - `courseProgram`: relation (manyToOne -> `api::program.program`, inversedBy `programCourses`)
  - `courseLecturer`: relation (manyToOne -> `api::staff-member.staff-member`, inversedBy `staffMemberCourses`)
  - `courseLecturesByLecturer`: json
  - `courseLectures`: relation (oneToMany -> `api::lecture.lecture`, mappedBy `lectureCourse`)
  - `courseStudents`: relation (manyToMany -> `api::student.student`, mappedBy `studentCourses`)

### Face Template

- Schema: `niliq/campus-backend/src/api/face-template/content-types/face-template/schema.json`
- Collection name: `face_templates`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `faceTemplateVector`: json, required, private
  - `faceTemplateModel`: string
  - `faceTemplateVersion`: integer, default 1
  - `faceTemplateStudent`: relation (oneToOne -> `api::student.student`, inversedBy `studentFaceTemplate`)

### Lecture

- Schema: `niliq/campus-backend/src/api/lecture/content-types/lecture/schema.json`
- Collection name: `lectures`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `lectureNumber`: integer, required, minimum 1
  - `lectureCode`: string
  - `lectureTitle`: string
  - `lectureDate`: date, required
  - `lectureSessionState`: enumeration, required, default `scheduled`, enum `[scheduled|attendance_open|closed]`
  - `lectureAttendanceOpenedAt`: datetime
  - `lectureAttendanceClosedAt`: datetime
  - `lectureCourse`: relation (manyToOne -> `api::course.course`, inversedBy `courseLectures`)
  - `lectureLecturer`: relation (manyToOne -> `api::staff-member.staff-member`, inversedBy `staffMemberLectures`)
  - `lectureRoom`: relation (manyToOne -> `api::room.room`)
  - `lectureBuilding`: relation (manyToOne -> `api::building.building`)
  - `lectureBranch`: relation (manyToOne -> `api::branch.branch`)
  - `lectureAttendanceRecords`: relation (oneToMany -> `api::attendance-record.attendance-record`, mappedBy `attendanceRecordLecture`)

### OTP Code

- Schema: `niliq/campus-backend/src/api/otp-code/content-types/otp-code/schema.json`
- Collection name: `otp_codes`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `otpCodeChannel`: enumeration, required, enum `[email|sms]`
  - `otpCodePurpose`: enumeration, required, enum `[student_login|staff_login|peer_login|enrollment]`
  - `otpCodeTarget`: string, required
  - `otpCodeHash`: string, required, private
  - `otpCodeExpiresAt`: datetime
  - `otpCodeConsumedAt`: datetime
  - `otpCodeAttempts`: integer, default 0

### Program

- Schema: `niliq/campus-backend/src/api/program/content-types/program/schema.json`
- Collection name: `programs`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `programName`: string, required
  - `programCode`: string
  - `programUniversity`: relation (manyToOne -> `api::university.university`, inversedBy `universityPrograms`)
  - `programCourses`: relation (oneToMany -> `api::course.course`, mappedBy `courseProgram`)

### Queue

- Schema: `niliq/campus-backend/src/api/queue/content-types/queue/schema.json`
- Collection name: `queues`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `queueName`: string, required
  - `queueDate`: date, required
  - `queueState`: enumeration, required, default `open`, enum `[open|paused|closed]`
  - `queueNoShowMinutes`: decimal, minimum 0
  - `queueBranch`: relation (manyToOne -> `api::branch.branch`)
  - `queueCreatedBy`: relation (manyToOne -> `api::staff-member.staff-member`)
  - `queueEntries`: relation (oneToMany -> `api::queue-entry.queue-entry`, mappedBy `queueEntryQueue`)

### Queue Entry

- Schema: `niliq/campus-backend/src/api/queue-entry/content-types/queue-entry/schema.json`
- Collection name: `queue_entries`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `queueEntryPosition`: integer, required
  - `queueEntryState`: enumeration, required, default `waiting`, enum `[waiting|called|done|skipped]`
  - `queueEntryJoinedAt`: datetime
  - `queueEntryCalledAt`: datetime
  - `queueEntryDoneAt`: datetime
  - `queueEntryRequeueCount`: integer, default 0
  - `queueEntryQueue`: relation (manyToOne -> `api::queue.queue`, inversedBy `queueEntries`)
  - `queueEntryStudent`: relation (manyToOne -> `api::student.student`, inversedBy `studentQueueEntries`)
  - `queueEntryServedBy`: relation (manyToOne -> `api::staff-member.staff-member`)

### Room

- Schema: `niliq/campus-backend/src/api/room/content-types/room/schema.json`
- Collection name: `rooms`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `roomName`: string, required
  - `roomGeofence`: json
  - `roomGeofenceSource`: enumeration, enum `[owner|lecturer]`
  - `roomBuilding`: relation (manyToOne -> `api::building.building`, inversedBy `buildingRooms`)
  - `roomBoundBy`: relation (manyToOne -> `api::staff-member.staff-member`)

### Staff Member

- Schema: `niliq/campus-backend/src/api/staff-member/content-types/staff-member/schema.json`
- Collection name: `staff_members`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `staffMemberFullName`: string, required
  - `staffMemberEmail`: email, required, unique
  - `staffMemberIsLecturer`: boolean, default `false`
  - `staffMemberIsQueueAdmin`: boolean, default `false`
  - `staffMemberIsAppAdmin`: boolean, default `false`
  - `staffMemberUser`: relation (oneToOne -> `plugin::users-permissions.user`)
  - `staffMemberUniversity`: relation (manyToOne -> `api::university.university`)
  - `staffMemberBranch`: relation (manyToOne -> `api::branch.branch`)
  - `staffMemberCourses`: relation (oneToMany -> `api::course.course`, mappedBy `courseLecturer`)
  - `staffMemberLectures`: relation (oneToMany -> `api::lecture.lecture`, mappedBy `lectureLecturer`)

### Student

- Schema: `niliq/campus-backend/src/api/student/content-types/student/schema.json`
- Collection name: `students`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `studentNumber`: string, required
  - `studentFullName`: string
  - `studentEmail`: email, required
  - `studentPhone`: string
  - `studentEnrollmentState`: enumeration, required, default `in_progress`, enum `[in_progress|complete]`
  - `studentDeviceId`: string, private
  - `studentSignature`: media, multiple false, allowedTypes `[images]`
  - `studentUser`: relation (oneToOne -> `plugin::users-permissions.user`)
  - `studentUniversity`: relation (manyToOne -> `api::university.university`)
  - `studentBranch`: relation (manyToOne -> `api::branch.branch`)
  - `studentProgram`: relation (manyToOne -> `api::program.program`)
  - `studentCourses`: relation (manyToMany -> `api::course.course`, inversedBy `courseStudents`)
  - `studentEnrolledBy`: relation (manyToOne -> `api::staff-member.staff-member`)
  - `studentFaceTemplate`: relation (oneToOne -> `api::face-template.face-template`, mappedBy `faceTemplateStudent`)
  - `studentAttendanceRecords`: relation (oneToMany -> `api::attendance-record.attendance-record`, mappedBy `attendanceRecordStudent`)
  - `studentQueueEntries`: relation (oneToMany -> `api::queue-entry.queue-entry`, mappedBy `queueEntryStudent`)

### Town

- Schema: `niliq/campus-backend/src/api/town/content-types/town/schema.json`
- Collection name: `towns`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `townName`: string, required
  - `townGeofence`: json
  - `townCountry`: relation (manyToOne -> `api::country.country`, inversedBy `countryTowns`)
  - `townBranches`: relation (oneToMany -> `api::branch.branch`, mappedBy `branchTown`)

### University

- Schema: `niliq/campus-backend/src/api/university/content-types/university/schema.json`
- Collection name: `universities`
- Kind: `collectionType`
- Draft and publish: `false`
- Lifecycles: none
- Route: core router
- Policies: none local
- Controller: core controller
- Service: core service
- Attributes:
  - `universityName`: string, required
  - `universityShortName`: string
  - `universityType`: enumeration, required, default `university`, enum `[university|college|university_college|institute|other]`
  - `universityGeofence`: json
  - `universityCountry`: relation (manyToOne -> `api::country.country`, inversedBy `countryUniversities`)
  - `universityBranches`: relation (oneToMany -> `api::branch.branch`, mappedBy `branchUniversity`)
  - `universityPrograms`: relation (oneToMany -> `api::program.program`, mappedBy `programUniversity`)
