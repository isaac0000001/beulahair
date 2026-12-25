import { createHash } from "node:crypto";
import { getDb } from "@/lib/db";

/**
 * Atomic, database-backed fixed-window rate limit.
 * The supplied bucket is hashed before storage so IPs/emails are not retained.
 * Returns true when the request is over the configured limit.
 */
export async function isRateLimited(
  bucket: string,
  maximum: number,
  windowSeconds: number
): Promise<boolean> {
  const key = createHash("sha256").update(bucket, "utf8").digest("hex");
  const sql = getDb();
  const rows = await sql`
    INSERT INTO api_rate_limits (bucket_key, window_started_at, request_count, expires_at)
    VALUES (
      ${key},
      NOW(),
      1,
      NOW() + make_interval(secs => ${windowSeconds})
    )
    ON CONFLICT (bucket_key) DO UPDATE
    SET
      request_count = CASE
        WHEN api_rate_limits.window_started_at <= NOW() - make_interval(secs => ${windowSeconds})
          THEN 1
        ELSE api_rate_limits.request_count + 1
      END,
      window_started_at = CASE
        WHEN api_rate_limits.window_started_at <= NOW() - make_interval(secs => ${windowSeconds})
          THEN NOW()
        ELSE api_rate_limits.window_started_at
      END,
      expires_at = NOW() + make_interval(secs => ${windowSeconds}),
      updated_at = NOW()
    RETURNING request_count
  `;
  return Number(rows[0]?.request_count ?? maximum + 1) > maximum;
}

/** Use the last forwarded address (the proxy-appended hop) as a fallback. */
export function getClientAddress(request: Request): string {
  const netlifyAddress = request.headers.get("x-nf-client-connection-ip")?.trim();
  if (netlifyAddress) return netlifyAddress.slice(0, 128);
  const realAddress = request.headers.get("x-real-ip")?.trim();
  if (realAddress) return realAddress.slice(0, 128);
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const lastHop = forwarded.split(",").at(-1)?.trim();
    if (lastHop) return lastHop.slice(0, 128);
  }
  return "unknown";
}
