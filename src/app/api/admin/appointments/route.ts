import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getAuthorizedAdmin } from "@/lib/admin-route-authorization.mjs";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthorizedAdmin({ getCurrentAdmin });
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const sql = getDb();
    const appointments = await sql`
      SELECT id, customer_name, customer_email, customer_phone, country, service,
             appointment_at, timezone, notes, status, created_at
      FROM appointments ORDER BY appointment_at DESC LIMIT 200
    `;
    return NextResponse.json({ appointments });
  } catch {
    return NextResponse.json({ error: "Unable to load appointments." }, { status: 500 });
  }
}
