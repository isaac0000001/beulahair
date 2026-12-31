import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid product." }, { status: 400 });
  }
  try {
    const body = await request.json();
    const nameEn = typeof body.nameEn === "string" ? body.nameEn.trim() : "";
    const nameEs = typeof body.nameEs === "string" ? body.nameEs.trim() : "";
    const category = typeof body.category === "string" ? body.category : "";
    const priceEUR = Number(body.priceEUR);
    const stock = Number(body.stock);
    const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    const descriptionEn = typeof body.descriptionEn === "string" ? body.descriptionEn.trim().slice(0, 4500) : "";
    const descriptionEs = typeof body.descriptionEs === "string" ? body.descriptionEs.trim().slice(0, 4500) : "";\n    const translations = {\n      name_fr: typeof body.name_fr === "string" ? body.name_fr.trim().slice(0, 180) : "", description_fr: typeof body.description_fr === "string" ? body.description_fr.trim().slice(0, 5000) : "",\n      name_de: typeof body.name_de === "string" ? body.name_de.trim().slice(0, 180) : "", description_de: typeof body.description_de === "string" ? body.description_de.trim().slice(0, 5000) : "",\n      name_it: typeof body.name_it === "string" ? body.name_it.trim().slice(0, 180) : "", description_it: typeof body.description_it === "string" ? body.description_it.trim().slice(0, 5000) : "",\n      name_pt: typeof body.name_pt === "string" ? body.name_pt.trim().slice(0, 180) : "", description_pt: typeof body.description_pt === "string" ? body.description_pt.trim().slice(0, 5000) : "",\n      name_nl: typeof body.name_nl === "string" ? body.name_nl.trim().slice(0, 180) : "", description_nl: typeof body.description_nl === "string" ? body.description_nl.trim().slice(0, 5000) : "",\n    };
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
    if (nameEn.length < 2 || nameEn.length > 180 || nameEs.length < 2 || nameEs.length > 180 ||
        !["wigs", "human-hair", "extensions", "hair-care", "accessories"].includes(category) ||
        !Number.isFinite(priceEUR) || priceEUR < 0 || !Number.isInteger(stock) || stock < 0 || !parcelValid ||
        (imageUrl && !((/^https:\/\/.+/i.test(imageUrl) && imageUrl.length <= 2000) || (/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(imageUrl) && imageUrl.length <= 900000)))) {
      return NextResponse.json({ error: "Please provide valid product details and complete parcel measurements if supplied." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql`
      UPDATE products SET
        name_en = ${nameEn}, name_es = ${nameEs},
        description_en = ${descriptionEn}, description_es = ${descriptionEs},\n        name_fr = ${translations.name_fr || null}, description_fr = ${translations.description_fr},\n        name_de = ${translations.name_de || null}, description_de = ${translations.description_de},\n        name_it = ${translations.name_it || null}, description_it = ${translations.description_it},\n        name_pt = ${translations.name_pt || null}, description_pt = ${translations.description_pt},\n        name_nl = ${translations.name_nl || null}, description_nl = ${translations.description_nl},
        category = ${category}, price_eur = ${priceEUR}, price_ngn = 0,
        stock_quantity = ${stock}, image_url = ${imageUrl || null},
        package_weight_kg = ${packageWeightKg}, package_length_cm = ${packageLengthCm},
        package_width_cm = ${packageWidthCm}, package_height_cm = ${packageHeightCm},
        is_active = ${body.isActive !== false}, is_featured = ${body.isFeatured === true},
        seo_title = ${seoTitle || null}, seo_description = ${seoDescription || null},
        seo_focus_keyword = ${seoFocusKeyword || null}, seo_keywords = ${seoKeywords},
        seo_image_alt = ${seoImageAlt || null}, seo_description_en = ${seoDescriptionEn || null}
      WHERE id = ${id}::uuid RETURNING *
    `;
    if (!rows.length) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    await sql`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id, details)
      VALUES (${admin.id}::uuid, 'product_updated', 'product', ${id}::uuid,
        jsonb_build_object('name_en', ${nameEn}, 'seo_updated', TRUE))
    `;
    return NextResponse.json({ ok: true, product: rows[0] });
  } catch {
    return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid product." }, { status: 400 });
  }
  try {
    const sql = getDb();
    const rows = await sql`UPDATE products SET is_active = FALSE WHERE id = ${id}::uuid RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    await sql`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id)
      VALUES (${admin.id}::uuid, 'product_archived', 'product', ${id}::uuid)
    `;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to archive product." }, { status: 500 });
  }
}
