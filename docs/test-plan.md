# Test plan
Owner: 08-qa. Only this agent edits this file; others ask through requested.md.

Tests per gate. Task QA-01.

## G2 - Baseline builds unchanged
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G2-T01 | Run the backend scaffold plus imported schema build. | Backend shell; `npm run build` | Exit 0; Strapi TypeScript and admin build pass. | `docs/evidence/G2/backend-build.log` |
| G2-T02 | Run syntax checks for both socket servers. | Node.js; `node --check` for both entrypoints | Both exit 0 with no syntax errors. | `docs/evidence/G2/socket-check.log` |
| G2-T03 | Type-check and build both Expo apps and Next.js frontend. | Expo SDK 58 shells and Next.js shell | Student/admin `tsc --noEmit` exit 0; Next.js production build exit 0. | `docs/evidence/G2/student-admin-tsc.log`; `docs/evidence/G2/frontend-build.log` |

## G3 - Baseline runs on the real target device
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G3-T01 | Verify Strapi on MySQL and socket health endpoints. | PC; approved port checks and runtime only | Strapi answers on 1387 against MySQL `niliq`; main socket and device socket answer `/health` with status `ok`. | `docs/evidence/G3/runtime-health.log` |
| G3-T02 | Open first screen of both Expo apps on physical phones. | Infinix X6819/Android 12 plus any approved iPhone | Both development builds install and open the first screen. | `docs/evidence/G3/admin-front-screen.png`; `docs/evidence/G3/student-front-screen.png`; phone models in log |
| G3-T03 | Load the Next.js baseline in a browser. | Chrome/browser on PC | The baseline page loads without console or network errors. | `docs/evidence/G3/frontend-baseline.png`; `docs/evidence/G3/frontend-browser.log` |

## G4 - Owner has observed the baseline
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G4-T01 | Present G3 baseline evidence to the owner and record a dated verdict. | Owner session; `NH-015` | Verdict is recorded in `docs/needs-human.md`, not inferred from silence. | `docs/needs-human.md` |
| G4-T02 | Confirm every non-empty owner-requested-changes line has a CHG row. | File review | One CHG item per requested line; no orphan or invented line. | `docs/owner-requested-changes.txt`; `docs/change-log.md` |
| G4-T03 | Confirm G4 evidence is complete before wave 3 begins. | Independent review/file check | Named evidence path exists and owner confirmation is dated. | `docs/change-log.md`; `docs/review-log.md` |

## G5 - Foundation verified
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G5-T01 | Verify place and academic content types plus route policies. | Strapi API and contract tests | Required place/academic types exist and every route has an explicit policy. | `docs/evidence/G5/content-types.txt`; `docs/evidence/G5/route-policy-table.md` |
| G5-T02 | Run settings-cascade matrix and five-policy resolution cases. | Backend contract tests | 8 settings-cascade cases and at least 12 five-policy cases pass, including null fall-through and real true/false overrides. | `docs/evidence/G5/settings-cascade.log` |
| G5-T03 | Verify email OTP login, 365-day session claim and binding/strictness APIs. | Web, niliqadmin, mock provider plus approved backend checks | Web/admin OTP login works; token claim is at least 365 days; binding id and strictness API return the required scoped results. | `docs/evidence/G5/auth-policy.log`; `docs/evidence/G5/binding-strictness.log` |

## G6 - Enrollment verified on a real device
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G6-T01 | Complete onboarding step-by-step on a physical phone. | Approved Android/iPhone; no live database writes without approval | Student ID, OTP, location, face template, signature and course data complete; no selfie remains. | `docs/evidence/G6/enrollment-screen.png`; `docs/evidence/G6/enrollment.log` |
| G6-T02 | Stop and resume at each pre-face and face-processing step. | Physical phone | Stop leaves zero student accounts before face-template completion; resume or rollback leaves no partial bound account. | `docs/evidence/G6/resume-matrix.txt`; SQL row counts |
| G6-T03 | Verify real campus location detection with geofence checks off and on. | Physical phone; known GPS location | Onboarding detects the right campus regardless of attendance geofence strictness. | `docs/evidence/G6/location-evidence.log` |

## G7 - Attendance core verified on two real phones
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G7-T01 | Run the 8-combination attendance policy matrix. | Lecturer and student physical phones | The 8 combinations from DEC-019/020/021 and the 85 percent face floor pass or fail exactly as the effective settings prescribe. | `docs/evidence/G7/policy-matrix.txt`; phone models |
| G7-T02 | Fail GPS, Bluetooth or face independently. | Two physical phones | Lecturer session starts; each enabled check failing alone rejects the student, and every required pass succeeds. | `docs/evidence/G7/check-failure-matrix.log` |
| G7-T03 | Reject stale Bluetooth and enforce borrowed-phone guest face; record tuning round. | Two physical phones | Token older than two rotation intervals is rejected when Bluetooth is required; guest face is always required; first 85 percent tuning round is logged. | `docs/evidence/G7/bluetooth-stale.log`; `docs/evidence/G7/guest-face.log`; `docs/tuning-log.md` |

