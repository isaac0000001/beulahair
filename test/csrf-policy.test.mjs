import test from "node:test";
import assert from "node:assert/strict";
import { getMutationOriginRejection } from "../src/lib/csrf-policy.mjs";

const base = {
  method: "POST",
  path: "/api/customer/profile",
  fetchSite: "same-origin",
  origin: "https://shop.example",
  requestOrigin: "https://shop.example",
};

test("allows an exact same-origin mutation", () => {
  assert.equal(getMutationOriginRejection(base), null);
});

test("allows safe methods without requiring an Origin header", () => {
  assert.equal(
    getMutationOriginRejection({ ...base, method: "GET", origin: null }),
    null,
  );
});

test("rejects cross-site Fetch Metadata", () => {
  assert.equal(
    getMutationOriginRejection({ ...base, fetchSite: "cross-site" }),
    "cross-site",
  );
});

test("rejects a missing Origin header", () => {
  assert.equal(
    getMutationOriginRejection({ ...base, origin: null }),
    "origin-required",
  );
});

test("rejects a malformed Origin header", () => {
  assert.equal(
    getMutationOriginRejection({ ...base, origin: "not a URL" }),
    "origin-invalid",
  );
});

test("rejects an origin with a different host", () => {
  assert.equal(
    getMutationOriginRejection({ ...base, origin: "https://attacker.example" }),
    "origin-invalid",
  );
});

test("rejects an origin with a different scheme or port", () => {
  assert.equal(
    getMutationOriginRejection({ ...base, origin: "http://shop.example" }),
    "origin-invalid",
  );
  assert.equal(
    getMutationOriginRejection({ ...base, origin: "https://shop.example:8443" }),
    "origin-invalid",
  );
});

test("allows the Stripe webhook to use its independent signature authentication", () => {
  assert.equal(
    getMutationOriginRejection({
      ...base,
      path: "/api/payments/stripe/webhook",
      origin: null,
      fetchSite: "cross-site",
    }),
    null,
  );
});

test("allows the stock-release cron endpoint to use its bearer authentication", () => {
  assert.equal(
    getMutationOriginRejection({
      ...base,
      path: "/api/cron/release-stock-reservations",
      origin: null,
      fetchSite: "cross-site",
    }),
    null,
  );
});
