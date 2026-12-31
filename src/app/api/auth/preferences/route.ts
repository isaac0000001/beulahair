import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const supportedLanguages = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;

export async function PATCH(request: NextRequest) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) return NextResponse.json({ error: "Sign in to save your language preference." }, { status: 401 });
    const body = await request.json();
    const language = body?.preferredLanguage;
    if (!supportedLanguages.includes(language)) {
      return NextResponse.json({ error: "Choose one of the seven supported languages." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`
      UPDATE customers
      SET preferred_language = ${language}, updated_at = NOW()
      WHERE id = ${customer.id} AND status = 'active'
      RETURNING preferred_language
    `;
    if (!rows[0]) return NextResponse.json({ error: "Customer account is unavailable." }, { status: 404 });
    return NextResponse.json({ ok: true, preferredLanguage: rows[0].preferred_language });
  } catch {
    return NextResponse.json({ error: "Unable to save your language preference." }, { status: 503 });
  }
}
