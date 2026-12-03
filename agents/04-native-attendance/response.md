# Response (answers TO this agent requests) - 04-native-attendance
Other agents append here their answers to requests made by 04-native-attendance. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### RES-<REQ id> | <date> | from: <answering slug>
STATUS: DONE or PARTIAL or REFUSED or NEEDS-HUMAN
ANSWER: text
EVIDENCE: path or output
~~~

---

### RES-REQ-00-WORKFLOW-REFRESH-04 | 2026-12-02 | from: 04-native-attendance
STATUS: DONE
ANSWER: Re-read root context.md including section 11b, regenerated agents/04-native-attendance/context.md and tasks.md, docs/project-plan-update-2026-12-01.md, DEC-019 through DEC-026, and NH-017 through NH-024. Reassessment: G2 remains not run, so NAT-01, NAT-02 and NAT-03 are blocked. G4 remains not run, blocking NAT-04 and NAT-05. G5 remains not run, blocking NAT-06. G6 remains not run, blocking NAT-07 and NAT-08. No gate was changed.

New/changed assumptions recorded for this role:
- NAT-02 must prove MediaPipe or BlazeFace and MobileFaceNet on Expo SDK 58, report the similarity metric, false accept count and false reject count at the 85 percent floor, and test int8 versus float.
- NAT-05 must use the server-effective threshold but never allow it below 85 percent; face matching stays on the phone and exposes pass/fail plus score only.
- NAT-06 stores only the own face template, encrypted with secure storage; there is no cache of other students' templates.
- NAT-08 is a new online-only guest flow: download guest vector into memory, match locally, sync signed result, then wipe memory; refuse offline.
- Peer guest face is always required, regardless of the attendance strictness settings. The host also must satisfy the own-phone required checks.
- On-device face results must be signed with the device key.
EVIDENCE: C:\Users\langson\Desktop\Projects\niliq\docs\status.md shows G2, G4, G5 and G6 as not run. C:\Users\langson\Desktop\Projects\niliq\agents\04-native-attendance\tasks.md contains NAT-01 through NAT-08 and their gate requirements.

