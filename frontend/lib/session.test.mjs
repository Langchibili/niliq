import assert from "node:assert/strict";
import test from "node:test";
import {
  accountRoles,
  accountScopeDocumentIds,
  choosePostSignInPath,
  normalizeQueueEntries,
  queueRequirements,
  validateQueueDraft,
} from "./session.mjs";

test("combines server roles with the primary account type", () => {
  assert.deepEqual(accountRoles({ accountType: "lecturer", roles: ["queueAdmin"] }), [
    "queueAdmin",
    "lecturer",
  ]);
});

test("normalizes the ordered queue requirements for display", () => {
  assert.deepEqual(queueRequirements([{ text: "NRC", order: 0 }, "Result slip", " "]), [
    "NRC",
    "Result slip",
  ]);
});

test("validates queue title, requirement count, length, blanks, and duplicates", () => {
  assert.equal(validateQueueDraft("A", []), "Enter a title between 3 and 120 characters.");
  assert.equal(validateQueueDraft("Valid title", ["NRC", "nrc"]), "Remove duplicate requirements before saving.");
  assert.equal(validateQueueDraft("Valid title", [null]), "Each requirement must be plain text between 1 and 100 characters.");
  assert.equal(validateQueueDraft("Valid title", [" ".repeat(1)]), "Each requirement must be between 1 and 100 characters.");
  assert.equal(validateQueueDraft("Valid title", ["x".repeat(101)]), "Each requirement must be between 1 and 100 characters.");
  assert.equal(validateQueueDraft("Valid title", Array(21).fill("NRC")), "Add no more than 20 requirements.");
  assert.equal(validateQueueDraft("Valid title", ["NRC"]), null);
});

test("routes after sign-in only from server role fields or queue verification mode", () => {
  assert.equal(
    choosePostSignInPath({ accountType: "lecturer", roles: ["lecturer", "queueAdmin"] }, "staff"),
    "/portal",
  );
  assert.equal(choosePostSignInPath({ accountType: "lecturer" }, "staff"), "/attendance");
  assert.equal(choosePostSignInPath({ accountType: "queueAdmin" }, "queueAdmin"), "/queues");
  assert.equal(choosePostSignInPath({ accountType: "branchAdmin" }, "staff"), "/settings");
});

test("extracts only server-provided institution scope identifiers", () => {
  assert.deepEqual(
    accountScopeDocumentIds({
      universityDocumentId: "university-1",
      branch: { documentId: "branch-2" },
    }),
    { universityDocumentId: "university-1", branchDocumentId: "branch-2" },
  );
});

test("normalizes live queue entries to display-safe fields", () => {
  assert.deepEqual(
    normalizeQueueEntries({
      data: [
        {
          documentId: "entry-1",
          queueEntryPosition: 2,
          queueEntryState: "called",
          queueEntryCalledAt: "2026-12-16T05:00:00.000Z",
          queueEntryStudent: {
            studentFullName: "Ada Student",
            studentNumber: "20240001",
          },
        },
      ],
    }),
    [{
      documentId: "entry-1",
      position: 2,
      state: "called",
      joinedAt: undefined,
      calledAt: "2026-12-16T05:00:00.000Z",
      studentName: "Ada Student",
      studentNumber: "20240001",
    }],
  );
});

test("normalizes nested entry payloads and excludes terminal queue states", () => {
  assert.deepEqual(
    normalizeQueueEntries({
      data: {
        entries: [
          {
            documentId: "entry-waiting",
            state: "waiting",
            position: 3,
            studentName: "Waiting Student",
            studentNumber: "3003",
          },
          {
            documentId: "entry-called",
            state: "called",
            position: 1,
            calledAt: "2026-12-16T05:00:00.000Z",
            studentName: "Called Student",
            studentNumber: "1001",
          },
          {
            documentId: "entry-done",
            state: "done",
            position: 2,
          },
        ],
      },
    }),
    [
      {
        documentId: "entry-called",
        position: 1,
        state: "called",
        joinedAt: undefined,
        calledAt: "2026-12-16T05:00:00.000Z",
        studentName: "Called Student",
        studentNumber: "1001",
      },
      {
        documentId: "entry-waiting",
        position: 3,
        state: "waiting",
        joinedAt: undefined,
        calledAt: undefined,
        studentName: "Waiting Student",
        studentNumber: "3003",
      },
    ],
  );
});
