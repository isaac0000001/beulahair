import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categories = ["wigs", "human-hair", "extensions", "hair-care", "accessories"];

export async function GET(request: NextRequest) {
  try {
    const category = request.nextUrl.searchParams.get("category");
    const language = request.nextUrl.searchParams.get("language") === "es" ? "es" : "en";
    if (category && !categories.includes(category)) {
      return NextResponse.json({ error: "Invalid product category." }, { status: 400 });
    }
    const sql = getDb();
    const rawOffset = Number(request.nextUrl.searchParams.get("offset") || 0);
    const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.floor(rawOffset)) : 0;
    const pageSize = 24;
    const rows = category
      ? await sql`
          SELECT id, slug, name_en, name_es, description_en, description_es,
                 category, price_eur, stock_quantity, image_url, is_featured
          FROM products
          WHERE is_active = TRUE AND category = ${category}
          ORDER BY is_featured DESC, created_at DESC
          LIMIT ${pageSize + 1} OFFSET ${offset}
        `
      : await sql`
          SELECT id, slug, name_en, name_es, description_en, description_es,
                 category, price_eur, stock_quantity, image_url, is_featured
          FROM products
          WHERE is_active = TRUE
          ORDER BY is_featured DESC, created_at DESC
          LIMIT ${pageSize + 1} OFFSET ${offset}
        `;
    const hasMore = rows.length > pageSize;
    const products = rows.slice(0, pageSize).map((p) => ({
      id: p.id, slug: p.slug,
      name: language === "es" ? p.name_es : p.name_en,
      description: language === "es" ? p.description_es : p.description_en,
      nameEn: p.name_en, nameEs: p.name_es,
      descriptionEn: p.description_en, descriptionEs: p.description_es,
      category: p.category,
      priceEUR: Number(p.price_eur),
      stock: Number(p.stock_quantity), imageUrl: p.image_url,
      featured: p.is_featured,
    }));
    return NextResponse.json({ products, hasMore }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
  } catch {
    return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
  }
}
