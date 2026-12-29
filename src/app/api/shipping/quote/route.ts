import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getDhlQuote } from "@/lib/dhl";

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
    const sql = getDb();
    const ids = [...new Set(normalized.map((item: any) => item.productId))];
    const products = await sql`SELECT id FROM products WHERE id = ANY(${ids}::uuid[]) AND is_active = TRUE`;
    if (products.length !== ids.length) return NextResponse.json({ error: "A product in your cart is unavailable." }, { status: 409 });
    const itemWeight = Number(process.env.DHL_ITEM_WEIGHT_KG);
    if (!Number.isFinite(itemWeight) || itemWeight <= 0 || itemWeight > 30) {
      return NextResponse.json({ error: "DHL parcel weight is not configured yet. Our team will confirm delivery on WhatsApp." }, { status: 503 });
    }
    const totalUnits = normalized.reduce((sum: number, item: any) => sum + item.quantity, 0);
    const quote = await getDhlQuote({
      destinationCountryCode: countryCode,
      destinationPostalCode: postalCode,
      destinationCity: city,
      weightKg: Math.round(totalUnits * itemWeight * 100) / 100,
    });
    return NextResponse.json({ ok: true, quote }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "DHL quotation is unavailable.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
