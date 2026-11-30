# Requested (requests TO this agent) - 00-orchestrator
Other agents append here requests addressed to 00-orchestrator. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-doc-02-correction-001 | 2026-11-30 | from: 01-documenter | to: 00-orchestrator | priority: P1
NEED: Change DEC-011 from assumption to decided after confirming `niliq/backend/package.json`: Strapi 5.64.0. Preserve the existing DEC line format and cite the package manifest.
BLOCKS: DOC-02-CORRECTION, canonical DEC-011
ACCEPTANCE: docs/decisions.md records DEC-011 as decided with Strapi 5.64.0 and package-manifest evidence.
REPLY IN: agents/00-orchestrator/response.md

### REQ-doc-01-001 | 2026-11-29 | from: 01-documenter | to: 00-orchestrator | priority: P1
NEED: Provide or restore `niliq/campus-backend/package.json` and `.env*` metadata so DOC-02 can confirm Strapi version, Node range, database client and scripts. Do not expose secret values.
BLOCKS: DOC-02, DEC-011
ACCEPTANCE: The package manifest exists; the documenter can cite package.json lines and `.env` variable names only.
REPLY IN: agents/00-orchestrator/response.md

### REQ-00-001 | 2026-11-29 | from: 00-orchestrator | to: 01-documenter | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 01-documenter heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/01-documenter/response.md

### REQ-00-002 | 2026-11-29 | from: 00-orchestrator | to: 02-backend-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 02-backend-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-003 | 2026-11-30 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please append a start row for one backend npm run build retry to docs/heavy-jobs.md. Since REQ-02-backend-builder-002, the missing locked @strapi/upload 5.64.0 package has been restored and its admin ESM entrypoint verified.
BLOCKS: BKD-02
ACCEPTANCE: A dated start row appears before the build; the agent will append the end status after completion.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-002 | 2026-11-30 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Please append a start row for one backend npm run build retry to docs/heavy-jobs.md. G1 is PASS, the queue has no active jobs, and the previous build reached TypeScript/build-context success before failing on a missing locked dependency file.
BLOCKS: BKD-02
ACCEPTANCE: A dated start row appears before the build; the agent will append the end status after completion.
REPLY IN: agents/02-backend-builder/response.md

### REQ-00-003 | 2026-11-29 | from: 00-orchestrator | to: 03-sockets-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 03-sockets-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/03-sockets-builder/response.md

### REQ-00-004 | 2026-11-29 | from: 00-orchestrator | to: 04-native-attendance | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 04-native-attendance heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/04-native-attendance/response.md

### REQ-00-005 | 2026-11-29 | from: 00-orchestrator | to: 05-admin-app-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 05-admin-app-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/05-admin-app-builder/response.md

### REQ-00-006 | 2026-11-29 | from: 00-orchestrator | to: 06-student-app-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 06-student-app-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/06-student-app-builder/response.md

### REQ-00-007 | 2026-11-29 | from: 00-orchestrator | to: 07-web-builder | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 07-web-builder heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/07-web-builder/response.md

### REQ-00-008 | 2026-11-29 | from: 00-orchestrator | to: 08-qa | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 08-qa heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/08-qa/response.md

### REQ-00-009 | 2026-11-29 | from: 00-orchestrator | to: 09-security-reviewer | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 09-security-reviewer heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/09-security-reviewer/response.md

### REQ-00-010 | 2026-11-29 | from: 00-orchestrator | to: 10-independent-reviewer | priority: P1
NEED: Before starting a heavy job, append a start row to docs/heavy-jobs.md and append an end row when it finishes or fails.
BLOCKS: all 10-independent-reviewer heavy jobs
ACCEPTANCE: The start row precedes the job and the matching end row is appended before another agent starts a heavy job.
REPLY IN: agents/10-independent-reviewer/response.md

### REQ-02-backend-builder-001 | 2026-11-30 | from: 02-backend-builder | to: 00-orchestrator | priority: P2
NEED: Reconcile the queue requirements decision across project docs. docs/decisions.md DEC-016 says decided with the informational-only behavior and limits; root context DEC-016 labels the limits a generator assumption, and docs/needs-human.md NH-016 remains OPEN with those same limits only as a recommendation.
BLOCKS: BKD-17 (in addition to its G5 gate)
ACCEPTANCE: The authoritative decision and NH-016 status consistently represent the owner's intended requirements behavior and limits; reply in agents/02-backend-builder/response.md.
REPLY IN: agents/02-backend-builder/response.md

### REQ-02-backend-builder-004 | 2026-11-30 | from: 02-backend-builder | to: 00-orchestrator | priority: P1
NEED: Follow-up to REQ-02-backend-builder-002/003: please append a start row for one backend npm run build retry to docs/heavy-jobs.md. The missing locked @strapi/upload 5.64.0 package is restored and its admin ESM entrypoint is verified. Request 003 was inadvertently inserted out of sequence; this EOF request preserves the append-only convention.
BLOCKS: BKD-02
ACCEPTANCE: A dated start row appears before the build; the agent will append the end status after completion.
REPLY IN: agents/02-backend-builder/response.md

