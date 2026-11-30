# Project Plan Digest

Source: `niliq/docs/project-plan.md`.

## Entities and relations

### Place chain

- Country has towns and universities.
- Town belongs to a country and contains branches.
- University belongs to a country, has a university type, and has branches and programs.
- Branch belongs to a university and optionally a town, belongs to a named campus, and has buildings.
- Building belongs to a branch and has rooms.
- Room belongs to a building and may be owner-bound or lecturer-bound.

### Academic chain

- Program belongs to a university and has courses.
- Course belongs to a program, has a year-specific code and lecturer, tracks lectures-by-lecturer, and has subscribed students.
- Lecture belongs to a course and belongs to room, building, branch and lecturer.
- Each lecture has a sequence number, date, session state, and attendance records.

### Users and records

- Student belongs to university, branch and program; has student ID, courses, device binding, signature and face vector.
- Staff member can be lecturer, queue admin and/or app admin.
- Attendance record belongs to a lecture and student, plus an optional host student for peer check-in.
- Absence reason is represented by a student and lecture with written reason data.
- Queue belongs to a branch and date, with a name and no-show wait.
- Queue entry belongs to a queue and student and tracks position and state.
- OTP code identifies a channel, purpose and target.
- Settings exist at platform, country, university and branch scope.

## Primary flows

1. Student location detection and enrollment: university/campus, student ID, email OTP, face vector, signature, program and courses.
2. Attendance: lecturer chooses/geofences room and opens lecture; student passes GPS, Bluetooth and face; peer flow rechecks at selfie time.
3. Records: present and absence states feed programme/course/lecture views and printable sheets.
4. Queues: branch queue creation, joining, ordered service, Done/next, and no-show requeue.

## Key numbers

- Face threshold: 80%; workable 75-85%.
- Face retries: 3 suggested.
- Bluetooth rotation: 30-60 seconds; initial 45 seconds.
- Bluetooth proximity: typically 10-30 metres; RSSI cutoff unresolved.
- Indoor GPS drift: 50-100 metres.
- OTP: 6 digits, 10-minute expiry, 3 attempts.
- Session: 365 days.
- Peer check-in cap: 3-5 suggested; 3 recommended.
- Queue no-show default: 0.5 minutes.
- Roster retention: unresolved; recommended 24 hours after session or sign-out.
- Vector: 512-byte design suggestion; actual representation unresolved.
