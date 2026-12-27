import test from "node:test";
import assert from "node:assert/strict";
import {
  createRecoveryCodes,
  createTotpCode,
  createTotpUri,
  decodeBase32,
  decryptTotpSecret,
  encryptTotpSecret,
  findMatchingTotpStep,
  generateTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from "../src/lib/admin-mfa-crypto.mjs";

test("decodes RFC 4648 base32 secret", () => {
  assert.equal(decodeBase32("JBSWY3DPEHPK3PXP").toString("hex"), "48656c6c6f21deadbeef");
});

test("matches the RFC 6238 SHA-1 six-digit reference vector", () => {
  const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  assert.equal(createTotpCode(secret, 59_000), "287082");
});

test("generates valid random base32 secrets", () => {
  const secret = generateTotpSecret();
  assert.match(secret, /^[A-Z2-7]{32}$/);
  assert.equal(decodeBase32(secret).length, 20);
});

test("creates and verifies a six-digit time-based code", () => {
  const secret = "JBSWY3DPEHPK3PXP";
  const now = 1_700_000_000_000;
  const code = createTotpCode(secret, now);
  assert.match(code, /^\d{6}$/);
  assert.equal(verifyTotpCode(secret, code, now), true);
  assert.equal(verifyTotpCode(secret, code, now + 180_000, 1), false);
  assert.equal(verifyTotpCode(secret, "abcdef", now), false);
});

test("returns the matched TOTP step for atomic replay prevention", () => {
  const secret = "JBSWY3DPEHPK3PXP";
  const now = 1_700_000_000_000;
  const currentStep = Math.floor(now / 1000 / 30);
  const previousCode = createTotpCode(secret, (currentStep - 1) * 30_000);
  assert.equal(findMatchingTotpStep(secret, previousCode, now, 1), currentStep - 1);
  assert.equal(findMatchingTotpStep(secret, previousCode, now, 0), null);
  assert.equal(findMatchingTotpStep(secret, "12345", now, 1), null);
  assert.equal(findMatchingTotpStep(secret, 123456, now, 1), null);
  assert.equal(findMatchingTotpStep(secret, "123456", now, -1), null);
  assert.equal(findMatchingTotpStep(secret, "123456", Number.NaN, 1), null);
});

test("allows the configured adjacent time window", () => {
  const secret = "JBSWY3DPEHPK3PXP";
  const now = 1_700_000_000_000;
  const previous = createTotpCode(secret, now - 30_000);
  assert.equal(verifyTotpCode(secret, previous, now, 1), true);
  assert.equal(verifyTotpCode(secret, previous, now, 0), false);
});

test("encrypts and decrypts TOTP secrets with authenticated encryption", () => {
  const key = "a".repeat(64);
  const encrypted = encryptTotpSecret("JBSWY3DPEHPK3PXP", key);
  assert.notEqual(encrypted, "JBSWY3DPEHPK3PXP");
  assert.equal(decryptTotpSecret(encrypted, key), "JBSWY3DPEHPK3PXP");
  assert.throws(() => decryptTotpSecret(encrypted, "b".repeat(64)));
});

test("rejects malformed encryption keys and payloads", () => {
  assert.throws(() => encryptTotpSecret("secret", "short"));
  assert.throws(() => decryptTotpSecret("not-an-encrypted-secret", "a".repeat(64)));
});

test("creates unique one-time recovery codes and hashes them safely", () => {
  const codes = createRecoveryCodes(10);
  assert.equal(codes.length, 10);
  assert.equal(new Set(codes).size, 10);
  assert.ok(codes.every(code => /^[A-F0-9]{5}(-[A-F0-9]{5}){3}$/.test(code)));
  assert.equal(hashRecoveryCode(codes[0]), hashRecoveryCode(codes[0].toLowerCase()));
  assert.equal(hashRecoveryCode(codes[0]), hashRecoveryCode(codes[0].replace(/-/g, "")));
  assert.equal(hashRecoveryCode("wrong"), null);
});

test("builds a standards-compatible authenticator URI", () => {
  const uri = createTotpUri({ secret: "JBSWY3DPEHPK3PXP", accountName: "admin@example.com" });
  assert.ok(uri.startsWith("otpauth://totp/"));
  assert.ok(uri.includes("secret=JBSWY3DPEHPK3PXP"));
  assert.ok(uri.includes("issuer=Beulahairs"));
});
