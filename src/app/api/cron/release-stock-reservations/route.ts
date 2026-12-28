import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || !header.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

async function runCleanup(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const sql = getDb();
    const result = await sql`SELECT release_expired_order_stock_reservations() AS released_count`;
    const cleanup = await sql`SELECT cleanup_expired_api_rate_limits() AS deleted_count`;
    return NextResponse.json({
      ok: true,
      releasedCount: Number(result[0]?.released_count ?? 0),
      expiredRateLimitBucketsDeleted: Number(cleanup[0]?.deleted_count ?? 0),
    });
  } catch {
    return NextResponse.json(
      { error: "Expired stock reservations could not be processed." },
      { status: 503 }
    );
  }
}


/** Vercel Cron invokes scheduled routes with GET requests. */
export async function GET(request: NextRequest) {
  return runCleanup(request);
}

/** Keep POST available for external schedulers and manual operations. */
export async function POST(request: NextRequest) {
  return runCleanup(request);
}
