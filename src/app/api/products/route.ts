import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categories = ["wigs", "human-hair", "extensions", "hair-care", "accessories"];
const sortOptions = ["featured", "newest", "price-asc", "price-desc", "name"] as const;
const locales = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
type Locale = (typeof locales)[number];

function boundedNumber(value: string | null, fallback: number, min: number, max: number) {
  if (value === null || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}
function isLocale(value: string | null): value is Locale {
  return Boolean(value && (locales as readonly string[]).includes(value));
}
function localized(row: Record<string, unknown>, base: "name" | "description", locale: Locale) {
  const requested = row[`${base}_${locale}`];
  const english = row[`${base}_en`];
  const spanish = row[`${base}_es`];
  return String(requested || english || spanish || "");
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const rawCategory = params.get("category");
    const category = rawCategory && rawCategory !== "all" ? rawCategory : null;
    const requestedLocale = params.get("language");
    const language: Locale = isLocale(requestedLocale) ? requestedLocale : "en";
    const search = (params.get("q") || "").trim().slice(0, 80);
    const sortParam = params.get("sort") || "featured";
    const sort = sortOptions.includes(sortParam as (typeof sortOptions)[number]) ? sortParam : "featured";
    const inStock = params.get("inStock") === "true";
    const minPrice = boundedNumber(params.get("minPrice"), 0, 0, 100000);
    const maxPrice = boundedNumber(params.get("maxPrice"), 100000, 0, 100000);
    if (category && !categories.includes(category)) return NextResponse.json({ error: "Invalid product category." }, { status: 400 });
    if (minPrice > maxPrice) return NextResponse.json({ error: "Minimum price cannot exceed maximum price." }, { status: 400 });

    const rawOffset = Number(params.get("offset") || 0);
    const offset = Number.isFinite(rawOffset) ? Math.min(10000, Math.max(0, Math.floor(rawOffset))) : 0;
    const pageSize = 24;
    const sql = getDb();
    const pattern = `%${search}%`;
    const rows = await sql`
      SELECT id, slug,
        name_en, name_es, name_fr, name_de, name_it, name_pt, name_nl,
        description_en, description_es, description_fr, description_de, description_it, description_pt, description_nl,
        category, price_eur, stock_quantity, image_url, is_featured
      FROM products
      WHERE is_active = TRUE
        AND (${category}::text IS NULL OR category = ${category})
        AND (${search} = '' OR name_en ILIKE ${pattern} OR name_es ILIKE ${pattern}
             OR name_fr ILIKE ${pattern} OR name_de ILIKE ${pattern} OR name_it ILIKE ${pattern}
             OR name_pt ILIKE ${pattern} OR name_nl ILIKE ${pattern}
             OR description_en ILIKE ${pattern} OR description_es ILIKE ${pattern}
             OR description_fr ILIKE ${pattern} OR description_de ILIKE ${pattern}
             OR description_it ILIKE ${pattern} OR description_pt ILIKE ${pattern} OR description_nl ILIKE ${pattern})
        AND price_eur >= ${minPrice} AND price_eur <= ${maxPrice}
        AND (${inStock} = FALSE OR stock_quantity > 0)
      ORDER BY
        CASE WHEN ${sort} = 'price-asc' THEN price_eur END ASC,
        CASE WHEN ${sort} = 'price-desc' THEN price_eur END DESC,
        CASE WHEN ${sort} = 'name' AND ${language} = 'en' THEN name_en END ASC,\n        CASE WHEN ${sort} = 'name' AND ${language} = 'es' THEN name_es END ASC,\n        CASE WHEN ${sort} = 'name' AND ${language} = 'fr' THEN name_fr END ASC,\n        CASE WHEN ${sort} = 'name' AND ${language} = 'de' THEN name_de END ASC,\n        CASE WHEN ${sort} = 'name' AND ${language} = 'it' THEN name_it END ASC,\n        CASE WHEN ${sort} = 'name' AND ${language} = 'pt' THEN name_pt END ASC,\n        CASE WHEN ${sort} = 'name' AND ${language} = 'nl' THEN name_nl END ASC,
        CASE WHEN ${sort} = 'featured' THEN is_featured::int END DESC,
        created_at DESC
      LIMIT ${pageSize + 1} OFFSET ${offset}
    `;
    const hasMore = rows.length > pageSize;
    const products = rows.slice(0, pageSize).map((row) => {
      const p = row as Record<string, unknown>;
      return {
        id: p.id, slug: p.slug, name: localized(p, "name", language),
        description: localized(p, "description", language),
        nameEn: p.name_en, nameEs: p.name_es, nameFR: p.name_fr, nameDE: p.name_de, nameIT: p.name_it, namePT: p.name_pt, nameNL: p.name_nl,
        descriptionEn: p.description_en, descriptionEs: p.description_es, descriptionFr: p.description_fr,
        descriptionDe: p.description_de, descriptionIt: p.description_it, descriptionPt: p.description_pt, descriptionNl: p.description_nl,
        category: p.category, priceEUR: Number(p.price_eur), stock: Number(p.stock_quantity),
        imageUrl: p.image_url, featured: p.is_featured,
      };
    });
    return NextResponse.json({ products, hasMore, pageSize, offset, language },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120", "Vary": "Accept-Language" } });
  } catch {
    return NextResponse.json({ error: "Unable to load products. Please try again." }, { status: 500 });
  }
}
