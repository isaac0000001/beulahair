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
    const messages = await sql`
      SELECT id, customer_name, customer_email, customer_phone, topic, message, status, created_at
      FROM contact_messages ORDER BY created_at DESC LIMIT 200
    `;
    return NextResponse.json({ messages });
  } catch {
    return NextResponse.json({ error: "Unable to load customer messages. Check that the contact_messages migration has been run." }, { status: 500 });
  }
}