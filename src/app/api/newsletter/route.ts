import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const address = getClientAddress(request);
    if (await isRateLimited(`newsletter:ip:${address}`, 20, 60 * 60)) {
      return NextResponse.json({ error: "Too many subscription attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": "3600" } });
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 4_096) {
      return NextResponse.json({ error: "Invalid subscription request." }, { status: 413 });
    }

    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const supportedLanguages = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
    const language = supportedLanguages.includes(body.language) ? body.language : "en";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({
        error: language === "es" ? "Introduce un correo electrónico válido."
          : language === "fr" ? "Veuillez saisir une adresse e-mail valide."
          : language === "de" ? "Bitte geben Sie eine gültige E-Mail-Adresse ein."
          : language === "it" ? "Inserisci un indirizzo email valido."
          : language === "pt" ? "Introduza um endereço de e-mail válido."
          : language === "nl" ? "Vul een geldig e-mailadres in."
          : "Please enter a valid email address."
      }, { status: 400 });
    }

    if (await isRateLimited(`newsletter:email:${email}`, 3, 24 * 60 * 60)) {
      return NextResponse.json({ error: "This email has reached the subscription request limit. Please try again tomorrow." },
        { status: 429, headers: { "Retry-After": "86400" } });
    }

    const sql = getDb();
    await sql`
      INSERT INTO newsletter_subscribers (email, language, is_subscribed, subscribed_at, updated_at)
      VALUES (${email}, ${language}, TRUE, NOW(), NOW())
      ON CONFLICT (email) DO UPDATE
      SET language = EXCLUDED.language, is_subscribed = TRUE, updated_at = NOW()
    `;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to subscribe right now. Please try again later." }, { status: 500 });
  }
}
