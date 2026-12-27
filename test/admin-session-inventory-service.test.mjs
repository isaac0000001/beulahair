import test from "node:test";
import assert from "node:assert/strict";
import {
  listAdminSessionsService,
  revokeOtherAdminSessionsService,
} from "../src/lib/admin-session-inventory-service.mjs";

test("lists only sessions for the authenticated administrator and current token hash", async () => {
  const calls = [];
  const repository = {
    async listAdminSessions(input) {
      calls.push(input);
      return [{ id: "session-1", is_current: true }];
    },
  };
  const result = await listAdminSessionsService({
    adminId: "admin-1",
    currentTokenHash: "sha256-hash",
    repository,
  });
  assert.deepEqual(calls, [{ adminId: "admin-1", currentTokenHash: "sha256-hash" }]);
  assert.deepEqual(result, [{ id: "session-1", is_current: true }]);
});

test("does not list sessions without an authenticated admin or current token", async () => {
  let called = false;
  const repository = { async listAdminSessions() { called = true; return []; } };
  assert.deepEqual(await listAdminSessionsService({
    adminId: null, currentTokenHash: "hash", repository,
  }), []);
  assert.deepEqual(await listAdminSessionsService({
    adminId: "admin-1", currentTokenHash: null, repository,
  }), []);
  assert.equal(called, false);
});

test("revokes only other sessions belonging to the authenticated administrator", async () => {
  const calls = [];
  const repository = {
    async revokeOtherAdminSessions(input) { calls.push(input); return 2; },
  };
  const count = await revokeOtherAdminSessionsService({
    adminId: "admin-1",
    currentTokenHash: "current-hash",
    repository,
  });
  assert.equal(count, 2);
  assert.deepEqual(calls, [{ adminId: "admin-1", currentTokenHash: "current-hash" }]);
});

test("does not revoke sessions without an authenticated admin or current token", async () => {
  let called = false;
  const repository = { async revokeOtherAdminSessions() { called = true; return 0; } };
  assert.equal(await revokeOtherAdminSessionsService({
    adminId: null, currentTokenHash: "hash", repository,
  }), 0);
  assert.equal(await revokeOtherAdminSessionsService({
    adminId: "admin-1", currentTokenHash: null, repository,
  }), 0);
  assert.equal(called, false);
});
