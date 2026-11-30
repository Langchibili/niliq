# Decisions
Owner: 00-orchestrator. Only this agent edits this file; others ask through requested.md.

Format: DEC-nnn | date | decided or assumption | text | source. Seeded by task ORC-01.
DEC-001 | 2026-11-28 | decided | Repository layout: backend (Strapi, MySQL, created from campus-backend), frontend (Next.js), niliqstudent (Expo), niliqadmin (Expo), sockets/main-socket and sockets/device-socket-server. | source: owner message 2026-11-28
DEC-002 | 2026-11-28 | decided | Run campus-backend unchanged on the real target before any schema change. | source: owner generator prompt
DEC-003 | 2026-11-28 | decided | A student is present only when GPS, Bluetooth and face checks all pass inside an open lecture session. Face matching is on-device; only the face vector is stored. Initial threshold is 80%, workable range 75-85%. | source: project plan sections 9, 15
DEC-004 | 2026-11-28 | decided | Bluetooth session ID rotates every 30-60 seconds, initially 45 seconds. The server accepts the current interval and the previous interval only. | source: project plan section 9
DEC-005 | 2026-11-28 | decided | Authentication defaults to email OTP. SMS OTP is for a phone that is not the student's own. Sessions last 365 days. | source: project plan section 8
DEC-006 | 2026-11-28 | decided | Settings cascade: branch overrides university, university overrides country, country overrides platform level. The platform level is spelled exactly "admn settings". Queue no-show wait defaults to 0.5 minutes. | source: project plan sections 12, 14
DEC-007 | 2026-11-28 | decided | Continuous attendance is future-only and not built in the MVP. | source: project plan section 2
DEC-008 | 2026-11-28 | assumption | Both Expo apps use expo-dev-client development builds rather than Expo Go because BLE advertising, ML Kit and TFLite need native code. Native code lives in local Expo modules in each app. | source: generator assumption
DEC-009 | 2026-11-28 | assumption | The snippets come from the owner's own products and are adaptation inspiration, not third-party material. Known defects in them must not be copied. | source: generator assumption
DEC-010 | 2026-11-28 | assumption | Android real-device verification comes first, iPhone second. Ports follow the snippets: Strapi 1343, main-socket 3005, device-socket 3008, Next 3000. | source: generator assumption
DEC-011 | 2026-11-28 | assumption | Strapi major version is assumed to be 5. The documenter must confirm it from campus-backend/package.json. | source: generator assumption
DEC-012 | 2026-11-29 | decided | The MySQL database named niliq has already been created by the owner. Backend must use it. Credentials stay in backend/.env and are never copied into files, logs or documents. | source: owner message 2026-11-29
DEC-013 | 2026-11-29 | decided | niliqstudent and niliqadmin use Expo SDK 58. The snippets were written for SDK 54. Agents must check each API against the installed SDK 58 package versions and documentation before copying a pattern. | source: owner message 2026-11-29
DEC-014 | 2026-11-29 | decided | Baseline means the fresh scaffolds plus the campus-backend src/api and components copied unchanged into backend. Existing scaffold files are never overwritten without owner approval. | source: owner message 2026-11-29
DEC-015 | 2026-11-29 | decided | Queue admins sign in and run queues only on the Next.js frontend, with email OTP plus full name. The niliqadmin app has no queue admin sign-in or queue screens. | source: owner message 2026-11-29, answer to NH-006
DEC-016 | 2026-11-30 | decided | Every queue has a required title and an optional informational requirements list of up to 20 items, 1-100 characters each. The title is 3-120 characters. Requirements are not verified or uploaded. | source: owner message 2026-11-30
DEC-017 | 2026-11-30 | decided | A signed-in and onboarded niliqstudent home has exactly two areas: Take attendance and Join queues. Attendance records, missed lectures and absence reasons remain inside Take attendance. | source: owner message 2026-11-30
DEC-018 | 2026-11-30 | decided | niliqadmin has exactly two audiences: lecturers for attendance and owners for school-place onboarding. Queues are managed only on the web frontend. | source: owner message 2026-11-30
