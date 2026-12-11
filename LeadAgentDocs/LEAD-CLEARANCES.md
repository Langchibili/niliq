# Lead clearances (append only; recorded in the project as DEC-032)

A task listed here as CLEARED may start before its gate is PASS. The gate is still recorded PASS at the end, with evidence. Tasks gated on G12 and G13 are never cleared.

~~~
CLR-001 | <date> | task: <ID> | agent: <slug> | gate waived: <Gx> | real dependency checked: <what, and how the lead checked it> | status: CLEARED or CLOSED
~~~

## Entries

CLR-001 | 2026-12-08 | task: DEC-032 process rule propagation | agent: 00-orchestrator | gate waived: none (not a task clearance) | real dependency checked: owner first-prompt instruction; no product dependency required | status: CLEARED
CLR-002 | 2026-12-08 | task: BKD-22 static startup diagnosis | agent: 02-backend-builder | gate waived: G3 | real dependency checked: G1 PASS; G2 LEAD-VERIFIED; prior startup logs and backend source exist | status: CLEARED
CLR-003 | 2026-12-11 | task: NAT-01 Bluetooth feasibility spike | agent: 04-native-attendance | gate waived: G2 | real dependency checked: docs/status.md G2 LEAD-VERIFIED under W2; NH-002 (Infinix X6819, Android 12/API 31) and NH-007 (provisional configurable -65 dBm threshold) are ANSWERED; agents/04-native-attendance/executed.md has NAT-01 BLOCKED only, with no completed spike; task requires feasibility evidence, not product changes | status: CLEARED
CLR-004 | 2026-12-11 | task: SEC-02 secrets and snippet-defect static review | agent: 09-security-reviewer | gate waived: G2 | real dependency checked: docs/status.md G2 LEAD-VERIFIED under W2; agents/09-security-reviewer/tasks.md SEC-02 is G2-gated and has no execution record; source-only read-only search needs no phone, backend runtime, package files, or unresolved human verdict; explicit safe-scope request to precede execution | status: CLEARED
CLR-005 | 2026-12-11 | task: NAT-03 mock-location and integrity feasibility spike | agent: 04-native-attendance | gate waived: G2 | real dependency checked: docs/status.md G2 LEAD-VERIFIED under W2; agents/04-native-attendance/tasks.md NAT-03 requires one Android phone and has no completed execution record; NH-002 confirms Infinix X6819, Android 12/API 31; test-app installation is not pre-approved and must be requested if needed | status: CLEARED