## G8 - Peer and shared-phone flows verified
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G8-T01 | Complete peer check-in in class and reject a remote attempt. | Two physical phones in venue | Peer check-in succeeds only from the host in class; remote attempt is rejected. | `docs/evidence/G8/peer-flow.log`; screenshots |
| G8-T02 | Verify per-phone check-in cap and guest offline/enrollment behavior. | Two physical phones | Configured cap is enforced; guest template is wiped; guest check-in refuses offline; own-phone signed result queues and syncs after reconnect. | `docs/evidence/G8/shared-phone.log` |
| G8-T03 | Test SMS OTP on own vs borrowed phone and unavailable-provider state. | Physical phone and provider/stub | SMS path works in a real-provider or explicitly approved stub state; sign-in state is recorded. | `docs/evidence/G8/sms-otp.log` |

## G9 - Records and web verified
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G9-T01 | Change lecturer during a lecture and open history. | Lecturer app and web browser | Original lecturer remains attached to lecture history. | `docs/evidence/G9/lecture-history.png` |
| G9-T02 | Verify attendance record colors and webview. | Physical app and browser | Present is green, absent with reason is amber/warning, and absent without reason is red. | `docs/evidence/G9/attendance-colors.png` |
| G9-T03 | Produce and inspect a printable attendance sheet. | Browser print preview | Sheet includes the approved data and signature fields and prints/prints without a stored face photo. | `docs/evidence/G9/print-preview.pdf` |

## G10 - Queues verified
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G10-T01 | Create queue, show optional requirements, join, Done and next. | Next.js browser and approved account | Queue title and requirements follow limits; join, Done and next move the queue correctly. | `docs/evidence/G10/queue-flow.png`; `docs/evidence/G10/queue-flow.log` |
| G10-T02 | Verify no-show timing with default and branch override. | Queue browser plus controlled clock/test fixture | 0.5-minute default or branch override moves a no-show to the end once. | `docs/evidence/G10/no-show.log` |
| G10-T03 | Disable attendance and queue management independently. | Settings API, web and student app | Attendance disabled starts no session/hides Take attendance; queue disabled prevents create/join/hides Join queues. | `docs/evidence/G10/feature-switch-matrix.log` |

## G11 - Owner changes applied and re-checked
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G11-T01 | Map every CHG item to an acceptance check. | File review | Every CHG row has a specific acceptance check and evidence path. | `docs/change-log.md` |
| G11-T02 | Re-run the affected gate tests after each CHG. | Existing gate test commands | Affected tests pass and the old behavior is not silently retained. | `docs/change-log.md`; gate logs |
| G11-T03 | Require owner confirmation for each CHG. | Owner session | Each CHG row records owner confirmation and no unconfirmed item remains. | `docs/change-log.md` |

## G12 - Security and privacy review passed
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G12-T01 | Verify no open S1/S2 security findings and all plan threat controls have evidence. | Security review and evidence file check | `docs/security-findings.md` has no open S1/S2 item; every section-15 threat row has a verified control. | `docs/security-findings.md`; `docs/evidence/G12/threat-table.log` |
| G12-T02 | Verify face-photo and guest-template privacy behavior. | Static review plus app runtime evidence | Only vectors/templates remain; no selfie or guest roster/photo is stored or cached. | `docs/evidence/G12/privacy.log` |
| G12-T03 | Verify retention, consent and legal items have owner verdicts. | File review | NH-012/NH-013 and other relevant open items have owner decisions before pilot claim. | `docs/needs-human.md`; `docs/evidence/G12/retention-consent.txt` |

## G13 - Pilot readiness audit passed
| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| G13-T01 | Independently re-check every gate marked PASS against evidence. | Independent reviewer | Every PASS evidence path exists and matches its gate definition; no required gate says `not run`. | `docs/review-log.md` |
| G13-T02 | Complete one-university-branch pilot checklist. | Owner-selected branch and physical devices | Attendance, queues, records, security, role scope and change regression are complete for the chosen branch. | `docs/evidence/G13/pilot-checklist.md` |
| G13-T03 | Verify no unresolved P1/P2 blocker or open P1 security finding. | Reviewer/file scan | No P1/P2 blocker remains and G13 has an explicit independent PASS entry. | `docs/review-log.md`; `docs/needs-human.md` |

## QA-07 - Policy matrix tests
Run only after G7 is PASS.

| ID | Test | Tool / device | Expected result | Evidence |
|---|---|---|---|---|
| QA07-T01 | Run all 8 check-combination rows with a real lecturer session. | Two physical phones | Every combination matches DEC-019/020/021 and the session snapshot. | `docs/evidence/G7/qa07-policy-matrix.txt`; phone models |
| QA07-T02 | Test allowAttendanceTaking false and allowQueueManagement false. | Branch/university scope and web/mobile clients | Attendance/session and queue create/join are blocked and corresponding UI areas are hidden. | `docs/evidence/G7/qa07-feature-switches.log` |
| QA07-T03 | Test borrowed-phone guest in every combination. | Host and guest physical phones | Guest face check is always required; guest template is removed after check-in. | `docs/evidence/G7/qa07-guest-matrix.log` |
| QA07-T04 | Test strictness changes as branch admin, university admin and wrong admin. | niliqadmin and backend policy tests | Each admin changes only its scope; app admin can change anywhere; wrong scope and wrong role are rejected and audited. | `docs/evidence/G7/qa07-strictness-matrix.log` |

