import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const topic = typeof body.topic === "string" ? body.topic.trim() : "Other";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (name.length < 2 || name.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        message.length < 5 || message.length > 5000) {
      return NextResponse.json({ error: "Please provide a valid name, email and message." }, { status: 400 });
    }
    // Store enquiries in the audit stream until a dedicated enquiries table is added.
    const sql = getDb();
    await sql`
      INSERT INTO audit_logs (action, entity_type, details)
      VALUES ('customer_contact', 'contact_message',
        jsonb_build_object('name', ${name}, 'email', ${email}, 'phone', ${phone},
                           'topic', ${topic.slice(0, 100)}, 'message', ${message}))
    `;
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not send your message. Please try again." }, { status: 500 });
  }
}
