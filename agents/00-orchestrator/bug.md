# Bugs - 00-orchestrator
Agent 00-orchestrator appends here. Append only: never overwrite, edit or delete earlier entries. Format (defined once in agents/README.md):

~~~
### BUG-<slug>-<nnn> | <date> | severity S1-S4 | found by: <slug>
STEPS: numbered
EXPECTED: text
ACTUAL: text
EVIDENCE: path
STATUS: OPEN or FIXED or WONTFIX
~~~

---

### BUG-ROUTE-AUTH-001 | 2026-12-16 | severity S2 | found by: 08-qa
STEPS: 1. Read backend/src/api/attendance-record/routes/check-in.ts. 2. Run `cd backend && npm run test:route-inventory`. 3. Observe the custom-route inventory test's explicit-policy assertions.
EXPECTED: Custom authenticated routes declare auth:true and explicit policies.
ACTUAL: POST /attendance-sessions/:documentId/check-ins omits auth:true. The sync and peer check-in route declarations in the same file use the same pattern and also omit auth:true.
EVIDENCE: route-inventory test exit 1, 1 pass/1 fail. The failure stops at the check-in route before sync/peer assertions.
STATUS: OPEN

### BUG-ROUTE-CONTRACT-002 | 2026-12-16 | severity S3 | found by: 08-qa
STEPS: 1. Read backend/src/api/queue-entry/routes/custom-queue-entry.ts. 2. Run `cd backend && npm run test:route-inventory`. 3. Observe the custom-route contract assertion for every documented route.
EXPECTED: GET /api/queues/:documentId/entries is listed in docs/api-contract.md and the route's explicit not-revoked and role policy is preserved.
ACTUAL: The implemented GET route at backend/src/api/queue-entry/routes/custom-queue-entry.ts is absent from docs/api-contract.md, so route-inventory exits 1 at the contract assertion.
EVIDENCE: `npm run test:route-inventory` exit 1; 1 test passed and 1 test failed; exact assertion: Undocumented route: GET /api/queues/:documentId/entries.
STATUS: OPEN

