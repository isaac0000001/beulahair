import test from "node:test";
import assert from "node:assert/strict";
import { arePaymentsEnabled } from "../src/lib/payment-gate.mjs";

test("payments remain disabled unless the explicit switch and a valid Stripe key are present", () => {
  assert.equal(arePaymentsEnabled({ PAYMENTS_ENABLED: "false", STRIPE_SECRET_KEY: "sk_test_example" }), false);
  assert.equal(arePaymentsEnabled({ PAYMENTS_ENABLED: "true" }), false);
  assert.equal(arePaymentsEnabled({ PAYMENTS_ENABLED: "true", STRIPE_SECRET_KEY: "invalid" }), false);
  assert.equal(arePaymentsEnabled({ PAYMENTS_ENABLED: "TRUE", STRIPE_SECRET_KEY: "sk_test_example" }), false);
  assert.equal(arePaymentsEnabled({ PAYMENTS_ENABLED: "true", STRIPE_SECRET_KEY: "sk_test_example" }), true);
});
