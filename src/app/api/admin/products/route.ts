import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const categories = ["wigs", "human-hair", "extensions", "hair-care", "accessories"];
const slugify = (value: string) => value.toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 160);

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const sql = getDb();
    const products = await sql`
      SELECT id, slug, name_en, name_es, description_en, description_es, name_fr, name_de, name_it, name_pt, name_nl, description_fr, description_de, description_it, description_pt, description_nl, category,
             price_eur, price_ngn, stock_quantity, image_url, seo_title, seo_description,
             seo_focus_keyword, seo_keywords, seo_image_alt, seo_description_en, package_weight_kg,
             package_length_cm, package_width_cm, package_height_cm, is_active, is_featured,
             created_at, updated_at
      FROM products ORDER BY created_at DESC
    `;
    return NextResponse.json({ products });
  } catch {
    return NextResponse.json({ error: "Unable to load product inventory." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  try {
    const body = await request.json();
    const nameEn = typeof body.nameEn === "string" ? body.nameEn.trim() : "";
    const nameEs = typeof body.nameEs === "string" ? body.nameEs.trim() : "";
    const descriptionEn = typeof body.descriptionEn === "string" ? body.descriptionEn.trim() : "";
    const descriptionEs = typeof body.descriptionEs === "string" ? body.descriptionEs.trim() : "";\n    const translations = {\n      name_fr: typeof body.name_fr === "string" ? body.name_fr.trim().slice(0, 180) : "", description_fr: typeof body.description_fr === "string" ? body.description_fr.trim().slice(0, 5000) : "",\n      name_de: typeof body.name_de === "string" ? body.name_de.trim().slice(0, 180) : "", description_de: typeof body.description_de === "string" ? body.description_de.trim().slice(0, 5000) : "",\n      name_it: typeof body.name_it === "string" ? body.name_it.trim().slice(0, 180) : "", description_it: typeof body.description_it === "string" ? body.description_it.trim().slice(0, 5000) : "",\n      name_pt: typeof body.name_pt === "string" ? body.name_pt.trim().slice(0, 180) : "", description_pt: typeof body.description_pt === "string" ? body.description_pt.trim().slice(0, 5000) : "",\n      name_nl: typeof body.name_nl === "string" ? body.name_nl.trim().slice(0, 180) : "", description_nl: typeof body.description_nl === "string" ? body.description_nl.trim().slice(0, 5000) : "",\n    };
    const category = typeof body.category === "string" ? body.category : "";
    const priceEUR = Number(body.priceEUR);
    const stock = Number(body.stock);
    const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    const seoTitle = typeof body.seoTitle === "string" ? body.seoTitle.trim().slice(0, 180) : "";
    const seoDescription = typeof body.seoDescription === "string" ? body.seoDescription.trim().slice(0, 160) : "";
    const seoFocusKeyword = typeof body.seoFocusKeyword === "string" ? body.seoFocusKeyword.trim().slice(0, 160) : "";
    const seoKeywords = typeof body.seoKeywords === "string" ? body.seoKeywords.trim().slice(0, 1000) : "";
    const seoImageAlt = typeof body.seoImageAlt === "string" ? body.seoImageAlt.trim().slice(0, 180) : "";
    const seoDescriptionEn = typeof body.seoDescriptionEn === "string" ? body.seoDescriptionEn.trim().slice(0, 160) : "";
    const packageWeightKg = body.packageWeightKg === "" || body.packageWeightKg == null ? null : Number(body.packageWeightKg);
    const packageLengthCm = body.packageLengthCm === "" || body.packageLengthCm == null ? null : Number(body.packageLengthCm);
    const packageWidthCm = body.packageWidthCm === "" || body.packageWidthCm == null ? null : Number(body.packageWidthCm);
    const packageHeightCm = body.packageHeightCm === "" || body.packageHeightCm == null ? null : Number(body.packageHeightCm);
    const parcelValues = [packageWeightKg, packageLengthCm, packageWidthCm, packageHeightCm];
    const parcelProvided = parcelValues.some(value => value !== null);
    const parcelValid = !parcelProvided || (
      parcelValues.every(value => typeof value === "number" && Number.isFinite(value)) &&
      Number(packageWeightKg) > 0 && Number(packageWeightKg) <= 30 &&
      [packageLengthCm, packageWidthCm, packageHeightCm].every(value => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 120)
    );
    const baseSlug = slugify(typeof body.slug === "string" && body.slug.trim() ? body.slug : nameEn);
    const jpegPrefix = "data:image/jpeg;base64,";
    const validImage = !imageUrl ||
      (imageUrl.startsWith("https://") && imageUrl.length <= 2000) ||
      (imageUrl.startsWith(jpegPrefix) && imageUrl.length <= 900000 &&
        /^[A-Za-z0-9+/]+=*$/.test(imageUrl.slice(jpegPrefix.length)));

    if (nameEn.length < 2 || nameEn.length > 180 || nameEs.length < 2 || nameEs.length > 180 ||
        !categories.includes(category) || !baseSlug || !Number.isFinite(priceEUR) || priceEUR < 0 ||
        !Number.isInteger(stock) || stock < 0 || !validImage || !parcelValid) {
      return NextResponse.json({ error: "Please provide valid bilingual product details, prices, stock and (if supplied) complete parcel measurements." }, { status: 400 });
    }

    const sql = getDb();
    let savedProduct: any = null;
    let finalSlug = baseSlug;
    for (let attempt = 1; attempt <= 20; attempt++) {
      finalSlug = attempt === 1 ? baseSlug : `${baseSlug.slice(0, 155)}-${attempt}`;
      const existing = await sql`SELECT id FROM products WHERE slug = ${finalSlug} LIMIT 1`;
      if (existing.length) continue;
      try {
        const rows = await sql`
          INSERT INTO products
            (slug, name_en, name_es, description_en, description_es, name_fr, description_fr, name_de, description_de, name_it, description_it, name_pt, description_pt, name_nl, description_nl, category,
             price_eur, price_ngn, stock_quantity, image_url, package_weight_kg,
             package_length_cm, package_width_cm, package_height_cm, is_active, is_featured,
             seo_title, seo_description, seo_focus_keyword, seo_keywords, seo_image_alt, seo_description_en)
          VALUES
            (${finalSlug}, ${nameEn}, ${nameEs}, ${descriptionEn}, ${descriptionEs}, ${translations.name_fr || null}, ${translations.description_fr}, ${translations.name_de || null}, ${translations.description_de}, ${translations.name_it || null}, ${translations.description_it}, ${translations.name_pt || null}, ${translations.description_pt}, ${translations.name_nl || null}, ${translations.description_nl}, ${category},
             ${priceEUR}, 0, ${stock}, ${imageUrl || null}, ${packageWeightKg},
             ${packageLengthCm}, ${packageWidthCm}, ${packageHeightCm},
             ${body.isActive !== false}, ${body.isFeatured === true},
             ${seoTitle || null}, ${seoDescription || null}, ${seoFocusKeyword || null}, ${seoKeywords}, ${seoImageAlt || null}, ${seoDescriptionEn || null})
          RETURNING *
        `;
        savedProduct = rows[0];
        break;
      } catch (error) {
        const e = error as { code?: string };
        if (e.code !== "23505") throw error;
      }
    }
    if (!savedProduct) return NextResponse.json({ error: "Could not generate a unique product URL. Please try again." }, { status: 409 });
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
