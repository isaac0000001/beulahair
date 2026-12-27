import test from "node:test";
import assert from "node:assert/strict";
import {
  canManageAdministrators,
  isAdminSessionUsable,
} from "../src/lib/admin-auth-policy.mjs";

const NOW = Date.parse("2026-12-27T12:00:00.000Z");

test("accepts an active administrator session that has not expired", () => {
  assert.equal(
    isAdminSessionUsable("active", "2026-12-27T12:01:00.000Z", NOW),
    true,
  );
});

test("rejects a suspended administrator even when the session is unexpired", () => {
  assert.equal(
    isAdminSessionUsable("suspended", "2026-12-28T12:00:00.000Z", NOW),
    false,
  );
});

test("rejects an expired administrator session", () => {
  assert.equal(
    isAdminSessionUsable("active", "2026-12-27T11:59:59.999Z", NOW),
    false,
  );
});

test("rejects invalid expiry values and unknown statuses", () => {
  assert.equal(isAdminSessionUsable("active", "not-a-date", NOW), false);
  assert.equal(
    isAdminSessionUsable("pending", "2026-12-28T12:00:00.000Z", NOW),
    false,
  );
});

test("allows only the owner role to manage administrator accounts", () => {
  assert.equal(canManageAdministrators("owner"), true);
  assert.equal(canManageAdministrators("admin"), false);
  assert.equal(canManageAdministrators("manager"), false);
  assert.equal(canManageAdministrators(null), false);
  assert.equal(canManageAdministrators(undefined), false);
});
