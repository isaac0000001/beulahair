import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentCustomer } from "@/lib/auth";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const address = getClientAddress(request);
    if (await isRateLimited(`appointment:ip:${address}`, 10, 60 * 60)) {
      return NextResponse.json(
        { error: "Too many appointment requests. Please try again later." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const country = body.country === "Spain" ? "Spain" : "";
    const service = typeof body.service === "string" ? body.service.trim() : "";
    const appointmentLocal = typeof body.appointmentLocal === "string" ? body.appointmentLocal.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : null;

    if (await isRateLimited(`appointment:email:${email || "missing"}`, 5, 60 * 60)) {
      return NextResponse.json(
        { error: "Too many appointment requests for this email. Please try again later." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    if (name.length < 2 || name.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        phone.length < 6 || phone.length > 40 ||
        !country || service.length < 2 || service.length > 180 ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(appointmentLocal)) {
      return NextResponse.json({ error: "Please complete all required fields with a future appointment date." }, { status: 400 });
    }

    const customer = await getCurrentCustomer();
    const sql = getDb();
    const timezone = "Europe/Madrid";
    const rows = await sql`
      INSERT INTO appointments
        (customer_id, customer_name, customer_email, customer_phone, country, service, appointment_at, timezone, notes)
      SELECT
        ${customer?.id ?? null}::uuid, ${name}, ${email}, ${phone}, ${country}, ${service},
        (${appointmentLocal}::timestamp AT TIME ZONE ${timezone}), ${timezone}, ${notes}
      WHERE (${appointmentLocal}::timestamp AT TIME ZONE ${timezone}) > NOW()
      RETURNING id, appointment_at, status
    `;
    if (!rows.length) {
      return NextResponse.json({ error: "Please select a future appointment date and time in Spain." }, { status: 400 });
    }
    return NextResponse.json({ ok: true, appointment: rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not save your appointment. Please try again." }, { status: 500 });
  }
}
