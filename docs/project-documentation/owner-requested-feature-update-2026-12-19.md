# Owner requested feature update - 2026-12-19

Source: owner directive `TASK D-OWNER-REQUESTS-01` (CLEARED by owner fast mode, DEC-032). This document records implementation-facing facts and pending work. It is not evidence that pending behavior is implemented or permission-granted.

## Settings API and content-type naming

- The canonical content-type UID is `api::admn-setting.admn-setting`.
- The generated core API path is `/api/admn-settings`; custom effective-settings routes are under `/api/settings/...`.
- The compatibility API remains backed by `admn-setting`; the owner-requested single platform record is exposed at `api::setings.setings` and `GET/PUT /api/setings`.
- Country, town, university and branch schemas mirror the effective setting keys as nullable/real override fields while retaining the compatibility key/value rows.
- The platform scope name is exactly `admn settings`.
- The supported cascade is `branch > university > town > country > admn settings (platform)`.
- Only `null` or an unset value falls through. Explicit `false` and numeric `0` are retained.
- Implemented effective keys include `allowAttendanceTaking`, `allowQueueManagement`, `takeAttendanceWithoutGeofencingVenue`, `takeAttendanceWithoutBluetooth`, `takeAttendanceWithoutImageRecognition`, `queueNoShowWaitMinutes`, `bleRotationIntervalSeconds`, `attendanceSessionMaxDurationMinutes`, `faceSimilarityThresholdPercent`, `faceRetryLimit`, and `peerCheckInCap`.
- Source evidence: `backend/src/api/admn-setting/routes/admn-setting.ts`, `backend/src/api/settings/routes/settings.ts`, `backend/src/utils/settings-resolver.ts`, and `docs/api-contract.md`.

## Queue service speed, ETA, and progress

- A queue entry is ordered by `queueEntryPosition`; active states are `waiting` and `called`.
- Queue join appends the student to the end of the active line. `Done` advances the line transactionally. `Next` calls the earliest waiting entry.
- The implemented no-show behavior moves a called entry to the end after the effective `queueNoShowWaitMinutes`; the scheduled sweep runs every 15 seconds.
- The web queue manager shows `NOW SERVING`, a no-show countdown, active position, waiting position, and `Done`. The student app requests open queues from the backend, joins with its authenticated student token, and refreshes the student's position every 10 seconds.
- The student app stores the sign-in JWT with Expo SecureStore. The queue screen shows the current position and a progress bar relative to the active queue length: red by default, yellow at 25%, blue at 50%, and green at position 1. The 25%/50% boundaries and the 4-of-100 example are covered by a focused test. It displays the backend's ETA in minutes when available; it does not invent an ETA when the backend omits one.
- Student sign-in uses the OTP request/verify endpoints. Enrollment remains a separate mock flow and is not end-to-end account creation.
- Attendance and missed-lecture screens remain demo-only: missed lectures are hard-coded and saving a reason only validates local UI state. They are not live backend records or attendance submissions.
- `queueSpeedInMinutes` is stored on a queue. After a `called` entry completes with `Done`, the latest measured service duration replaces it only when the queue had at least 5 active entries at completion.
- Backend ETA is `(position - 1) * queueSpeedInMinutes`. It is omitted when the speed is unavailable or the queue is below 5 active entries; no client or server estimate is fabricated.
- The ETA shown to the student is time in minutes, not an ETA percentage. The progress percentage describes movement toward first position.
- Source evidence: `backend/src/api/queue-entry/services/queue-entry.ts`, `backend/src/utils/queue-no-show.ts`, `frontend/components/queue-manager.jsx`, `niliqstudent/src/app/queues.tsx`, `niliqstudent/src/services/student-api.ts`, `niliqstudent/src/app/attendance.tsx`, `niliqstudent/src/app/missed.tsx`, and `docs/api-contract.md`.

## Public and authenticated permission scope

- Public unauthenticated routes are the OTP request/verify and sign-in flows guarded by `auth: false` plus `global::public-otp`, and place detection guarded by `global::public-place-detection`.
- The OTP and place routes are public; they must remain rate-limited and must not expose account-enumeration or institution data.
- `/auth-flow/me` and `/auth-flow/sign-out` require authentication, `global::not-revoked`, and a recognized account role.
- Queue join and position require an unrevoked authenticated `student`.
- Queue entries, next, and Done require `queueAdmin` or `appAdmin`, with queue-admin scope checks where configured.
- Effective university/branch settings require `appAdmin`, `universityAdmin`, or `branchAdmin`, plus institution scope.
- The core `/api/admn-settings` CRUD family is app-admin-only.
- Direct `/api/queue-entries` CRUD is denied; use queue workflow routes.
- Permission policy implementation is source-based. Public and Authenticated Strapi role grants were saved and reloaded on 2026-12-19; Admin and Super Admin were not changed. Exact selected actions and verification limits are in the [runtime permission evidence](../evidence/superagent/20261219-runtime-permissions-verification.log).
- Source evidence: `backend/src/api/auth-flow/routes/auth-flow.ts`, `backend/src/api/places/routes/places.ts`, `backend/src/api/queue-entry/routes/custom-queue-entry.ts`, `backend/src/api/admn-setting/routes/admn-setting.ts`, `backend/src/api/settings/routes/settings.ts`, and `docs/api-contract.md`.

