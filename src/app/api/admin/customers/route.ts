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
    const customers = await sql`
      SELECT id, full_name, email, phone, country, preferred_language,
             email_verified_at, status, created_at
      FROM customers ORDER BY created_at DESC LIMIT 500
    `;
    return NextResponse.json({ customers });
  } catch {
    return NextResponse.json({ error: "Unable to load customers." }, { status: 500 });
  }
}