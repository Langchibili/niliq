# Gap Analysis

Every entity from project-plan.md section 5 is listed below. `Exists` means a schema.json collection exists in campus-backend.

| Entity / field | Exists | Missing | Change needed |
|---|---|---|---|
| Country | Yes: `country` | Settings and legal fields | Verify geofence format and country settings relation |
| Town | Yes: `town` | No significant missing field | Add country relation coverage as designed |
| University | Yes: `university` | Branch admin role, scoped settings | Add role/admin scope for university level |
| Branch | Yes: `branch` | Branch admin role, scoped settings | Add role/admin scope for branch level |
| Building | Yes: `building` | No significant missing field | Confirm geofence ownership workflow |
| Room | Yes: `room` | Composite/building room uniqueness | Preserve owner/lecturer binding and enforce reuse |
| Student | Yes: `student` | Verified phone, retention/deletion status, revocation version | Add phone verification state and account revocation field |
| Student ID | Yes: `studentNumber` | Unique constraint across university/branch | Confirm scope of uniqueness and add if needed |
| Program | Yes: `program` | University/branch scoping | Confirm branch relation is via university |
| Course | Yes: `course` | Year-specific uniqueness, lecturer history lifecycle | Enforce code scope and implement lecturer-history update |
| Lecture | Yes: `lecture` | Attendance time and original lecturer behavior | Preserve `lectureLecturer` when course lecturer changes |
| Absence reason | Partial: text on attendance record | Separate entity/explicit reason type | Decide whether separate content type is required |
| Queue | Yes: `queue` | Effective no-show resolver | Implement settings cascade and branch override |
| Queue entry | Yes: `queue-entry` | Offline sync and no-show state/history | Add sync identifiers/status if required |
| Face vector | Yes: `face-template` private | Encryption-at-rest and quantization decision | Test vector format/size and encrypt storage |
| Signature | Yes: student media | Retention consent/status | Confirm print-only use and deletion policy |
| Settings | Yes: `admn-setting` | University/branch admin scopes and resolver | Implement 4-level precedence and null/0/false semantics |
| Staff member | Yes: `staff-member` | University/branch admin roles and scoped permissions | Decide role model and authorization |
| Device | Missing as content type | Binding and revocation metadata | Add or identify a device model/controller |
| OTP code | Yes: `otp-code` | Cryptographic hash, expiry, attempts, purpose target uniqueness | Replace clear value assumptions and enforce verification rules |
| Attendance record | Yes: `attendance-record` | GPS/mock/Bluetooth/face evidence fields | Add or document server verification provenance |

## Open questions

- NH-003: separate university-admin and branch-admin roles.
- NH-004: collect/verify phone number and choose SMS provider/payer.
- NH-005: device binding exceptions for borrowed phones.
- NH-006: queue-admin sign-in location.
- NH-007: measured Bluetooth RSSI cutoff.
- NH-008: 365-day token revocation mechanism.
- NH-009: face-vector representation and quantization.
- NH-010: iPhone lecturer foreground requirement.
- NH-011: roster cache scope and lifetime.
- NH-012: retention and signature-use policy.
- NH-013: legal review.
- NH-014: face retries and peer cap.
