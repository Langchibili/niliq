# Executed (work record) - 04-native-attendance
Agent 04-native-attendance appends here. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### <TASK-ID> | <date> | STATUS: DONE or PARTIAL or BLOCKED
ASKED: what was requested
DONE: what was done
EVIDENCE: command and exit code, screenshot path, log lines or numbers; or "not run: reason"
FILES CHANGED: paths
~~~

---

### NAT-01 | 2026-12-01 | STATUS: BLOCKED
ASKED: Resume agent 04-native-attendance work and continue the next unfinished task.
DONE: Read HOWTOAI, root context, native-attendance context, tasks, executed, response, and requested; checked agent protocol, gate status, heavy-job queue, decisions, open human decisions, owner-requested changes, documentation index, native-spikes, and tuning-log. Confirmed no prior DONE/PARTIAL entry and no new request.
EVIDENCE: G2 is `not run` in C:\Users\langson\Desktop\Projects\niliq\docs\status.md; required gate for NAT-01 is G2.
FILES CHANGED: C:\Users\langson\Desktop\Projects\niliq\agents\04-native-attendance\executed.md

### NAT-SCOPE-REFRESH | 2026-12-02 | STATUS: DONE
ASKED: Re-read updated section 11b and regenerated native-attendance tasks.md; reconcile changed/new tasks and execute only work whose gate is PASS.
DONE: Re-read HOWTOAI and root context, native-attendance context, tasks, gate status, decisions, needs-human, heavy-jobs, native-spikes, tuning-log, protocol, requested and response. Re-read section 11b and the December 1 project plan update. Answered REQ-00-WORKFLOW-REFRESH-04 in response.md.

Reconciled role changes:
- NAT-02 is expanded for Expo SDK 58 face-library compatibility, 85 percent false-accept/false-reject measurement, int8/float comparison, low-light and glasses.
- NAT-05 now requires an effective threshold with an 85 percent floor.
- NAT-06 now explicitly caches no roster; only the own encrypted face template is stored locally.
- NAT-08 is new for online-only guest vector download, local match, signed sync and memory wipe.
- NAT-01, NAT-02 and NAT-03 remain G2-gated; NAT-04 and NAT-05 are G4-gated; NAT-06 is G5-gated; NAT-07 and NAT-08 are G6-gated.
EVIDENCE: Not run: no implementation or heavy build was started because G2, G4, G5 and G6 are all not run. C:\Users\langson\Desktop\Projects\niliq\docs\status.md and C:\Users\langson\Desktop\Projects\niliq\agents\04-native-attendance\tasks.md; response entry RES-REQ-00-WORKFLOW-REFRESH-04.
FILES CHANGED: C:\Users\langson\Desktop\Projects\niliq\agents\04-native-attendance\response.md; C:\Users\langson\Desktop\Projects\niliq\agents\04-native-attendance\executed.md

### NAT-RESUME-2026-12-04 | 2026-12-04 | STATUS: BLOCKED
ASKED: Resume agent 04-native-attendance work, answer new requests, and continue the next unfinished task.
DONE: Re-read HOWTOAI.md, root context.md, agents/04-native-attendance/context.md, tasks.md, executed.md, response.md, requested.md, docs/status.md and docs/heavy-jobs.md in the required order. Rechecked the append-only response and request records. RES-REQ-00-WORKFLOW-REFRESH-04 is already answered; there is no new or unresolved requested item addressed to this agent.

Gate reassessment:
- NAT-01, NAT-02 and NAT-03: BLOCKED by G2 not run.
- NAT-04 and NAT-05: BLOCKED by G4 not run.
- NAT-06: BLOCKED by G5 not run.
- NAT-07 and NAT-08: BLOCKED by G6 not run.
- No task is marked DONE or PARTIAL in executed.md.
EVIDENCE: C:\Users\langson\Desktop\Projects\niliq\docs\status.md; C:\Users\langson\Desktop\Projects\niliq\agents\04-native-attendance\tasks.md; C:\Users\langson\Desktop\Projects\niliq\agents\04-native-attendance\requested.md. No heavy job was started.
FILES CHANGED: C:\Users\langson\Desktop\Projects\niliq\agents\04-native-attendance\executed.md

