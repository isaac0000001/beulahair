export function arePaymentsEnabled(env = process.env) {
  const secret = env.STRIPE_SECRET_KEY;
  return env.PAYMENTS_ENABLED === "true" &&
    typeof secret === "string" && /^sk_(test|live)_/.test(secret);
}
