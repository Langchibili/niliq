import assert from "node:assert/strict";
import test from "node:test";
import { accountRoles, queueRequirements, validateQueueDraft } from "./session.mjs";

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
