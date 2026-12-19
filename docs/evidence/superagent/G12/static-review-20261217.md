# G12 static security and privacy review - 2026-12-17

Scope: read-only static review of auth, OTP, face templates, device binding/signatures, settings policy, spoofed IDs, socket isolation, secrets and dummy-data handling. No `.env` file, secret value, live service, database, socket runtime, physical device, browser account or dummy-data write was used.

## G12-T01 - Open findings and threat controls

Status: FAIL

- Open S1/S2 static findings remain in `docs/security-findings.md`: SF-016, SF-017, SF-018, SF-021, SF-022, SF-023 and SF-025. The S1/S2 set therefore prevents G12 pass.
- Evidence: `backend/src/api/queue-entry/services/queue-entry.ts` does not bind join/position to the authenticated student's branch; `backend/src/api/device/routes/device.ts` and `backend/src/utils/rebind.ts` allow appAdmin only despite DEC-022/admin-scope requirements; `sockets/main-socket/index.js` calls a socket-room authorization URL for which no project-owned backend route/controller was found; `niliqstudent/modules/niliq-attendance/android/src/main/java/expo/modules/niliqattendance/NiliqAttendanceModule.kt` throws pending model integration for face evaluation; `sockets/device-socket-server/index.js` uses in-memory device labels without a server binding/public-key proof at registration/location time.
- Threat/control verification remains incomplete because live replay, liveness, peer, two-phone and socket isolation evidence is absent.

## G12-T02 - Face/photo and guest-template privacy

Status: PARTIAL

- Static source shows the dedicated face-template vector is marked private and backend encryption is AES-256-GCM: `backend/src/api/face-template/content-types/face-template/schema.json`; `backend/src/utils/face-template-crypto.ts`.
- Native own-template storage uses app-private SharedPreferences with an AES/GCM key: `niliqstudent/modules/niliq-attendance/android/src/main/java/expo/modules/niliqattendance/NiliqAttendanceModule.kt`.
- Guest-template set/clear paths exist in the native module, but face evaluation is still unsupported and peer runtime wipe/offline behavior has no live G8 evidence.
- `niliqstudent/modules/niliq-attendance/android/src/main/java/expo/modules/niliqattendance/NiliqAttendanceModule.kt` contains mock/developer-integrity status and pending Play Integrity/face integration gaps. Real photo-free storage, guest download/match/wipe and liveness behavior remain NOT RUN.

## G12-T03 - Retention, consent and legal

Status: PARTIAL

- Draft/MVP and retention policy decisions are recorded: DEC-030, DEC-034, NH-012 and NH-013.
- `NH-013` remains OPEN and requires qualified legal review before pilot. This review makes no legal/compliance conclusion.
- `NH-024` remains open as a residual Play Integrity/forged-client risk; no pilot claim is made.

## Authentication and spoofed-ID/static policy observations

- OTP source uses Node crypto random generation, SHA-256 hash storage, 10-minute expiry and a three-attempt limit: `backend/src/utils/otp.ts`; `backend/src/api/otp-code/content-types/otp-code/lifecycles.ts`.
- Public routes are limited to the auth-flow OTP allow-list: `backend/src/api/auth-flow/routes/auth-flow.ts`; `backend/src/policies/public-otp.ts`.
- Device binding requires the server-generated binding ID and a normalized supported public key; registration and rebind are transactional/audited: `backend/src/api/device/controllers/device.ts`; `backend/src/utils/device-key.ts`; `backend/src/utils/rebind.ts`.
- Server check-in policy validates settings, mock/geofence, Bluetooth, face context/model/score, and peer face requirements: `backend/src/utils/checkin-policy.ts`.
- Settings cascade and scoped strictness updates are implemented in source: `backend/src/utils/settings-resolver.ts`; `backend/src/api/settings/controllers/strictness.ts`.
- Queue join/position lacks the authenticated student's branch comparison: `backend/src/api/queue-entry/services/queue-entry.ts`; `backend/src/api/queue-entry/routes/custom-queue-entry.ts`.
- Signature media fields remain non-private in the student and user schemas: `backend/src/api/student/content-types/student/schema.json`; `backend/src/extensions/users-permissions/content-types/user/schema.json`.

## Dummy-data handling

- Development seed names are explicitly tagged `DUMMY-Development` in `backend/src/seed/development.ts`.
- Existing matrix evidence records a no-write/no-dummy-seed live result where no authenticated API access or live listener write was available: `docs/superagent/TEST-MATRIX.md` B3, B13.
- No dummy data was created or removed during this review.

## Unverified items

NOT RUN: live OTP 403/authorization behavior; live socket cross-account room receipt; live device rebind/revoke/foreign-key tests; real phone face/liveness/photo; guest-vector runtime wipe; mock-location/runtime detection; real SMS provider; production database; and live signature enumeration.
