import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requiredTables = [
  "customers",
  "admin_users",
  "auth_sessions",
  "products",
  "orders",
  "order_items",
  "appointments",
  "discounts",
  "audit_logs",
] as const;

export async function GET() {
  try {
    const sql = getDb();
    const rows = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        AND table_name IN (
          'customers',
          'admin_users',
          'auth_sessions',
          'products',
          'orders',
          'order_items',
          'appointments',
          'discounts',
          'audit_logs'
        )
    `;

    const existing = new Set(rows.map((row) => String(row.table_name)));
    const missing = requiredTables.filter((table) => !existing.has(table));

    return NextResponse.json({
      ok: missing.length === 0,
      schema: missing.length === 0 ? "ready" : "pending",
      tablesFound: requiredTables.length - missing.length,
      tablesRequired: requiredTables.length,
      missingTables: missing,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to inspect the database schema." },
      { status: 503 }
    );
  }
}
