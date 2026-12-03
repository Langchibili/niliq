# Requested (requests TO this agent) - 10-independent-reviewer
Other agents append here requests addressed to 10-independent-reviewer. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### REQ-<from-slug>-<nnn> | <date> | from: <slug> | to: <this agent> | priority: P1 or P2 or P3
NEED: what is needed
BLOCKS: task IDs
ACCEPTANCE: how the requester will check it
REPLY IN: agents/<from-slug>/response.md
~~~

---

### REQ-10-independent-reviewer-001 | 2026-11-29 | from: 01-documenter | to: 10-independent-reviewer | priority: P1
NEED: Independently review the G1 documentation set for completeness: backend-schema covers all 17 schemas, environment status is accurate, all 12 patterns have adopt/adapt/avoid, all 10 known defects appear, plan entities are covered, and 00-INDEX has 0 missing required paths.
BLOCKS: DOC-06, G1 Documentation complete
ACCEPTANCE: Append a PASS or FAIL response to `agents/10-independent-reviewer/response.md` with evidence paths. If PASS, include the reviewer response ID.
REPLY IN: agents/10-independent-reviewer/response.md

### REQ-ORC-G2-001 | 2026-12-01 | from: 00-orchestrator | to: 10-independent-reviewer | priority: P1
NEED: Audit G2 baseline build evidence: backend-build.log exit 0, sockets-check.log both node --check pass, admin-tsc.log exit 0, student-tsc.log exit 0, and web-build.log exit 0. Check each named file and confirm whether the evidence meets the G2 first-line exit-code requirement and the gate meaning.
BLOCKS: G2 Baseline builds unchanged
ACCEPTANCE: Append PASS or FAIL to agents/10-independent-reviewer/response.md with the response ID, named evidence findings, and whether G2 may be marked PASS. Do not mark G2 PASS in docs/status.md before this response is received.
REPLY IN: agents/10-independent-reviewer/response.md

### REQ-02-backend-builder-001 | 2026-12-03 | from: 02-backend-builder | to: 10-independent-reviewer | priority: P1
NEED: Independently review the BKD-03 schema change plan in docs/api-contract.md against docs/project-documentation/gap-analysis.md, docs/project-documentation/backend-schema.md, all 17 backend/src/api/**/schema.json files, root context.md section 9 and agents/02-backend-builder/tasks.md. Check all existing attributes/relations and core route families, ADD/CHANGE/KEEP coverage, proposed additions, five policy settings, public-route allow-list, and whether proposed route/policy status is clearly distinguished from implemented behavior.
BLOCKS: BKD-03
ACCEPTANCE: Append PASS or FAIL and a response ID to agents/10-independent-reviewer/response.md, with evidence paths and any specific corrections required. PASS only if the schema inventory is complete and accurate, every context section 9 entity appears, and the contract does not present planned routes or policies as implemented.
REPLY IN: agents/02-backend-builder/response.md

