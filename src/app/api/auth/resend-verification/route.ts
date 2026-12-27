import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { createEmailVerificationToken, sendVerificationEmail } from "@/lib/email-verification";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const address = getClientAddress(request);
    if (await isRateLimited(`customer-resend-verification:ip:${address}`, 10, 60 * 60)) {
      return NextResponse.json(
        { error: "Too many verification requests. Please try again later." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }
    const customer = await getCurrentCustomer();
    if (!customer) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    const sql = getDb();
    const rows = await sql`SELECT email_verified_at FROM customers WHERE id = ${customer.id}::uuid LIMIT 1`;
    if (rows[0]?.email_verified_at) return NextResponse.json({ ok: true, verified: true });
    const recent = await sql`
      SELECT id FROM email_verification_tokens
      WHERE customer_id = ${customer.id}::uuid
        AND created_at > NOW() - INTERVAL '60 seconds'
      LIMIT 1
    `;
    if (recent.length) return NextResponse.json({ error: "Please wait one minute before requesting another email." }, { status: 429 });
    const token = await createEmailVerificationToken(String(customer.id));
    const sent = await sendVerificationEmail(String(customer.email), String(customer.full_name), token, customer.preferred_language === "es" ? "es" : "en");
    if (!sent) return NextResponse.json({ error: "Email delivery is not configured yet. Please contact Beulahairs support." }, { status: 503 });
    return NextResponse.json({ ok: true, sent: true });
  } catch {
    return NextResponse.json({ error: "Unable to send a verification email right now." }, { status: 500 });
  }
}
