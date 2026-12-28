import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categories = ["wigs", "human-hair", "extensions", "hair-care", "accessories"];
const sortOptions = ["featured", "newest", "price-asc", "price-desc", "name"] as const;

function boundedNumber(value: string | null, fallback: number, min: number, max: number) {
  if (value === null || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const rawCategory = params.get("category");
    const category = rawCategory && rawCategory !== "all" ? rawCategory : null;
    const language = ["en","es","fr","de","it","pt","nl"].includes(params.get("language") || "") ? (params.get("language") as "en"|"es"|"fr"|"de"|"it"|"pt"|"nl") : "en";
    const search = (params.get("q") || "").trim().slice(0, 80);
    const sortParam = params.get("sort") || "featured";
    const sort = sortOptions.includes(sortParam as (typeof sortOptions)[number]) ? sortParam : "featured";
    const inStock = params.get("inStock") === "true";
    const minPrice = boundedNumber(params.get("minPrice"), 0, 0, 100000);
    const maxPrice = boundedNumber(params.get("maxPrice"), 100000, 0, 100000);
    if (category && !categories.includes(category)) {
      return NextResponse.json({ error: "Invalid product category." }, { status: 400 });
    }
    if (minPrice > maxPrice) {
      return NextResponse.json({ error: "Minimum price cannot exceed maximum price." }, { status: 400 });
    }

    const rawOffset = Number(params.get("offset") || 0);
    const offset = Number.isFinite(rawOffset) ? Math.min(10000, Math.max(0, Math.floor(rawOffset))) : 0;
    const pageSize = 24;
    const sql = getDb();
    const pattern = `%${search}%`;
    const rows = await sql`
      SELECT id, slug, name_en, name_es, description_en, description_es, name_fr, name_de, name_it, name_pt, name_nl, description_fr, description_de, description_it, description_pt, description_nl,
             category, price_eur, stock_quantity, reserved_stock, image_url, is_featured
      FROM products
      WHERE is_active = TRUE
        AND (${category}::text IS NULL OR category = ${category})
        AND (${search} = '' OR name_en ILIKE ${pattern} OR name_es ILIKE ${pattern}
             OR description_en ILIKE ${pattern} OR description_es ILIKE ${pattern} OR name_fr ILIKE ${pattern} OR name_de ILIKE ${pattern} OR name_it ILIKE ${pattern} OR name_pt ILIKE ${pattern} OR name_nl ILIKE ${pattern} OR description_fr ILIKE ${pattern} OR description_de ILIKE ${pattern} OR description_it ILIKE ${pattern} OR description_pt ILIKE ${pattern} OR description_nl ILIKE ${pattern})
        AND price_eur >= ${minPrice} AND price_eur <= ${maxPrice}
        AND (${inStock} = FALSE OR stock_quantity - reserved_stock > 0)
      ORDER BY
        CASE WHEN ${sort} = 'price-asc' THEN price_eur END ASC,
        CASE WHEN ${sort} = 'price-desc' THEN price_eur END DESC,
        CASE WHEN ${sort} = 'name' AND ${language} = 'es' THEN name_es END ASC,
        CASE WHEN ${sort} = 'name' AND ${language} = 'en' THEN name_en END ASC,
        CASE WHEN ${sort} = 'name' AND ${language} = 'fr' THEN COALESCE(NULLIF(name_fr,''), name_en) END ASC,
        CASE WHEN ${sort} = 'name' AND ${language} = 'de' THEN COALESCE(NULLIF(name_de,''), name_en) END ASC,
        CASE WHEN ${sort} = 'name' AND ${language} = 'it' THEN COALESCE(NULLIF(name_it,''), name_en) END ASC,
        CASE WHEN ${sort} = 'name' AND ${language} = 'pt' THEN COALESCE(NULLIF(name_pt,''), name_en) END ASC,
        CASE WHEN ${sort} = 'name' AND ${language} = 'nl' THEN COALESCE(NULLIF(name_nl,''), name_en) END ASC,
        CASE WHEN ${sort} = 'featured' THEN is_featured::int END DESC,
        created_at DESC
      LIMIT ${pageSize + 1} OFFSET ${offset}
    `;
    const hasMore = rows.length > pageSize;
    const products = rows.slice(0, pageSize).map((p) => ({
      id: p.id,
      slug: p.slug,
      name: language === "es" ? p.name_es : language === "fr" ? (p.name_fr || p.name_en) : language === "de" ? (p.name_de || p.name_en) : language === "it" ? (p.name_it || p.name_en) : language === "pt" ? (p.name_pt || p.name_en) : language === "nl" ? (p.name_nl || p.name_en) : p.name_en,
      description: language === "es" ? p.description_es : language === "fr" ? (p.description_fr || p.description_en) : language === "de" ? (p.description_de || p.description_en) : language === "it" ? (p.description_it || p.description_en) : language === "pt" ? (p.description_pt || p.description_en) : language === "nl" ? (p.description_nl || p.description_en) : p.description_en,
      nameEn: p.name_en,
      nameEs: p.name_es,
      descriptionEn: p.description_en,
      descriptionEs: p.description_es,
      nameFR: p.name_fr || "", descriptionFR: p.description_fr || "",
      nameDE: p.name_de || "", descriptionDE: p.description_de || "",
      nameIT: p.name_it || "", descriptionIT: p.description_it || "",
      namePT: p.name_pt || "", descriptionPT: p.description_pt || "",
      nameNL: p.name_nl || "", descriptionNL: p.description_nl || "",
      category: p.category,
      priceEUR: Number(p.price_eur),
      stock: Math.max(0, Number(p.stock_quantity) - Number(p.reserved_stock)),
      imageUrl: p.image_url,
      featured: p.is_featured,
    }));
    return NextResponse.json(
      { products, hasMore, pageSize, offset },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } },
    );
  } catch {
    return NextResponse.json({ error: "Unable to load products. Please try again." }, { status: 500 });
  }
}
