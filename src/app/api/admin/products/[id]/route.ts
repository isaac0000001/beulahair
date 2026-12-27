import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getAuthorizedAdmin } from "@/lib/admin-route-authorization.mjs";
import { getDb } from "@/lib/db";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const admin = await getAuthorizedAdmin({ getCurrentAdmin });
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid product." }, { status: 400 });
  }
  try {
    const parsed = await readBoundedJson(request, 1_250_000);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid product request." }, { status: parsed.status });
    }
    const body = parsed.body;
    const nameEn = typeof body.nameEn === "string" ? body.nameEn.trim() : "";
    const nameEs = typeof body.nameEs === "string" ? body.nameEs.trim() : "";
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
    const descriptionEn = typeof body.descriptionEn === "string" ? body.descriptionEn.trim() : "";
    const descriptionEs = typeof body.descriptionEs === "string" ? body.descriptionEs.trim() : "";
    if (nameEn.length < 2 || nameEn.length > 180 || nameEs.length < 2 || nameEs.length > 180 ||
        !["wigs", "human-hair", "extensions", "hair-care", "accessories"].includes(category) ||
        !Number.isFinite(priceEUR) || priceEUR < 0 ||
        !Number.isInteger(stock) || stock < 0 ||
        (imageUrl && !((/^https:\/\/.+/i.test(imageUrl) && imageUrl.length <= 2000) || (/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(imageUrl) && imageUrl.length <= 900000)))) {
      return NextResponse.json({ error: "Please provide valid product details." }, { status: 400 });
    }
    const sql = getDb();
    const inventory = await sql`
      SELECT reserved_stock FROM products WHERE id = ${id}::uuid LIMIT 1
    `;
    if (!inventory.length) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    if (stock < Number(inventory[0].reserved_stock)) {
      return NextResponse.json(
        { error: "Stock cannot be reduced below the quantity already reserved for customer checkouts." },
        { status: 409 }
      );
    }
    const rows = await sql`
      UPDATE products SET
        name_en = ${nameEn}, name_es = ${nameEs},
        description_en = ${descriptionEn}, description_es = ${descriptionEs},
        name_fr = ${translations.name_fr}, description_fr = ${translations.description_fr},
        name_de = ${translations.name_de}, description_de = ${translations.description_de},
        name_it = ${translations.name_it}, description_it = ${translations.description_it},
        name_pt = ${translations.name_pt}, description_pt = ${translations.description_pt},
        name_nl = ${translations.name_nl}, description_nl = ${translations.description_nl},
        category = ${category}, price_eur = ${priceEUR}, price_ngn = 0,
        stock_quantity = ${stock}, image_url = ${imageUrl || null},
        is_active = ${body.isActive !== false}, is_featured = ${body.isFeatured === true},
        seo_title = ${String(body.seoTitle || "").trim().slice(0, 180) || null},
        seo_description = ${String(body.seoDescription || "").trim().slice(0, 160) || null},
        seo_focus_keyword = ${String(body.seoFocusKeyword || "").trim().slice(0, 160) || null},
        seo_keywords = ${String(body.seoKeywords || "").trim().slice(0, 1200)},
        seo_image_alt = ${String(body.seoImageAlt || "").trim().slice(0, 180) || null},
        seo_title_en = ${localizedSeo["seo_title_en"]},
        seo_description_en = ${localizedSeo["seo_description_en"]},
        seo_image_alt_en = ${localizedSeo["seo_image_alt_en"]},
        seo_title_es = ${localizedSeo["seo_title_es"]},
        seo_description_es = ${localizedSeo["seo_description_es"]},
        seo_image_alt_es = ${localizedSeo["seo_image_alt_es"]},
        seo_title_fr = ${localizedSeo["seo_title_fr"]},
        seo_description_fr = ${localizedSeo["seo_description_fr"]},
        seo_image_alt_fr = ${localizedSeo["seo_image_alt_fr"]},
        seo_title_de = ${localizedSeo["seo_title_de"]},
        seo_description_de = ${localizedSeo["seo_description_de"]},
        seo_image_alt_de = ${localizedSeo["seo_image_alt_de"]},
        seo_title_it = ${localizedSeo["seo_title_it"]},
        seo_description_it = ${localizedSeo["seo_description_it"]},
        seo_image_alt_it = ${localizedSeo["seo_image_alt_it"]},
        seo_title_pt = ${localizedSeo["seo_title_pt"]},
        seo_description_pt = ${localizedSeo["seo_description_pt"]},
        seo_image_alt_pt = ${localizedSeo["seo_image_alt_pt"]},
        seo_title_nl = ${localizedSeo["seo_title_nl"]},
        seo_description_nl = ${localizedSeo["seo_description_nl"]},
        seo_image_alt_nl = ${localizedSeo["seo_image_alt_nl"]}
      WHERE id = ${id}::uuid AND reserved_stock <= ${stock} RETURNING *
    `;
    if (!rows.length) return NextResponse.json({ error: "Product stock changed during this update. Please refresh and try again." }, { status: 409 });
    await sql`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id, details)
      VALUES (${admin.id}::uuid, 'product_updated', 'product', ${id}::uuid,
        jsonb_build_object('name_en', ${nameEn}))
    `;
    return NextResponse.json({ ok: true, product: rows[0] });
  } catch {
    return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  const admin = await getAuthorizedAdmin({ getCurrentAdmin });
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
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
