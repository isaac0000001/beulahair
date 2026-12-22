import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentCustomer } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const country = body.country === "Nigeria" ? "Nigeria" : body.country === "Spain" ? "Spain" : "";
    const service = typeof body.service === "string" ? body.service.trim() : "";
    const appointmentAt = typeof body.appointmentAt === "string" ? new Date(body.appointmentAt) : null;
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : null;

    if (name.length < 2 || name.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        phone.length < 6 || phone.length > 40 ||
        !country || service.length < 2 || service.length > 180 ||
        !appointmentAt || Number.isNaN(appointmentAt.getTime()) || appointmentAt.getTime() <= Date.now()) {
      return NextResponse.json({ error: "Please complete all required fields with a future appointment date." }, { status: 400 });
    }

    const customer = await getCurrentCustomer();
    const sql = getDb();
    const timezone = country === "Spain" ? "Europe/Madrid" : "Africa/Lagos";
    const rows = await sql`
      INSERT INTO appointments
        (customer_id, customer_name, customer_email, customer_phone, country, service, appointment_at, timezone, notes)
      VALUES
        (${customer?.id ?? null}::uuid, ${name}, ${email}, ${phone}, ${country}, ${service},
         ${appointmentAt.toISOString()}::timestamptz, ${timezone}, ${notes})
      RETURNING id, appointment_at, status
    `;
    return NextResponse.json({ ok: true, appointment: rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not save your appointment. Please try again." }, { status: 500 });
  }
}
