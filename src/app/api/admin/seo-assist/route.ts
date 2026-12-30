import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

export async function POST(request: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });

  try {
    const body = await request.json().catch(() => ({}));
    const nameEn = text(body.nameEn, 180);
    const descriptionEn = text(body.descriptionEn, 4500);
    const category = text(body.category, 60);
    const imageAlt = text(body.imageAlt, 180);
    if (nameEn.length < 2 || !["wigs", "human-hair", "extensions", "hair-care", "accessories"].includes(category)) {
      return NextResponse.json({ error: "Enter a valid product name and category first." }, { status: 400 });
    }

    const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL?.replace(/\/+$/, "");
    const token = process.env.NEON_AI_GATEWAY_TOKEN;
    if (!baseUrl || !token) {
      return NextResponse.json({ error: "The AI writing service is not configured. You can still enter SEO details manually." }, { status: 503 });
    }

    const sql = getDb();
    const bucketKey = createHash("sha256").update("seo-assist:" + admin.id).digest("hex");
    const limits = await sql`
      INSERT INTO api_rate_limits (bucket_key, window_started_at, request_count, expires_at)
      VALUES (${bucketKey}, NOW(), 1, NOW() + INTERVAL '1 hour')
      ON CONFLICT (bucket_key) DO UPDATE SET
        request_count = CASE WHEN api_rate_limits.window_started_at < NOW() - INTERVAL '1 hour' THEN 1 ELSE api_rate_limits.request_count + 1 END,
        window_started_at = CASE WHEN api_rate_limits.window_started_at < NOW() - INTERVAL '1 hour' THEN NOW() ELSE api_rate_limits.window_started_at END,
        expires_at = NOW() + INTERVAL '1 hour'
      RETURNING request_count
    `;
    if (Number(limits[0]?.request_count || 0) > 20) {
      return NextResponse.json({ error: "You have reached the hourly AI writing limit. Please try again later." }, { status: 429 });
    }

    const prompt = [
      "Create accurate, premium ecommerce SEO copy for a luxury hair and beauty store.",
      "Use only the supplied facts. Never invent hair origin, grade, density, lace type, length, colour, certifications, guarantees, shipping promises or product features.",
      "Avoid keyword stuffing, exaggerated claims and repetitive wording. Use natural English suitable for customers in Spain and international buyers.",
      "Return one JSON object with exactly these string fields: descriptionEn, seoTitle, seoDescription, seoFocusKeyword, seoImageAlt, seoDescriptionEn; and seoKeywords as an array of 5 to 10 short phrases.",
      "seoTitle should be concise (ideally 50-60 characters); seoDescription and seoDescriptionEn must each be at most 160 characters.",
      "seoImageAlt should describe only the product facts supplied; do not claim visual details not supplied.",
      JSON.stringify({ nameEn, descriptionEn, category, imageAlt })
    ].join("\n\n");

    const response = await fetch(baseUrl + "/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.NEON_AI_SEO_MODEL || "gpt-5-mini",
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You write precise, honest product SEO. Output valid JSON only." },
          { role: "user", content: prompt }
        ]
      }),
      signal: AbortSignal.timeout(25000),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("SEO assistant gateway returned status", response.status);
      return NextResponse.json({ error: "AI writing is temporarily unavailable. Please try again or enter SEO details manually." }, { status: 502 });
    }
    const result = await response.json();
    const content = result?.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new Error("AI response was empty.");
    const parsed = JSON.parse(content);
    const seoKeywords = Array.isArray(parsed.seoKeywords)
      ? parsed.seoKeywords.filter((value: unknown) => typeof value === "string").map((value: string) => value.trim().slice(0, 80)).filter(Boolean).slice(0, 10)
      : [];
    const output = {
      descriptionEn: text(parsed.descriptionEn, 1200),
      seoTitle: text(parsed.seoTitle, 180),
      seoDescription: text(parsed.seoDescription, 160),
      seoFocusKeyword: text(parsed.seoFocusKeyword, 160),
      seoKeywords,
      seoImageAlt: text(parsed.seoImageAlt, 180),
      seoDescriptionEn: text(parsed.seoDescriptionEn || parsed.seoDescription, 160),
    };
    if (!output.seoTitle || !output.seoDescription || !output.seoFocusKeyword) {
      throw new Error("AI response did not contain complete SEO fields.");
    }
    await sql`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, details)
      VALUES (${admin.id}::uuid, 'seo_assist_generated', 'product',
        jsonb_build_object('category', ${category}, 'model', ${process.env.NEON_AI_SEO_MODEL || "gpt-5-mini"}))
    `;
    return NextResponse.json(output, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("SEO assistant failed:", error);
    return NextResponse.json({ error: "AI writing is temporarily unavailable. Please try again or enter SEO details manually." }, { status: 502 });
  }
}
