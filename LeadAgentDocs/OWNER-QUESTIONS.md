# Owner questions (rewritten by the lead every session)

| ID | Decision needed | Recommended answer | Blocks |
|---|---|---|---|
| NH-013 | Legal review before a pilot | MVP development may proceed with draft consent and no compliance claim; obtain qualified legal review before any pilot | SEC-04 |
| NH-015 | Owner observation of the G3 baseline | After G3 passes, observe the baseline and record "accept for MVP; no changes now" if acceptable; defer refinements until later | ORC-06 |
| BKD-22 | Whether to authorize further backend lock/patch investigation after the single DEC-036 recovery attempt stopped on ambiguous patch output | Recommended: NO further package/install action now; proceed with independent MVP work, then decide whether a separately scoped read-only investigation is worth authorizing | G3 backend verification |
| NAT-01 | Make a second phone available for the Bluetooth advertiser/scanner feasibility test | Recommended: provide any suitable second phone; otherwise leave NAT-01 blocked and select another task that does not require two devices | NAT-01 |
| NAT-03 | Approve Fake GPS location by Lexa (com.lexa.fakegps) from the official Google Play listing for the NAT-03 feasibility spike | Recommended: approve only this app/source for the mock-provider scenario; do not sideload, follow root/system modification steps, or grant WRITE_SECURE_SETTINGS, WRITE_SETTINGS, or storage permissions. Installation/testing remains subject to fresh preflight and reservation; decline or defer to keep NAT-03 blocked. User-supplied app/reputation/permission details are not independently verified. | NAT-03 |

