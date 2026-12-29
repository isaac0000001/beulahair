import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getDb } from "@/lib/db";
import { getShippingQuote } from "@/lib/shipping-carriers";\nimport type { DhlPackage } from "@/lib/dhl";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const countries = new Set(["ES","AT","BE","BG","CY","CZ","DE","DK","EE","FI","FR","GR","HR","HU","IE","IT","LT","LU","LV","MT","NL","PL","PT","RO","SE","SI","SK","GB","AD","AL","AM","AZ","BA","BY","CH","GE","IS","LI","MC","MD","ME","MK","NO","RS","RU","SM","TR","UA","VA","XK"]);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const countryCode = typeof body.countryCode === "string" ? body.countryCode.trim().toUpperCase() : "";
    const postalCode = typeof body.postalCode === "string" ? body.postalCode.trim().slice(0,24) : "";
    const city = typeof body.city === "string" ? body.city.trim().slice(0,120) : "";
    const items = Array.isArray(body.items) ? body.items : [];
    if (!countries.has(countryCode) || !postalCode || !city || items.length < 1 || items.length > 50) {
      return NextResponse.json({ error: "Enter a supported European destination and a valid cart." }, { status: 400 });
    }
    const normalized = items.map((item: any) => ({
      productId: typeof item?.productId === "string" ? item.productId : "",
      quantity: Number(item?.quantity),
    }));
    if (normalized.some((item: any) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.productId) ||
      !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20)) {
      return NextResponse.json({ error: "Your cart contains an invalid product or quantity." }, { status: 400 });
    }
    const totalUnits = normalized.reduce((sum: number, item: any) => sum + item.quantity, 0);
    if (totalUnits > 30) return NextResponse.json({ error: "This cart needs a manual carrier parcel assessment. Please continue on WhatsApp." }, { status: 422 });
    const ids = [...new Set(normalized.map((item: any) => item.productId))];
    const sql = getDb();
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const bucketKey = createHash("sha256").update("shipping-quote:" + forwarded).digest("hex");
    const rateLimit = await sql`
      INSERT INTO api_rate_limits (bucket_key, window_started_at, request_count, expires_at)
      VALUES (${bucketKey}, date_trunc('minute', NOW()), 1, NOW() + INTERVAL '2 minutes')
      ON CONFLICT (bucket_key) DO UPDATE SET
        request_count = CASE WHEN api_rate_limits.window_started_at < date_trunc('minute', NOW()) THEN 1 ELSE api_rate_limits.request_count + 1 END,
        window_started_at = CASE WHEN api_rate_limits.window_started_at < date_trunc('minute', NOW()) THEN date_trunc('minute', NOW()) ELSE api_rate_limits.window_started_at END,
        expires_at = NOW() + INTERVAL '2 minutes'
      RETURNING request_count
    `;
    if (Number(rateLimit[0]?.request_count || 0) > 8) {
      return NextResponse.json({ error: "Too many delivery quote requests. Please wait a minute and try again." }, { status: 429 });
    }
    const products = await sql`
      SELECT id, package_weight_kg, package_length_cm, package_width_cm, package_height_cm
      FROM products WHERE id = ANY(${ids}::uuid[]) AND is_active = TRUE
    `;
    if (products.length !== ids.length) return NextResponse.json({ error: "A product in your cart is unavailable." }, { status: 409 });
    const packages: DhlPackage[] = [];
    for (const item of normalized) {
      const product = products.find((p: any) => String(p.id) === item.productId);
      if (!product || !product.package_weight_kg || !product.package_length_cm || !product.package_width_cm || !product.package_height_cm) {
        return NextResponse.json({ error: "Parcel measurements are not yet configured for every product. Our team will confirm delivery on WhatsApp." }, { status: 503 });
      }
      for (let i = 0; i < item.quantity; i++) packages.push({
        weightKg: Number(product.package_weight_kg),
        lengthCm: Number(product.package_length_cm),
        widthCm: Number(product.package_width_cm),
        heightCm: Number(product.package_height_cm),
      });
    }
    const quote = await getShippingQuote({ destinationCountryCode: countryCode, destinationPostalCode: postalCode, destinationCity: city, packages });
    return NextResponse.json({ ok: true, quote }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "DHL quotation is unavailable.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
