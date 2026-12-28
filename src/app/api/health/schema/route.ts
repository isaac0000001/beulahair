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
  "order_stock_reservations",
  "api_rate_limits",
  "payment_transactions",
  "payment_webhook_events",
] as const;

const requiredOrderColumns = ["inventory_review_required", "payment_status"] as const;

const requiredProductColumns = [
  "name_fr", "name_de", "name_it", "name_pt", "name_nl",
  "description_fr", "description_de", "description_it", "description_pt", "description_nl",
  "reserved_stock",
] as const;

export async function GET() {
  try {
    const sql = getDb();
    const [tableRows, columnRows, productColumnRows, orderColumnRows] = await Promise.all([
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
      sql`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'products'
          AND column_name = ANY(${requiredProductColumns})
      `,
      sql`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'orders'
          AND column_name = ANY(${requiredOrderColumns})
      `,
    ]);

    const existing = new Set(tableRows.map((row) => String(row.table_name)));
    const missingTables = requiredTables.filter((table) => !existing.has(table));
    const hasEmailVerificationColumn = columnRows.length > 0;
    const existingProductColumns = new Set(productColumnRows.map((row) => String(row.column_name)));
    const missingProductColumns = requiredProductColumns.filter((column) => !existingProductColumns.has(column));
    const existingOrderColumns = new Set(orderColumnRows.map((row) => String(row.column_name)));
    const missingOrderColumns = requiredOrderColumns.filter((column) => !existingOrderColumns.has(column));
    const ok = missingTables.length === 0 && hasEmailVerificationColumn &&
      missingProductColumns.length === 0 && missingOrderColumns.length === 0;

    return NextResponse.json({
      ok,
      schema: ok ? "ready" : "pending",
      tablesFound: requiredTables.length - missingTables.length,
      tablesRequired: requiredTables.length,
      missingTables,
      missingColumns: [
        ...(hasEmailVerificationColumn ? [] : ["customers.email_verified_at"]),
        ...missingProductColumns.map((column) => `products.${column}`),
        ...missingOrderColumns.map((column) => `orders.${column}`),
      ],
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to inspect the database schema." },
      { status: 503 }
    );
  }
}
