import { NextRequest, NextResponse } from "next/server";
import { createCustomerSession, hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createEmailVerificationToken, sendVerificationEmail } from "@/lib/email-verification";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 8_192) {
      return NextResponse.json({ error: "Registration request is too large." }, { status: 413 });
    }
    const address = getClientAddress(request);
    if (await isRateLimited(`customer-register:ip:${address}`, 20, 60 * 60)) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > 8_192) {
      return NextResponse.json({ error: "Registration request is too large." }, { status: 413 });
    }
    const body = JSON.parse(rawBody);
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : null;
    const country = typeof body.country === "string" ? body.country.trim() : null;
    const preferredLanguage = body.preferredLanguage === "es" ? "es" : "en";

    if (await isRateLimited(`customer-register:email:${email || "missing"}`, 5, 60 * 60)) {
      return NextResponse.json(
        { error: "Too many registration attempts for this email. Please try again later." },
        { status: 429, headers: { "Retry-After": "3600" } }
      );
    }

    if (fullName.length < 2 || fullName.length > 160) {
      return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (password.length < 12 || password.length > 128) {
      return NextResponse.json({ error: "Password must be between 12 and 128 characters." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const sql = getDb();
    const rows = await sql`
      INSERT INTO customers (full_name, email, password_hash, phone, country, preferred_language)
      VALUES (${fullName}, ${email}, ${passwordHash}, ${phone}, ${country}, ${preferredLanguage})
      RETURNING id, full_name, email, preferred_language, email_verified_at
    `;

    const customer = rows[0];
    await createCustomerSession(String(customer.id));
    let verificationEmailSent = false;
    try {
      const token = await createEmailVerificationToken(String(customer.id));
      verificationEmailSent = await sendVerificationEmail(String(customer.email), fullName, token, preferredLanguage);
    } catch {
      verificationEmailSent = false;
    }

    return NextResponse.json({
      ok: true,
      verificationEmailSent,
      customer: {
        id: customer.id,
        fullName: customer.full_name,
        email: customer.email,
        preferredLanguage: customer.preferred_language,
        emailVerified: Boolean(customer.email_verified_at),
      },
    }, { status: 201 });
  } catch (error) {
    const databaseError = error as { code?: string };
    if (databaseError.code === "23505") {
      return NextResponse.json({ error: "An account with this email may already exist. Try signing in." }, { status: 409 });
    }
    return NextResponse.json({ error: "We could not create your account. Please try again." }, { status: 500 });
  }
}
