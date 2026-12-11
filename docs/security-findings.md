# Security findings
Owner: 09-security-reviewer. Only this agent edits this file; others ask through requested.md.

Format: SF-nnn | S1-S4 | finding | evidence | owner agent | status.

## SEC-01 | 2026-12-11 | Project-plan section 15 threat traceability

Scope: documentation traceability only. This table maps existing planned controls and owner/task records to existing test IDs. It does not claim implementation or verification. NH-013 remains open; no legal or compliance conclusion is made.

| Threat row | Existing control | Responsible agent and task owner | Existing test ID(s) | Gap / verification status |
|---|---|---|---|---|
| Faking GPS from home | Lecturer Bluetooth proof; mock-location flag and developer-mode detection on Android. | 04-native-attendance: NAT-03, NAT-01, NAT-04; 02-backend-builder: BKD-11 and BKD-19; 05-admin-app-builder: ADM-05. | G7-T01, G7-T02, QA07-T01. | Gap: no test-plan row explicitly names mock-location flags/developer-mode detection; NAT-03 is a task record, not a separate test-plan ID. Not implemented or verified by this review. |
| Replaying the lecturer's Bluetooth signal | HMAC session token with 30-60 second rotation, accepting only the current and previous interval; lecturer/student Bluetooth modules use backend-issued tokens. | 02-backend-builder: BKD-10 and BKD-11; 04-native-attendance: NAT-04. | G7-T03 (task record: BKD-10); QA07-T01 additionally covers the policy matrix. | The stale-token test is named in G7-T03, but live replay/HMAC evidence is not present. Not implemented or verified by this review. |
| Checking in a friend | On-device face match with blink/head-turn liveness, signed face result, and required-check verification. | 04-native-attendance: NAT-05; 02-backend-builder: BKD-11 and BKD-19; 06-student-app-builder: STU-05. | G7-T02, G7-T03, QA07-T03. | Gap: no test-plan row explicitly separates face match from blink/head-turn liveness. The existing face-failure and guest-face tests are planned, not verified. |
| Photo or screen held up to the camera | Active liveness prompt in the face module. | 04-native-attendance: NAT-05; 06-student-app-builder: STU-05. | G7-T02 references failing the face check; G7-T03 references the face/guest check. | Gap: no dedicated test-plan ID for rejecting a photo or screen presentation; no liveness-evidence path is present. Not implemented or verified by this review. |
| Remote check-in via a peer phone | Re-verify required GPS/Bluetooth at selfie time; enforce the peer cap; host required-checks and guest-face rules; guest sign-in requires connectivity. | 02-backend-builder: BKD-11 and BKD-19; 04-native-attendance: NAT-08; 06-student-app-builder: STU-06 and STU-09. | G8-T01, G8-T02, QA07-T03. | No duplicate control gap identified. Live peer, remote, cap and offline evidence are not present; planned tests and task owners exist. |
| Bringing two phones | One account bound to one device; binding ID plus device key pair/public key; admin-only rebind/audit; borrowed-peer exceptions remain as specified. | 02-backend-builder: BKD-20 and BKD-23; 06-student-app-builder: STU-04; 05-admin-app-builder: ADM-06. | G5-T03; STU-04 task record specifies refusing a second phone. | Gap: binding enforcement needs live evidence; G5 is not a PASS gate in docs/status.md and no binding evidence path is recorded. Not implemented or verified by this review. |
| Leaking face data | Store face vectors only and encrypt them; no selfie/photo; peer guest vector exists in memory only and is wiped; retain/delete vectors and signatures under the recorded retention decision. | 04-native-attendance: NAT-06 and NAT-08; 06-student-app-builder: STU-03 and STU-06; 02-backend-builder: BKD-15, BKD-28 and BKD-29. | G6-T01, G8-T02, G12-T02, G12-T03, G9-T03. | No test-plan row is missing for the named privacy cases, but G6/G8/G12 evidence is not recorded and G12 has not run. Retention/consent/legal item status is handled separately; NH-013 remains open. |

## SEC-02 | 2026-12-11 | Static secrets and snippet-defect review

Scope: read-only static review of project-owned generated source only. `.env` files, secret stores, package manifests/lockfiles, dependency directories, executable/network/test/build/service/package commands, and runtime behavior were excluded. Secret values are neither reproduced nor logged.

### Secret-bearing source scan

| Result | Redacted static observation | Source vs behavior |
|---|---|---|
| Literal secret assignment | No reviewed project-owned source file matched a literal secret-assignment pattern. | Source observation only; no runtime secret exposure was tested. |
| Environment/secret references | Socket configuration and the backend socket bridge contain environment-backed secret references; no value or fingerprint is recorded. | Source observation only; secret availability/configuration and runtime use were not verified. |

### Known defect matrix

| Known defect | Static source observation | Finding status |
|---|---|---|
| 1. Main socket broadcast leak | The main socket source uses targeted `io.to(...)` room emissions; no `emitToUser` plus global broadcast pattern was observed. | Not reproduced in source; runtime room isolation not verified. |
| 2. Socket trust in client user/device ID | The main socket derives user identity from verified authentication or a matching bridge secret; the device socket derives the account from verified authentication and checks the registered device mapping. | Not reproduced in source; runtime identity enforcement not verified. |
| 3. Wildcard CORS/client URL redeclaration | The main socket uses an allow-list pattern and the device socket sets CORS to false; no wildcard CORS origin or `clientUrls` redeclaration pattern was observed in project-owned socket source. | Not reproduced in source; runtime CORS behavior not verified. |
| 4. OTP expiry/attempt/updateClientNumbers defects | OTP storage/review utilities check expiry and attempt limits; OTP lifecycle preparation sets a hash, expiry and attempts; no `updateClientNumbers` pattern was observed. | Not reproduced in source; runtime OTP behavior not verified. |
| 5. Weak OTP generation/storage/uniqueness | OTP generation uses the Node crypto random-integer API and storage uses a hash with one-active-row replacement. No `Math.random`, clear-storage, or conflicting uniqueness pattern was observed in the reviewed OTP source. | Not reproduced in source; runtime OTP behavior not verified. |
| 6. Public account enumeration/device or pending-ride trust | OTP and place-detection routes are public as intended by their allow-list. OTP request returns an eligibility-neutral response and OTP verification uses a stored record plus expiration/attempt checks. Device location is under authentication and registration ownership checks. No account-existence route or pending-ride trust pattern was observed. | Not reproduced in source; runtime enumeration/trust behavior not verified. |
| 7. Fire-and-forget messaging/credentials table | Messaging calls are awaited in the reviewed auth-flow source and do not read credentials from a database table in the inspected source. | Not reproduced in source; provider delivery behavior not verified. |
| 8. Split/half-built user lifecycle | Enrollment and OTP-related database writes include transaction or pending-record handling in the reviewed source; no post-create-only related-profile pattern was observed. | Not reproduced in source; transaction failure behavior not verified. |
| 9. Ride-hailing artifacts | No ride-hailing module, draw-over, foreground ride tracking, delivery, bus or affiliate implementation was identified in reviewed project-owned source. | Not reproduced in source; it does not constitute runtime verification. |
| 10. Permission loop without cancel/decline | No project-owned permission loop that lacks an exit/decline path was identified in the reviewed app source. | Not reproduced in source; app permission behavior not verified. |

NH-013 remains open. This entry makes no legal/compliance, G12/G13, control-verification, or pilot-readiness claim.
