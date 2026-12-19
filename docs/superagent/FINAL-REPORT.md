# NILIQ Runtime and UI Verification - 2026-12-18

## Result

**Partial; not ready to mark the requested end-to-end flows complete.** The
backend was rebuilt, the admin sign-in screen was updated, and the environment
examples were clarified. The existing production-like backend and socket
listeners were not restarted because they predate this task. The reported
backend admin-page error still occurs on port 1387, and the device socket on
port 3008 still reports its main-socket link as disconnected.

## Changes and checks

| Area | Result |
|---|---|
| Admin app entry | Defaults to Lecturer sign-in; displays NILIQ above sign-in; moves “Choose a different role” below the verification button. The action returns to the role chooser. `tsc --noEmit` passed. The emulator did not display the updated screen, so visual and interactive verification remains NOT RUN. |
| Backend admin asset | `npm run build` exited 0 and generated `backend/dist/build/index.html` (1,686 bytes). The existing process on 1387 continued to return the serialized `fs.ReadStream`; the live fix therefore remains unverified until that process is restarted. The existing stream-preservation source fix passed its 17/17 targeted regression suite. |
| Web login | Opened from `http://192.168.43.207:3014`; confirmed switching to Queue admin reveals Full name. No OTP or login was submitted. |
| Socket bridge | Existing health endpoints return HTTP 200; device socket reports `mainSocketConnected=false`. Earlier isolated-source verification on 3006/3009 connected successfully. The backend HTTP event-bridge success log was not triggered. |
| Environment examples | Updated setup comments for backend, frontend, admin/student apps and main/device sockets. Added a frontend ignore exception so `frontend/.env.example` is not hidden by `.env*`. No `.env` values were read. |
| Admin lint | NOT RUN successfully: installed ESLint dependency graph is incomplete (`es-abstract/2025/ToString` is missing). No package install was attempted. |

## End-to-end flows not verified

No accounts, OTPs, queues, or other test data were created. Authentication,
student enrollment, queue CRUD and joining, lecturer sessions, school
strictness, attendance, and the integrated student/admin app flows remain
**NOT RUN**. The emulator's updated admin UI could not be observed; the student
emulator had previously remained at “Reloading…”. Physical-device Bluetooth,
camera/face, and mock-location tests remain NOT RUN.

## Remaining operator action

1. Restart the existing Strapi production service on port 1387 from its owning
   console so it loads the rebuilt bundle, then confirm `/admin` returns HTML.
2. Verify, without displaying either value, that main-socket and
   device-socket-server use the same non-empty `SOCKET_BACKEND_SECRET` and that
   the device server targets the intended main-socket URL. Restart those
   existing services and confirm port 3008 reports
   `mainSocketConnected=true`.
3. Relaunch/reload the admin app against Metro, inspect the Lecturer default and
   role-switch interaction, then run authenticated flows only with approved
   local test accounts/data.
4. Repair the admin app's installed lint dependency tree before treating lint
   as passed.

No process not started by this task was stopped. The task-owned admin Metro
instance on port 8082 and its emulator reverse mapping were cleaned up. The
pre-existing Metro on 8081, backend listeners on 1387/1388, socket listeners
on 3005/3008, frontend on 3014, and isolated socket listeners on 3006/3009
were left running.

Detailed statuses are in [TEST-MATRIX.md](./TEST-MATRIX.md); logs are under
`docs/evidence/superagent/`.
