import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sql = getDb();
    const rows = await sql`SELECT 1 AS database_connected`;

    return NextResponse.json({
      ok: true,
      database: rows[0]?.database_connected === 1,
      service: "beulahairs-api",
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Database connection is not configured or unavailable.",
      },
      { status: 503 }
    );
  }
}
