import test from "node:test";
import assert from "node:assert/strict";
import {
  createAdminSessionService,
  destroyAdminSessionService,
  getCurrentAdminService,
} from "../src/lib/admin-session-service.mjs";

const NOW = Date.parse("2026-12-27T12:00:00.000Z");
const hashToken = (token) => `hashed:${token}`;

function makeHarness(admin = null) {
  const state = { inserted: [], deleted: [], lookedUp: [], cookies: [], admin };
  const repository = {
    async insertSession(input) { state.inserted.push(input); },
    async findAdminSession(tokenHash) {
      state.lookedUp.push(tokenHash);
      return state.admin;
    },
    async deleteAdminSession(tokenHash) { state.deleted.push(tokenHash); },
  };
  const cookieStore = {
    set(...args) { state.cookies.push(args); },
  };
  return { state, repository, cookieStore };
}

test("creates a random-token session using only its hash in storage", async () => {
  const { state, repository, cookieStore } = makeHarness();
  await createAdminSessionService({
    adminId: "admin-123",
    repository,
    cookieStore,
    createToken: () => "opaque-random-token",
    hashToken,
    now: () => NOW,
    secure: true,
  });

  assert.equal(state.inserted.length, 1);
  assert.deepEqual(state.inserted[0], {
    adminId: "admin-123",
    tokenHash: "hashed:opaque-random-token",
    expiresAt: new Date(NOW + 8 * 86400000),
  });
  assert.equal(state.cookies.length, 1);
  assert.equal(state.cookies[0][0], "beulahairs_admin_session");
  assert.equal(state.cookies[0][1], "opaque-random-token");
  assert.deepEqual(state.cookies[0][2], {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(NOW + 8 * 86400000),
  });
});

test("does not set a session cookie if database insertion fails", async () => {
  const { state, repository, cookieStore } = makeHarness();
  repository.insertSession = async () => { throw new Error("database unavailable"); };

  await assert.rejects(
    createAdminSessionService({
      adminId: "admin-123",
      repository,
      cookieStore,
      createToken: () => "opaque-random-token",
      hashToken,
      now: () => NOW,
    }),
    /database unavailable/,
  );
  assert.equal(state.cookies.length, 0);
});

test("looks up a session by token hash and returns no internal status or expiry", async () => {
  const { state, repository } = makeHarness({
    id: "admin-123",
    full_name: "Admin",
    email: "admin@example.test",
    role: "owner",
    status: "active",
    expires_at: new Date(NOW + 60_000),
  });
  const result = await getCurrentAdminService({
    token: "opaque-random-token",
    repository,
    hashToken,
    now: () => NOW,
  });

  assert.deepEqual(state.lookedUp, ["hashed:opaque-random-token"]);
  assert.deepEqual(result, {
    id: "admin-123",
    full_name: "Admin",
    email: "admin@example.test",
    role: "owner",
  });
});

test("does not query storage when the session cookie is absent", async () => {
  const { state, repository } = makeHarness();
  const result = await getCurrentAdminService({
    token: undefined,
    repository,
    hashToken,
    now: () => NOW,
  });
  assert.equal(result, null);
  assert.equal(state.lookedUp.length, 0);
});

test("rejects suspended and expired administrators after session lookup", async () => {
  for (const admin of [
    { status: "suspended", expires_at: new Date(NOW + 60_000) },
    { status: "active", expires_at: new Date(NOW - 1) },
  ]) {
    const { repository } = makeHarness({
      id: "admin-123",
      full_name: "Admin",
      email: "admin@example.test",
      role: "admin",
      ...admin,
    });
    assert.equal(
      await getCurrentAdminService({
        token: "token",
        repository,
        hashToken,
        now: () => NOW,
      }),
      null,
    );
  }
});

test("logout revokes the hashed session and expires the browser cookie", async () => {
  const { state, repository, cookieStore } = makeHarness();
  await destroyAdminSessionService({
    token: "opaque-random-token",
    repository,
    cookieStore,
    hashToken,
    secure: true,
  });

  assert.deepEqual(state.deleted, ["hashed:opaque-random-token"]);
  assert.equal(state.cookies.length, 1);
  assert.equal(state.cookies[0][0], "beulahairs_admin_session");
  assert.equal(state.cookies[0][1], "");
  assert.equal(state.cookies[0][2].httpOnly, true);
  assert.equal(state.cookies[0][2].secure, true);
  assert.equal(state.cookies[0][2].expires.getTime(), 0);
});

test("logout without a token still expires the browser cookie without a database delete", async () => {
  const { state, repository, cookieStore } = makeHarness();
  await destroyAdminSessionService({
    token: undefined,
    repository,
    cookieStore,
    hashToken,
  });
  assert.equal(state.deleted.length, 0);
  assert.equal(state.cookies.length, 1);
});
