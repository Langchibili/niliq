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

