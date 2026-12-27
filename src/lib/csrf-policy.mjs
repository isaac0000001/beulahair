const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const serverToServerPaths = new Set([
  "/api/payments/stripe/webhook",
  "/api/cron/release-stock-reservations",
]);

/**
 * Returns a stable rejection reason for an unsafe cross-origin mutation,
 * or null when the request may continue to the route handler.
 */
export function getMutationOriginRejection({
  method,
  path,
  fetchSite,
  origin,
  requestOrigin,
}) {
  if (!unsafeMethods.has(method.toUpperCase())) return null;
  if (serverToServerPaths.has(path)) return null;
  if (fetchSite?.toLowerCase() === "cross-site") return "cross-site";
  if (!origin) return "origin-required";

  try {
    if (new URL(origin).origin !== requestOrigin) return "origin-invalid";
  } catch {
    return "origin-invalid";
  }

  return null;
}
