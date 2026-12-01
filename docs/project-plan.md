# Campus Attendance & Queue Platform: Project Plan

Nov 26, 2026 · @lang

## 1. Overview and vision

This platform lets African universities and colleges take verified attendance and run student service queues from phones and PCs, with each institution, branch and lecturer keeping its own way of working.

It has two independent functions:

- **Attendance:** a lecturer geofences a room and starts a session. Students check in only if three checks pass: they are on campus (GPS), in the room (lecturer's Bluetooth), and are who they claim to be (face match). Students without smartphones check in on a classmate's phone using their student ID and face.
- **Queues:** an admin creates a named queue for a branch (for example, registration). Students join from their app and are served in order; the admin marks each student done and the next is called.

**Target market:** universities, university colleges, colleges and institutes in Africa, where feature phones, patchy data and printed attendance sheets are still common. Many schools will want printed attendance sheets with student signatures, so enrollment captures one.

**Product shape:** two Expo (React Native) mobile apps (student; admin/lecturer), a Next.js web frontend for admins and lecturers, and a Strapi backend on MySQL.

## 2. Scope

The MVP covers geofenced, face-verified attendance and the queue module; continuous attendance tracking is explicitly deferred.

**In the MVP**

- Country, town, university, branch, building and room hierarchy, all geofenced
- Auto-detection of university and campus from the phone's location, with manual override
- Student enrollment: student ID, face vector, signature, program and course selection
- Lecturer room geofencing (walk the edges) or choosing a saved room
- Attendance sessions with GPS, Bluetooth and face checks, plus peer check-in
- Programs, courses and lectures with lecturer history preserved
- Absence reasons with warning/red colour coding
- Queue management with auto-skip timeout
- Admin web frontend with attendance viewing and printing
- Layered settings (admn settings, country, university, branch)
- Email OTP login, SMS OTP on borrowed phones, one-year sessions

**Not in the MVP (future features only):** ongoing attendance taking that measures how many hours a student actually spends in a lecture. It must appear only under future features in this documentation.

## 3. Users, roles and apps

Three front ends serve four kinds of users; the same admin app is used by you (the owner) to geofence institutions and by lecturers to run classes.

| Role | What they do | Where |
| --- | --- | --- |
| Student | Enroll, check in, see own attendance (webview), write absence reasons, join queues | Student Expo app |
| Lecturer | Geofence or pick a room, set lecture code/title, start attendance, view records | Admin/lecturer Expo app; Next.js web |
| Queue admin | Create and run queues, mark students done. Signs in with email OTP and full name only | Admin Expo app; Next.js web |
| App admin (owner) | Geofence countries, towns, universities, branches, buildings, rooms; manage courses and settings | Admin Expo app; Next.js web |

**Login choices on the admin app:** the front screen offers "Lecturer" and "App admin". Both send an email OTP.

**Shared identity:** if a queue admin's email matches a lecturer account, both roles sit on one account. On the web, such a user sees two options after sign-in: *See lecture attendances* or *Manage queues*.

**Apps stay light:** the mobile apps are utilities. Detailed attendance data is on the web, or opened in a webview inside the app (for lecturers and for students viewing their own records).

## 4. Tech stack and architecture

The product is three front ends on one Strapi backend, with two socket layers carrying live location and attendance events.

- **Student and admin/lecturer apps:** Expo (React Native). The admin app is shared by lecturers and by you for geofencing.
- **Admin web frontend:** Next.js, for queues and attendance information.
- **Backend:** Strapi with MySQL.
- **Main socket:** connects the Strapi backend to all front ends.
- **Device-socket server:** connects the native apps to the main socket, so each phone's location capture is saved to the right student, admin or lecturer account.
- **On-device face matching:** Google ML Kit plus a lightweight model (see section 9).

&#91;embedded content: architecture · 3 clients, 2 socket layers, backend\]

Native apps reach the main socket through the device-socket server; the web app connects to the main socket directly.

## 5. Data model

The schema has a geofenced place chain (country down to room) and an academic chain (program, course, lecture); students, queues and settings attach to them.

&#91;embedded content: data model · places and academics\]

A country has towns and universities. A university has branches, a branch sits in a town (possibly a different town from the main campus), and buildings and rooms sit under branches. A university has a type from a fixed list: university (the default), college, university college, institute, and others.

| Entity | Relates to |
| --- | --- |
| Student | University and branch; student ID; program; subscribed courses; face vector; signature |
| Course | Program; lecturer; year-specific code (for example P310, DS210) |
| Lecture | Course; numbered ID (1, 2, 3...); room, building and branch; lecturer; date; date and time attendance was taken |
| Absence reason | Student and lecture; written by the student |
| Queue | Branch or campus; date; name; no-show wait |
| Settings | admn settings, then country, university, branch (most local wins) |

## 6. Geofencing

Every level of the hierarchy that has a physical footprint carries a boundary polygon, so the app can place a student at the right town, university, branch and room.

**Who draws what**

- **Owner (app admin):** countries, towns, universities, branches and buildings. Rooms are also bound by the owner where convenient.
- **Lecturers:** can add or bind rooms too. Rooms saved by one lecturer can be reused by others.

**Room geofencing by walking the edges**

1. The lecturer opens room geo-fence mode.
2. They walk the room's perimeter. The app draws the boundary live from location updates.
3. A **Pin** button lets them mark a corner explicitly; without pinning, the boundary builds automatically from the track.
4. They name the room using the building and room pattern, for example "Humanities Building, Room 1", and save it to the backend.

**Alternative:** pick an existing room from the saved list.

**Auto-detection on the student app**

- With location on, the app matches the phone to a university and branch. If several institutions share a building, it lists all of them.
- If nothing matches, it lists every university in the country that is in-bounds, plus a search box.
- Even after auto-detection, the app always shows **Select another university** and **Select another campus** buttons.

**Naming:** every branch is shown as `<branch or city name> campus`, including branches in other towns.

**Practical notes:** indoor GPS can drift 50 to 100 metres, so campus and branch boundaries should be generous. Room-level proof comes from the lecturer's Bluetooth signal, not GPS alone.

## 7. Student onboarding and enrollment

An account exists only if the face vector is stored; any interruption before that leaves no account and the student resumes from "Set up attendance profile".

**Flow on the student's own phone**

1. Location is allowed; the app shows the detected university and campus, or a searchable list if none is detected.
2. The student enters their school-issued student ID.
3. An account tied to that ID is auto-generated and loaded, with relations to the university and branch.
4. The student verifies by email OTP.
5. The front camera captures the face; the app builds the face vector and stores it on the account.
6. The student draws their signature on a canvas (some schools print attendance sheets).
7. The student picks their program, then selects the courses they will take.

**Enrollment on another person's phone:** a student can use someone else's phone to enroll by entering their own student ID, then completing the face capture and the rest of setup there. A class rep, department admin or lecturer can also run "Enrollment Mode" for students who have no smartphone. Authentication on a borrowed phone uses an SMS OTP (see section 8).

**Storage rule:** store the face vector, not the raw selfie, wherever possible. Biometric data is sensitive, and Zambia's Data Protection Act applies; the terms must state how it is used and deleted.

**Fallbacks:** account creation is atomic with vector storage; a half-finished setup is discarded or resumable; failed camera or low-light capture offers retry with guidance.

## 8. Authentication

Email OTP is the default; SMS OTP is used only when someone signs in on a phone that is not theirs; sessions last one year.

| Situation | Method |
| --- | --- |
| Student signs in on own phone | Student ID plus email OTP |
| Student uses another person's phone | SMS OTP to the student's own number |
| Lecturer or app admin | Email OTP |
| Queue admin | Email OTP, full name only |

- **Session length:** tokens do not expire for one year, to avoid SMS/email fees and repeated re-authentication.
- **Rule for students:** a student who is not logged in must enter the emailed OTP even though they have a student ID.
- **Device binding (recommended):** tie one student account to one physical device for normal use, so one student cannot check in friends from their own phone. Borrowed-phone check-in is the controlled exception, via peer check-in.

## 9. Attendance flow

A student is marked present only when GPS, Bluetooth and face checks all pass inside an open lecture session.

**Lecturer side**

1. Choose or geofence the room.
2. Enter the lecture code or title.
3. Tap **Start attendance taking**. This opens the window in which students can check in and implies the lecture is ongoing.
4. The student apps receive a notification to start taking attendance.
5. The lecturer's phone broadcasts a Bluetooth signal with a session ID that rotates every 30 to 60 seconds. On iPhone the app must stay open on screen during check-in.

**Student side**

1. **GPS:** the phone is inside the campus/room boundary.
2. **Bluetooth:** the app detects the lecturer's live signal, typically within 10 to 30 metres.
3. **Face:** a liveness prompt (for example, blink twice) and a selfie; the on-device vector must match the enrolled vector at about 80% similarity (the workable range is 75 to 85%).
4. Attendance is logged to the backend.

**Each lecture record stores:** its numbered ID within the course, the date, the date and time attendance was taken, the room, building, university branch, and the lecturer.

**Face matching:** run on-device with Google ML Kit for detection and liveness, and a lightweight model such as MobileFaceNet (TensorFlow Lite) for the vector. This is free per scan, works offline and keeps photos on the phone.

## 10. Peer check-in

Students with feature phones check in on a classmate's smartphone using their student ID and a live face match, so no extra hardware is needed.

1. The host student (Student A) is inside the class with GPS and the lecturer's Bluetooth verified.
2. Student A taps **Check in a classmate** and hands over the phone.
3. Student B types their student ID; the app fetches only B's face vector (about 512 bytes), or uses a roster cached before class.
4. B completes the liveness prompt and selfie.
5. At 80% or higher, B's attendance is logged and B's vector is wiped from A's phone memory.

**Safeguards**

- Re-verify the lecturer's Bluetooth signal and GPS at the moment of B's selfie, so nobody can check in a friend remotely.
- Cap peer check-ins per phone per session (suggested 3 to 5).
- Never store B's photo or vector on A's phone; keep it in memory for seconds only.
- Offline roster caching: download encrypted vectors for the enrolled class on campus Wi-Fi, check in offline, and sync logs when the phone reconnects.
- Optional SMS receipt to the feature phone when marked present.

The feature phone's own Bluetooth is not used: it cannot prove who is holding it.

## 11. Programs, courses and lectures

The structure is program, then courses, then lectures: a program has courses and a course has lectures.

- **Courses and codes:** courses carry year-specific codes, for example P310 (Programming, year 1), P320 (Programming, year 2) and DS210 (Data Structures, year 1). Any admin or lecturer can create a course code and entry; only app admins can edit it afterwards. Each course relates to a lecturer and a program.
- **Student subscription:** during onboarding a student selects their program, then the courses they will take.
- **Lecture numbering:** lectures within a course have simple numbered IDs: 1, 2, 3, and so on.
- **Lecturer changes:** when a course's lecturer changes, past lectures keep showing the original lecturer so the school knows who taught what. The backend keeps a JSON record per lecturer, for example `lecturesByLecturer: [lecture IDs]`, which is written when the relation changes.
- **Missed lectures:** a subscribed student can see which lectures they missed, for courses where attendance was taken.

**Absence reasons and colour coding**

| Student status | Colour on the lecturer's screen |
| --- | --- |
| Present | Normal |
| Absent with a reason written in the app | Warning colour |
| Absent with no reason | Red |

## 12. Queue management

Queues are a separate function from attendance: an admin runs the line, students join it from their phones.

1. An admin creates a queue, names it (for example "Registration") and assigns it to a branch or campus.
2. Students at that branch see the queue in their app and join if they have something to do that day. Each gets a queue position.
3. A staff member serves the student at the front (registration or other admin work).
4. The admin clicks **Done** next to that student's ID, and the next student is shown as up next.

**No-show handling:** the admin waits a set time for the next student. If the student does not arrive, they are removed and pushed to the end of the queue, so someone who joins from far away does not hold up the line. The default wait is **0.5 minutes**, set in admn settings and overridable per branch or university.

**Records:** each queue has a date. Queue admins are accounts created with email (OTP) and full name only, and link to a lecturer account when the email matches.

## 13. Admin web frontend

Admins mostly work on PCs, so the Next.js web app is the main place to run queues and read attendance data.

- Sign in with email OTP. Users with both queue and lecturer roles choose **See lecture attendances** or **Manage queues**.
- Queue management: create queues, see the live line, mark students done.
- Attendance: browse by program, course and lecture; see present, absent-with-reason (warning) and absent-without-reason (red) at a glance.
- Printing: printable attendance sheets for schools that need paper, including each student's captured signature.
- The same views open inside the mobile apps as webviews, so the apps stay thin.

## 14. Settings hierarchy

Settings cascade so that the most local level wins: branch overrides university, which overrides country, which overrides the platform-wide admn settings.

| Level (highest precedence first) | Who sets it | Example |
| --- | --- | --- |
| Branch | Branch admin | Queue wait of 1 minute for one campus |
| University | University admin | Institution-wide attendance threshold |
| Country | Owner | Default language or rules for a country |
| admn settings | Owner | Queue no-show wait default: 0.5 minutes |

**Naming:** the top level is spelled exactly "admn settings" so it does not clash with Strapi's own Admin settings entry.

**Why:** each school or branch has its own way of working and identity, so any behaviour that varies, such as the queue wait, is a setting that can be overridden at each level.

## 15. Security, anti-cheating and privacy

The layered checks are what make shared-phone and remote check-in safe; each threat below has a matching control.

| Threat | Control |
| --- | --- |
| Faking GPS from home | Lecturer Bluetooth proof; detect mock-location flags and developer mode on Android |
| Replaying the lecturer's Bluetooth signal | Session ID rotates every 30 to 60 seconds |
| Checking in a friend | Face match with liveness (blink or head turn) |
| Photo or screen held up to the camera | Active liveness prompt |
| Remote check-in via a peer phone | Re-verify GPS and Bluetooth at selfie time; per-phone peer cap |
| Bringing two phones | Device binding of one account to one phone |
| Leaking face data | Store vectors only, encrypt, wipe peers' vectors from memory |

**Privacy:** biometric data needs a clear consent screen and terms covering use, retention and deletion, in line with Zambia's Data Protection Act and the laws of each country you launch in.

**Permissions:** active check-in needs only "While using the app" location, which users trust more than "Always".

## 16. Fallbacks and error handling

Every multi-step flow must end in a clean state: complete, resumable or rolled back.

- **Enrollment interrupted:** no vector stored means no account; the student sees "Set up attendance profile" to resume.
- **No location match:** show all in-bounds universities for the country plus search.
- **Wrong auto-detection:** always offer Select another university and Select another campus.
- **Poor connectivity:** cache rosters and vectors before class; queue attendance logs on the device and sync on reconnect.
- **Face check fails:** retry with lighting and angle tips; allow a limited number of attempts, then notify the lecturer.
- **Bluetooth or permission denied:** explain which permission is missing and how to enable it.
- **Lecturer's phone locked (iPhone):** warn the lecturer to keep the app open on screen during check-in.
- **Queue no-show:** move the student to the end after the configured wait.

## 17. Open questions and risks

These points are not settled in your notes and need a decision before build.

- [ ] **Permission levels below the owner:** are there separate university-admin and branch-admin roles, or only app admins, lecturers and queue admins? This plan assumes the first for settings.
- [ ] **SMS provider and cost:** which provider covers Zambia and other target countries, and who pays for borrowed-phone OTPs?
- [ ] **Device binding vs borrowed phones:** one account per phone conflicts with students enrolling or signing in elsewhere. Confirm that peer check-in and SMS sign-in are the only exceptions.
- [ ] **Face threshold:** start at 80% and tune with real classroom data; decide the retry limit.
- [ ] **iPhone Bluetooth broadcasting:** the lecturer's app must stay open on screen; confirm this is acceptable for lecturers with iPhones.
- [ ] **Roster caching:** which students' vectors are downloaded before class, and how long they are kept.
- [ ] **Data retention:** when are vectors and signatures deleted (graduation, withdrawal, request)?
- [ ] **Legal review:** data protection requirements per launch country, beginning with Zambia.
- [ ] **Signature use:** printed on sheets only, or also checked at check-in?

## 18. Build roadmap and future features

Build the data foundation and geofencing first, then attendance, then queues, because attendance depends on every layer beneath it.

1. **Foundation:** Strapi on MySQL with the full hierarchy, settings cascade, email OTP and one-year sessions; admin app with geofencing tools for countries, towns, universities, branches, buildings and rooms.
2. **Student enrollment:** location-based university and campus detection, student ID account creation, face vector, signature, program and course selection, with atomic setup and resume.
3. **Attendance core:** lecturer room mapping, lecture start, main socket plus device-socket server, student notifications, GPS plus Bluetooth plus face check-in.
4. **Peer and shared-phone flows:** peer check-in, SMS OTP sign-in, enrollment mode, offline roster caching.
5. **Records and web:** lecture history with lecturer-change preservation, absence reasons and colour coding, Next.js attendance views, printable sheets with signatures.
6. **Queues:** queue creation, student joining, done and next, no-show timeout and its settings.
7. **Hardening and pilot:** anti-spoofing checks, privacy terms, a pilot at one university branch.

**Future features (not in the MVP)**

- Ongoing attendance taking that calculates the hours a student spends in each lecture.


> UPDATE 2026-12-01: attendance policy settings and flow changed. Read docs/project-plan-update-2026-12-01.md; where it differs from this plan, the update wins.