## Distinct Metro ports

- The `niliqstudent` `npm start` script now runs Metro on port `8081`; the `niliqadmin` `npm start` script now runs Metro on port `8082`.
- The scripts are configured in each app's `package.json`; the admin Android script explicitly passes `--port 8082` as well. On 2026-12-19, both `/status` endpoints returned `packager-status:running` simultaneously. Student home, sign-in, queue, attendance, enrollment, and missed-lecture screens were visually reached. The admin dev client was redirected from its saved 8081 URL to `http://192.168.43.207:8082`; its Lecturer/App admin choices and sign-in screen loaded. Queue administration is web-only. The admin UI is therefore reached, but authenticated flows and deeper admin actions remain unverified.
- Requirement for implementation is to avoid simultaneous port reuse and preserve the existing backend/socket/frontend ports: `1387`, `3014`, `3005`, and `3008`.

## App-flow verification boundaries

- Student sign-in and queue access require an existing eligible student plus a delivered OTP. The queue screen uses the backend list/join/position API in source and renders the position progress bar/optional backend ETA, but no real student login, queue join, or backend queue-progress result was verified. Account creation was not completed; enrollment currently stops at an eight-step UI flow and is not end-to-end account creation.
- The student attendance and missed-lecture pages are mock-only, including hard-coded lecture rows and local-only reason validation.
- The admin app's course, geofence, strictness, and attendance pages are mock-only; their save actions do not persist to Strapi. Queue administrators use the web frontend, not the admin mobile app.

## Live runtime and role-permission verification

- Backend `1387`, main socket `3005`, device socket `3008`, frontend `3014`, student Metro `8081`, and admin Metro `8082` were live during the 2026-12-19 checks. Backend `/admin/init`, main/device `/health`, frontend `/`, and both Metro `/status` endpoints returned HTTP 200.
- The backend startup log reports `[socket-bridge] connected to main socket`, the main socket logs `[main-socket] backend bridge connected`, and the device socket logs its connection to main. Device health reports `mainSocketConnected=true` without the earlier immediate disconnect. The backend bridge uses HTTP ingress; actual authenticated queue/attendance event delivery remains unverified.
- Public grants include the OTP/sign-in actions and place detection. Authenticated grants include scoped auth, queue workflow, records, lookup, and custom settings actions. See the evidence log for the exact saved action list; route-level role and institution-scope policies remain in force.
- Real OTP delivery/verification, student account creation, live queue join, admin authentication, and persistent attendance flows were not performed. The pending development enrollment and OTP outbox were left intact.

## Socket environment requirements

- Main socket requires `SOCKET_BACKEND_SECRET`, `HOST`, `MAIN_SOCKET_PORT`, `BACKEND_URL`, and `SOCKET_ALLOWED_ORIGINS`.
- Device socket requires `SOCKET_BACKEND_SECRET`, `HOST`, `BACKEND_URL`, `DEVICE_SOCKET_PORT`, and `MAIN_SOCKET_URL`.
- Backend bridge variables are `SOCKET_INGRESS_URL` and `SOCKET_BACKEND_SECRET`; missing secret configuration disables delivery with a startup warning.
- `SOCKET_BACKEND_SECRET` must be the same private value in backend and both socket env files. Values must not be committed or copied into source or documentation.
- Backend ingress remains loopback; the main socket listener may bind LAN for device/testing. Browser socket origins must be explicit; wildcard origins are not allowed.
- Source evidence: `backend/.env.example`, `sockets/main-socket/env.example`, `sockets/device-socket-server/env.example`, `docs/socket-events.md`, and `docs/api-contract.md`.

## Per-app env guidance

| App/folder | Example file | Variable names and expected use |
|---|---|---|
| Backend | `backend/.env.example` | Copy to `backend/.env`; set host/port, Strapi secrets, database variables, frontend origins, face-template key, OTP delivery switch, and socket bridge variables. Do not copy values. |
| Web frontend | `frontend/.env.example` | Copy to `frontend/.env.local`; set `NEXT_PUBLIC_API_URL` to backend origin without `/api`. |
| Student Expo app | `niliqstudent/.env.example` | Copy to `niliqstudent/.env`; set `EXPO_PUBLIC_API_URL` to backend origin ending in `/api`; optional UI-test switches are not authorization controls. |
| Admin Expo app | `niliqadmin/.env.example` | Copy to `niliqadmin/.env`; set `EXPO_PUBLIC_API_BASE_URL` to backend origin without `/api`. |
| Main socket | `sockets/main-socket/env.example` | Copy to the socket env file used by its runner; set backend/main-socket listener, bridge secret, backend URL, and explicit allowed origins. |
| Device socket | `sockets/device-socket-server/env.example` | Copy to the socket env file used by its runner; set backend/device-socket listener, main-socket URL, and shared backend secret. |

Each app must use its own LAN-reachable backend origin for a real phone; `localhost` is not a backend address on a phone. Metro port assignments and app env values must be verified separately and must not be inferred from placeholders.
