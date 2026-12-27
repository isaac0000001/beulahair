import test from "node:test";
import assert from "node:assert/strict";
import { getAuthorizedAdmin } from "../src/lib/admin-route-authorization.mjs";

const admin = { id: "admin-1", role: "admin" };
const owner = { id: "owner-1", role: "owner" };

test("rejects requests without an administrator session", async () => {
  let calls = 0;
  const result = await getAuthorizedAdmin({
    getCurrentAdmin: async () => { calls += 1; return null; },
  });
  assert.equal(result, null);
  assert.equal(calls, 1);
});

test("allows an active administrator session for standard admin policy", async () => {
  const result = await getAuthorizedAdmin({ getCurrentAdmin: async () => admin });
  assert.equal(result, admin);
});

test("rejects a standard administrator from owner-only operations", async () => {
  const result = await getAuthorizedAdmin({
    getCurrentAdmin: async () => admin,
    policy: "owner",
  });
  assert.equal(result, null);
});

test("allows an owner for owner-only operations", async () => {
  const result = await getAuthorizedAdmin({
    getCurrentAdmin: async () => owner,
    policy: "owner",
  });
  assert.equal(result, owner);
});

test("fails closed for an unsupported authorization policy", async () => {
  const result = await getAuthorizedAdmin({
    getCurrentAdmin: async () => owner,
    policy: "superuser",
  });
  assert.equal(result, null);
});

test("propagates session lookup failures so routes can return their existing error response", async () => {
  await assert.rejects(
    getAuthorizedAdmin({ getCurrentAdmin: async () => { throw new Error("session store unavailable"); } }),
    /session store unavailable/,
  );
});
