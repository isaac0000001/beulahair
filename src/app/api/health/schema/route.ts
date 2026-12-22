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
  "contact_messages",
  "email_verification_tokens",
] as const;

export async function GET() {
  try {
    const sql = getDb();
    const [tableRows, columnRows] = await Promise.all([
      sql`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
          AND table_name = ANY(${requiredTables})
      `,
      sql`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'customers'
          AND column_name = 'email_verified_at'
      `,
    ]);

    const existing = new Set(tableRows.map((row) => String(row.table_name)));
    const missingTables = requiredTables.filter((table) => !existing.has(table));
    const hasEmailVerificationColumn = columnRows.length > 0;
    const ok = missingTables.length === 0 && hasEmailVerificationColumn;

    return NextResponse.json({
      ok,
      schema: ok ? "ready" : "pending",
      tablesFound: requiredTables.length - missingTables.length,
      tablesRequired: requiredTables.length,
      missingTables,
      missingColumns: hasEmailVerificationColumn ? [] : ["customers.email_verified_at"],
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to inspect the database schema." },
      { status: 503 }
    );
  }
}
