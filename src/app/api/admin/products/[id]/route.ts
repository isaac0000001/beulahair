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
    const priceNGN = Number(body.priceNGN);
    const stock = Number(body.stock);
    const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    const descriptionEn = typeof body.descriptionEn === "string" ? body.descriptionEn.trim() : "";
    const descriptionEs = typeof body.descriptionEs === "string" ? body.descriptionEs.trim() : "";
    if (nameEn.length < 2 || nameEn.length > 180 || nameEs.length < 2 || nameEs.length > 180 ||
        !["wigs", "human-hair", "extensions", "hair-care", "accessories"].includes(category) ||
        !Number.isFinite(priceEUR) || priceEUR < 0 || !Number.isFinite(priceNGN) || priceNGN < 0 ||
        !Number.isInteger(stock) || stock < 0 ||
        (imageUrl && (!/^https:\/\/.+/i.test(imageUrl) || imageUrl.length > 2000))) {
      return NextResponse.json({ error: "Please provide valid product details." }, { status: 400 });
    }
    const sql = getDb();
    const rows = await sql\`
      UPDATE products SET
        name_en = \${nameEn}, name_es = \${nameEs},
        description_en = \${descriptionEn}, description_es = \${descriptionEs},
        category = \${category}, price_eur = \${priceEUR}, price_ngn = \${priceNGN},
        stock_quantity = \${stock}, image_url = \${imageUrl || null},
        is_active = \${body.isActive !== false}, is_featured = \${body.isFeatured === true}
      WHERE id = \${id}::uuid RETURNING *
    \`;
    if (!rows.length) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    await sql\`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id, details)
      VALUES (\${admin.id}::uuid, 'product_updated', 'product', \${id}::uuid,
        jsonb_build_object('name_en', \${nameEn}))
    \`;
    return NextResponse.json({ ok: true, product: rows[0] });
  } catch {
    return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid product." }, { status: 400 });
  }
  try {
    const sql = getDb();
    const rows = await sql\`UPDATE products SET is_active = FALSE WHERE id = \${id}::uuid RETURNING id\`;
    if (!rows.length) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    await sql\`
      INSERT INTO audit_logs (actor_admin_id, action, entity_type, entity_id)
      VALUES (\${admin.id}::uuid, 'product_archived', 'product', \${id}::uuid)
    \`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to archive product." }, { status: 500 });
  }
}
