import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getAuthorizedAdmin } from "@/lib/admin-route-authorization.mjs";
import { getDb } from "@/lib/db";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categories = ["wigs", "human-hair", "extensions", "hair-care", "accessories"];
const slugify = (value: string) => value.toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 160);

export async function GET() {
  const admin = await getAuthorizedAdmin({ getCurrentAdmin });
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const sql = getDb();
    const products = await sql`
      SELECT id, slug, name_en, name_es, description_en, description_es, name_fr, name_de, name_it, name_pt, name_nl, description_fr, description_de, description_it, description_pt, description_nl, category,
             price_eur, price_ngn, stock_quantity, reserved_stock,
             (stock_quantity - reserved_stock) AS available_stock, image_url, is_active, is_featured,
             seo_title, seo_description, seo_focus_keyword, seo_keywords, seo_image_alt, seo_title_en, seo_description_en, seo_image_alt_en, seo_title_es, seo_description_es, seo_image_alt_es, seo_title_fr, seo_description_fr, seo_image_alt_fr, seo_title_de, seo_description_de, seo_image_alt_de, seo_title_it, seo_description_it, seo_image_alt_it, seo_title_pt, seo_description_pt, seo_image_alt_pt, seo_title_nl, seo_description_nl, seo_image_alt_nl,
             created_at, updated_at
      FROM products ORDER BY created_at DESC
    `;
    return NextResponse.json({ products });
  } catch {
    return NextResponse.json({ error: "Unable to load product inventory." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await getAuthorizedAdmin({ getCurrentAdmin });
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const parsed = await readBoundedJson(request, 1_250_000);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid product request." }, { status: parsed.status });
    }
    const body = parsed.body;
    const nameEn = typeof body.nameEn === "string" ? body.nameEn.trim() : "";
    const nameEs = typeof body.nameEs === "string" ? body.nameEs.trim() : "";
    const descriptionEn = typeof body.descriptionEn === "string" ? body.descriptionEn.trim() : "";
    const descriptionEs = typeof body.descriptionEs === "string" ? body.descriptionEs.trim() : "";
    const translations = {
      name_fr: typeof body.name_fr === "string" ? body.name_fr.trim().slice(0, 180) : "",
      description_fr: typeof body.description_fr === "string" ? body.description_fr.trim().slice(0, 5000) : "",
      name_de: typeof body.name_de === "string" ? body.name_de.trim().slice(0, 180) : "",
      description_de: typeof body.description_de === "string" ? body.description_de.trim().slice(0, 5000) : "",
      name_it: typeof body.name_it === "string" ? body.name_it.trim().slice(0, 180) : "",
      description_it: typeof body.description_it === "string" ? body.description_it.trim().slice(0, 5000) : "",
      name_pt: typeof body.name_pt === "string" ? body.name_pt.trim().slice(0, 180) : "",
      description_pt: typeof body.description_pt === "string" ? body.description_pt.trim().slice(0, 5000) : "",
      name_nl: typeof body.name_nl === "string" ? body.name_nl.trim().slice(0, 180) : "",
      description_nl: typeof body.description_nl === "string" ? body.description_nl.trim().slice(0, 5000) : "",
    };
    const seoText = (key: string, maximumLength: number): string | null => {
      const value = body[key];
      return typeof value === "string" ? value.trim().slice(0, maximumLength) || null : null;
    };
    const localizedSeo = ["en","es","fr","de","it","pt","nl"].reduce((acc: Record<string, string | null>, lang: string) => {
      acc[`seo_title_${lang}`] = seoText(`seo_title_${lang}`, 180);
      acc[`seo_description_${lang}`] = seoText(`seo_description_${lang}`, 160);
      acc[`seo_image_alt_${lang}`] = seoText(`seo_image_alt_${lang}`, 180);
      return acc;
    }, {});
    localizedSeo["seo_description_en"] = localizedSeo["seo_description_en"] || (typeof body.seoDescriptionEn === "string" ? body.seoDescriptionEn.trim().slice(0, 160) || null : null);
    const category = typeof body.category === "string" ? body.category : "";
    const priceEUR = Number(body.priceEUR);
    const stock = Number(body.stock);
    const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    const baseSlug = slugify(typeof body.slug === "string" && body.slug.trim() ? body.slug : nameEn);
    const jpegPrefix = "data:image/jpeg;base64,";
    const validImage = !imageUrl ||
      (imageUrl.startsWith("https://") && imageUrl.length <= 2000) ||
      (imageUrl.startsWith(jpegPrefix) && imageUrl.length <= 900000 &&
        /^[A-Za-z0-9+/]+=*$/.test(imageUrl.slice(jpegPrefix.length)));

    if (nameEn.length < 2 || nameEn.length > 180 || nameEs.length < 2 || nameEs.length > 180 ||
        !categories.includes(category) || !baseSlug ||
        !Number.isFinite(priceEUR) || priceEUR < 0 ||
        !Number.isInteger(stock) || stock < 0 || !validImage) {
      return NextResponse.json({ error: "Please provide valid bilingual product details, category, prices and stock." }, { status: 400 });
    }

    const sql = getDb();
    let savedProduct: any = null;
    let finalSlug = baseSlug;

    // Generate a unique product URL automatically (for example, black-curly-wig-2).
    for (let attempt = 1; attempt <= 20; attempt++) {
      finalSlug = attempt === 1 ? baseSlug : `${baseSlug.slice(0, 155)}-${attempt}`;
      const existing = await sql`SELECT id FROM products WHERE slug = ${finalSlug} LIMIT 1`;
      if (existing.length) continue;

      try {
        const rows = await sql`
          INSERT INTO products
            (slug, name_en, name_es, description_en, description_es, name_fr, description_fr, name_de, description_de, name_it, description_it, name_pt, description_pt, name_nl, description_nl, category,
             price_eur, price_ngn, stock_quantity, image_url, is_active, is_featured,
             seo_title, seo_description, seo_focus_keyword, seo_keywords, seo_image_alt, seo_title_en, seo_description_en, seo_image_alt_en, seo_title_es, seo_description_es, seo_image_alt_es, seo_title_fr, seo_description_fr, seo_image_alt_fr, seo_title_de, seo_description_de, seo_image_alt_de, seo_title_it, seo_description_it, seo_image_alt_it, seo_title_pt, seo_description_pt, seo_image_alt_pt, seo_title_nl, seo_description_nl, seo_image_alt_nl)
          VALUES
            (${finalSlug}, ${nameEn}, ${nameEs}, ${descriptionEn}, ${descriptionEs}, ${translations.name_fr}, ${translations.description_fr}, ${translations.name_de}, ${translations.description_de}, ${translations.name_it}, ${translations.description_it}, ${translations.name_pt}, ${translations.description_pt}, ${translations.name_nl}, ${translations.description_nl}, ${category},
             ${priceEUR}, 0, ${stock}, ${imageUrl || null},
             ${body.isActive !== false}, ${body.isFeatured === true},
             ${String(body.seoTitle || "").trim().slice(0, 180) || null},
             ${String(body.seoDescription || "").trim().slice(0, 160) || null},
             ${String(body.seoFocusKeyword || "").trim().slice(0, 160) || null},
             ${String(body.seoKeywords || "").trim().slice(0, 1200)},
             ${String(body.seoImageAlt || "").trim().slice(0, 180) || null},
             ${localizedSeo["seo_title_en"]}, ${localizedSeo["seo_description_en"]}, ${localizedSeo["seo_image_alt_en"]},
             ${localizedSeo["seo_title_es"]}, ${localizedSeo["seo_description_es"]}, ${localizedSeo["seo_image_alt_es"]},
             ${localizedSeo["seo_title_fr"]}, ${localizedSeo["seo_description_fr"]}, ${localizedSeo["seo_image_alt_fr"]},
             ${localizedSeo["seo_title_de"]}, ${localizedSeo["seo_description_de"]}, ${localizedSeo["seo_image_alt_de"]},
             ${localizedSeo["seo_title_it"]}, ${localizedSeo["seo_description_it"]}, ${localizedSeo["seo_image_alt_it"]},
             ${localizedSeo["seo_title_pt"]}, ${localizedSeo["seo_description_pt"]}, ${localizedSeo["seo_image_alt_pt"]},
             ${localizedSeo["seo_title_nl"]}, ${localizedSeo["seo_description_nl"]}, ${localizedSeo["seo_image_alt_nl"]})
          RETURNING *
        `;
        savedProduct = rows[0];
        break;
      } catch (error) {
        const e = error as { code?: string };
        if (e.code !== "23505") throw error;
      }
    }

    if (!savedProduct) {
      return NextResponse.json({ error: "Could not generate a unique product URL. Please try again." }, { status: 409 });
    }

    await sql`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id, details)
      VALUES (${admin.id}::uuid, 'product_created', 'product', ${savedProduct.id}::uuid,
        jsonb_build_object('slug', ${finalSlug}, 'name_en', ${nameEn}))
    `;
    return NextResponse.json({ ok: true, product: savedProduct }, { status: 201 });
  } catch (error) {
    const e = error as { code?: string };
    if (e.code === "23505") return NextResponse.json({ error: "A product with that URL slug already exists." }, { status: 409 });
    return NextResponse.json({ error: "Unable to save product." }, { status: 500 });
  }
}
