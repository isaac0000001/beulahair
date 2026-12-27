import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
function safe(value: string) {
  return value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character] || character));
}

export async function POST(request: NextRequest) {
  try {
    const address = getClientAddress(request);
    if (await isRateLimited(`admin-password-reset:ip:${address}`, 10, 15 * 60)) {
      return NextResponse.json(
        { ok: true, message: "If an active administrator account uses that email, a password reset link will be sent shortly." },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid password-reset request." }, { status: parsed.status });
    }
    const body = parsed.body;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    if (await isRateLimited(`admin-password-reset:email:${email}`, 5, 60 * 60)) {
      return NextResponse.json(
        { ok: true, message: "If an active administrator account uses that email, a password reset link will be sent shortly." },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.ADMIN_PASSWORD_RESET_FROM;
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
    if (!apiKey || !from || !baseUrl) {
      return NextResponse.json({ error: "Password reset email is temporarily unavailable. Please contact the website owner." }, { status: 503 });
    }

    const sql = getDb();
    const rows = await sql`
      SELECT id, full_name, email
      FROM admin_users
      WHERE email = ${email} AND status = 'active'
      LIMIT 1
    `;
    const admin = rows[0];

    // Keep the response identical for known and unknown administrator addresses.
    if (admin) {
      const token = randomBytes(32).toString("base64url");
      const tokenHash = digest(token);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await sql`UPDATE admin_password_resets SET used_at = NOW() WHERE admin_user_id = ${admin.id}::uuid AND used_at IS NULL`;
      await sql`
        INSERT INTO admin_password_resets (admin_user_id, token_hash, expires_at)
        VALUES (${admin.id}::uuid, ${tokenHash}, ${expiresAt.toISOString()}::timestamptz)
      `;

      const resetUrl = `${baseUrl.replace(/\/$/, "")}/admin/reset-password?token=${encodeURIComponent(token)}`;
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from,
            to: [String(admin.email)],
            subject: "Reset your Beulahairs administrator password",
            html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:30px auto;padding:32px;border:1px solid #d8e9b6;border-radius:16px;color:#30451f"><p style="letter-spacing:4px;color:#789b45;font-size:12px">BEULAHAIRS · SECURE ADMIN</p><h1 style="font-family:Georgia,serif">Password reset</h1><p>Hello ${safe(String(admin.full_name))},</p><p>We received a request to reset the password for your administrator account. This link expires in 30 minutes and can only be used once.</p><p style="margin:30px 0"><a href="${resetUrl}" style="background:#526f31;color:white;padding:14px 22px;border-radius:8px;text-decoration:none">Reset administrator password</a></p><p>If you did not request this, you can ignore this email. Your password will not change.</p></div>`
          })
        });
        if (!response.ok) {
          await sql`DELETE FROM admin_password_resets WHERE token_hash = ${tokenHash}`;
        }
      } catch {
        await sql`DELETE FROM admin_password_resets WHERE token_hash = ${tokenHash}`;
      }
    }

    return NextResponse.json(
      { ok: true, message: "If an active administrator account uses that email, a password reset link will be sent shortly." },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Password reset is temporarily unavailable. Please try again later." }, { status: 500 });
  }
}
