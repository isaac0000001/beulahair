import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_SECONDS = 30;
const DIGITS = 6;

export function generateTotpSecret() {
  const bytes = randomBytes(20);
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32[(value << (5 - bits)) & 31];
  return output;
}

export function decodeBase32(input) {
  if (typeof input !== "string") throw new Error("Invalid TOTP secret.");
  const normalized = input.toUpperCase().replace(/=+$/g, "").replace(/\s/g, "");
  if (!normalized || !/^[A-Z2-7]+$/.test(normalized)) throw new Error("Invalid TOTP secret.");
  let bits = 0;
  let value = 0;
  const output = [];
  for (const char of normalized) {
    value = (value << 5) | BASE32.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(output);
}

export function createTotpCode(secret, timeMs = Date.now()) {
  if (!Number.isFinite(timeMs) || timeMs < 0) throw new Error("Invalid TOTP timestamp.");
  const counter = Math.floor(timeMs / 1000 / STEP_SECONDS);
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", decodeBase32(secret)).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(binary % (10 ** DIGITS)).padStart(DIGITS, "0");
}

/**
 * Returns the matched 30-second counter so callers can atomically reject
 * replayed codes by comparing it with the administrator's last accepted step.
 */
export function findMatchingTotpStep(secret, suppliedCode, timeMs = Date.now(), window = 1) {
  if (
    typeof suppliedCode !== "string" ||
    !/^\d{6}$/.test(suppliedCode) ||
    !Number.isFinite(timeMs) ||
    timeMs < 0 ||
    !Number.isInteger(window) ||
    window < 0 ||
    window > 2
  ) return null;

  const supplied = Buffer.from(suppliedCode);
  const currentStep = Math.floor(timeMs / 1000 / STEP_SECONDS);
  for (let offset = -window; offset <= window; offset += 1) {
    const step = currentStep + offset;
    if (step < 0) continue;
    const expected = Buffer.from(createTotpCode(secret, step * STEP_SECONDS * 1000));
    if (expected.length === supplied.length && timingSafeEqual(expected, supplied)) return step;
  }
  return null;
}

export function verifyTotpCode(secret, suppliedCode, timeMs = Date.now(), window = 1) {
  return findMatchingTotpStep(secret, suppliedCode, timeMs, window) !== null;
}

function encryptionKey(keyHex) {
  if (typeof keyHex !== "string" || !/^[a-f0-9]{64}$/i.test(keyHex)) {
    throw new Error("ADMIN_MFA_ENCRYPTION_KEY must be a 64-character hexadecimal key.");
  }
  return Buffer.from(keyHex, "hex");
}

export function encryptTotpSecret(secret, keyHex) {
  const key = encryptionKey(keyHex);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function decryptTotpSecret(payload, keyHex) {
  const [version, ivText, tagText, ciphertextText, extra] = String(payload).split(".");
  if (version !== "v1" || !ivText || !tagText || !ciphertextText || extra) {
    throw new Error("Invalid encrypted MFA secret.");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(keyHex), Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextText, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export function createRecoveryCodes(count = 10) {
  if (!Number.isInteger(count) || count < 1 || count > 20) throw new Error("Invalid recovery code count.");
  return Array.from({ length: count }, () => {
    const raw = randomBytes(10).toString("hex").toUpperCase();
    return raw.match(/.{1,5}/g).join("-");
  });
}

export function hashRecoveryCode(code) {
  const normalized = String(code).replace(/[-\s]/g, "").toUpperCase();
  if (!/^[A-F0-9]{20}$/.test(normalized)) return null;
  return createHash("sha256").update(normalized).digest("hex");
}

export function createTotpUri({ secret, accountName, issuer = "Beulahairs" }) {
  const label = encodeURIComponent(issuer) + ":" + encodeURIComponent(accountName);
  const query = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: String(DIGITS),
    period: String(STEP_SECONDS),
  });
  return "otpauth://totp/" + label + "?" + query.toString();
}