## QA v2 focused automated coverage
Static/unit checks below require no live service, database write, Metro server, dev server or device hardware.

| Area | Existing or added test | Command | Requirement |
|---|---|---|---|
| Settings matrix | `backend/tests/settings-resolver.test.ts`; `backend/tests/checkin-policy.test.ts` | `npm run test:settings`; `npm run test:checkin-policy` | Platform/country/university/branch cascade, false/null/zero values, and all 8 attendance combinations |
| Queue requirements | `backend/tests/queue-requirements.test.ts`; `backend/tests/queue-entry-service.test.ts`; `backend/tests/queue-no-show.test.ts` | `npm run test:queue-requirements`; `npm run test:queue-entry`; `npm run test:queue-no-show` | Title/requirements bounds, queue lifecycle, default and override no-show timing |
| Enrollment atomicity | `backend/tests/enrollment.test.ts`; `backend/tests/enrollment-security.test.ts` | `npm run test:enrollment`; `npm run test:enrollment-security` | Pre-write validation, transaction rollback, encrypted template, duplicate ID and minimal audit |
| Device binding | `backend/tests/strictness-rebind.test.ts`; `backend/tests/auth-policy.test.ts`; `backend/tests/bluetooth-token.test.ts` | `npm run test:strictness`; `npm run test:policies`; `npm run test:bluetooth-token` | Binding/rebind scope, Ed25519 signature and stale token/device key rules |
| Peer face rules | `backend/tests/checkin-policy.test.ts`; `backend/tests/attendance-record-service.test.mjs`; native attendance test | `npm run test:checkin-policy`; `npm run test:checkin-service`; `npm run test:native-attendance` in student app | Peer face context, guest template memory, online-only guest flow and per-phone cap |
| Routes/policies | `backend/tests/route-inventory.test.ts`; `backend/tests/auth-policy.test.ts`; `backend/tests/domain-controller-auth.test.ts` | `npm run test:route-inventory`; `npm run test:policies`; `npm run test:domain-controller-auth` | Every custom/core route is documented and explicit, public routes are allow-listed, and role scope denies wrong access |
| App two-area behavior | `niliqstudent/modules/niliq-attendance/src/attendance-policy.test.ts` | `npm run test:native-attendance` | Attendance-only, queue-only, both, and neither home-area policy matrices; onboarding remains a prerequisite |

## QA v2 static implementation plan

| Area | Static/automated layer | Existing coverage | Missing or follow-up layer |
|---|---|---|---|
| Settings matrix | `backend/tests/settings-resolver.test.ts`; `backend/tests/checkin-policy.test.ts`; `backend/tests/qa-v2-static.test.ts` | Cascade fall-through, false/zero overrides, face floor, 8 combinations | Real G7 phone evidence remains required |
| Queue requirements | `backend/tests/queue-requirements.test.ts`; `backend/tests/qa-v2-static.test.ts` | Title and requirement bounds, trim, order, duplicates, queue access | Live queue timing and branch/UI evidence remains G10 |
| Enrollment atomicity | `backend/tests/enrollment.test.ts`; `backend/tests/enrollment-security.test.ts` | Pending state, encrypted face vector, duplicate checks, transaction rollback | Real onboarding stop/resume evidence remains G6 |
| Device binding | `backend/tests/user-lifecycle.test.ts`; `backend/tests/strictness-rebind.test.ts`; `backend/tests/auth-policy.test.ts` | Binding ID format, key normalization, signed payload, rebind role | Physical two-phone and lost-phone rebind evidence remains G6/G7 |
| Peer face rules | `backend/tests/checkin-policy.test.ts`; `niliqstudent/modules/niliq-attendance/src/attendance-policy.test.ts` | Peer face is mandatory, 85 percent floor, template memory clear, offline peer rejection | Host/guest host-online and template wipe runtime evidence remains G8 |
| Routes/policies | `backend/tests/route-inventory.test.ts`; `backend/tests/auth-policy.test.ts`; `backend/tests/qa-v2-static.test.ts` | Public allow-list, explicit route policies, signed device evidence, role and record scope | Live route integration evidence remains G5 |
| App two-area behavior | `niliqstudent/modules/niliq-attendance/src/attendance-policy.test.ts`; `niliqstudent/src/app/index.tsx`; `backend/tests/qa-v2-static.test.ts` | Policy-derived attendance/queue areas and neither-area message | Physical app rendering and navigation evidence remains G7/G10 |

Command:
`cd backend && npm run test:qa-v2-static`

This plan adds no live service, database, Metro, emulator, browser, or hardware step. Gate status is unchanged.
