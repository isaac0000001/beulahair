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
    const rows = category
      ? await sql`
          SELECT id, slug, name_en, name_es, description_en, description_es,
                 category, price_eur, price_ngn, stock_quantity, image_url, is_featured
          FROM products
          WHERE is_active = TRUE AND category = ${category}
          ORDER BY is_featured DESC, created_at DESC
        `
      : await sql`
          SELECT id, slug, name_en, name_es, description_en, description_es,
                 category, price_eur, price_ngn, stock_quantity, image_url, is_featured
          FROM products
          WHERE is_active = TRUE
          ORDER BY is_featured DESC, created_at DESC
        `;
    const products = rows.map((p) => ({
      id: p.id, slug: p.slug,
      name: language === "es" ? p.name_es : p.name_en,
      description: language === "es" ? p.description_es : p.description_en,
      nameEn: p.name_en, nameEs: p.name_es,
      descriptionEn: p.description_en, descriptionEs: p.description_es,
      category: p.category,
      priceEUR: Number(p.price_eur), priceNGN: Number(p.price_ngn),
      stock: Number(p.stock_quantity), imageUrl: p.image_url,
      featured: p.is_featured,
    }));
    return NextResponse.json({ products });
  } catch {
    return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
  }
}
