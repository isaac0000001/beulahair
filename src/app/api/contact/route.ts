import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const address = getClientAddress(request);
    if (await isRateLimited(`contact:ip:${address}`, 10, 60 * 60)) {
      return NextResponse.json(
        { error: "Too many messages. Please try again later." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const topic = typeof body.topic === "string" ? body.topic.trim().slice(0, 100) : "Other";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (await isRateLimited(`contact:email:${email || "missing"}`, 5, 60 * 60)) {
      return NextResponse.json(
        { error: "Too many messages from this email. Please try again later." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    if (name.length < 2 || name.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        message.length < 5 || message.length > 5000) {
      return NextResponse.json({ error: "Please provide a valid name, email and message." }, { status: 400 });
    }
    const sql = getDb();
    await sql`
      INSERT INTO contact_messages (customer_name, customer_email, customer_phone, topic, message)
      VALUES (${name}, ${email}, ${phone}, ${topic || "Other"}, ${message})
    `;
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not send your message. Please try again." }, { status: 500 });
  }
}
