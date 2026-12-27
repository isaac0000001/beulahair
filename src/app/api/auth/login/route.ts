import { NextRequest, NextResponse } from "next/server";
import { createCustomerSession, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    // Bound the request size before parsing untrusted JSON.
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 8_192) {
      return NextResponse.json({ error: "Invalid sign-in request." }, { status: 413 });
    }

    const address = getClientAddress(request);
    if (await isRateLimited(`customer-login:ip:${address}`, 30, 15 * 60)) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait 15 minutes and try again." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }

    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (await isRateLimited(`customer-login:email:${email || "missing"}`, 10, 15 * 60)) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait 15 minutes and try again." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }

    if (!email || !password || email.length > 254 || password.length > 128) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    const sql = getDb();
    const rows = await sql`
      SELECT id, full_name, email, password_hash, preferred_language, email_verified_at
      FROM customers
      WHERE email = ${email} AND status = 'active'
      LIMIT 1
    `;

    const customer = rows[0];
    if (!customer || !(await verifyPassword(password, String(customer.password_hash)))) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    await createCustomerSession(String(customer.id));
    return NextResponse.json({
      ok: true,
      customer: {
        id: customer.id,
        fullName: customer.full_name,
        email: customer.email,
        preferredLanguage: customer.preferred_language,
        emailVerified: Boolean(customer.email_verified_at),
      },
    });
  } catch {
    return NextResponse.json({ error: "Sign in is temporarily unavailable. Please try again." }, { status: 500 });
  }
}
