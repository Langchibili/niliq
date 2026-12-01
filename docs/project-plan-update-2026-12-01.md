# Project plan update - 2026-12-01 (attendance policy settings and flow)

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
