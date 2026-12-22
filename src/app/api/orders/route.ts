import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const country = body.country === "Nigeria" ? "Nigeria" : body.country === "Spain" ? "Spain" : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : "";
    const items = Array.isArray(body.items) ? body.items : [];

    if (name.length < 2 || name.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        phone.length < 6 || phone.length > 40 || !country ||
        city.length < 1 || city.length > 120 || address.length < 5 || address.length > 500 ||
        items.length < 1 || items.length > 50) {
      return NextResponse.json({ error: "Please complete your contact and delivery details and check your cart." }, { status: 400 });
    }

    const normalized = items.map((item: unknown) => {
      const value = item as { productId?: unknown; quantity?: unknown };
      return {
        productId: typeof value.productId === "string" ? value.productId : "",
        quantity: Number(value.quantity),
      };
    });
    if (normalized.some((item) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.productId) ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20)) {
      return NextResponse.json({ error: "Your cart contains an invalid product or quantity." }, { status: 400 });
    }

    const customer = await getCurrentCustomer();
    const currency = country === "Spain" ? "EUR" : "NGN";
    const sql = getDb();
    const result = await sql\`
      WITH requested_raw AS MATERIALIZED (
        SELECT product_id::uuid AS product_id, quantity::integer AS quantity
        FROM jsonb_to_recordset(\${JSON.stringify(normalized)}::jsonb)
          AS item(product_id text, quantity integer)
      ),
      requested AS MATERIALIZED (
        SELECT product_id, SUM(quantity)::integer AS quantity
        FROM requested_raw GROUP BY product_id
      ),
      locked_products AS MATERIALIZED (
        SELECT p.id, p.name_en, p.price_eur, p.price_ngn, p.stock_quantity, r.quantity
        FROM requested r
        JOIN products p ON p.id = r.product_id
        WHERE p.is_active = TRUE
        ORDER BY p.id
        FOR UPDATE OF p
      ),
      valid_products AS MATERIALIZED (
        SELECT * FROM locked_products WHERE stock_quantity >= quantity
      ),
      stock_updated AS (
        UPDATE products p
        SET stock_quantity = p.stock_quantity - v.quantity
        FROM valid_products v
        WHERE p.id = v.id
          AND (SELECT COUNT(*) FROM valid_products) = (SELECT COUNT(*) FROM requested)
        RETURNING p.id
      ),
      order_created AS (
        INSERT INTO orders (
          order_number, customer_id, customer_name, customer_email, customer_phone,
          delivery_address, country, currency, subtotal, discount_total, total,
          customer_notes
        )
        SELECT
          'BEU-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
          \${customer?.id ?? null}::uuid, \${name}, \${email}, \${phone},
          \${city} || ', ' || \${address},
          \${country}, \${currency},
          SUM(CASE WHEN \${currency} = 'EUR' THEN v.price_eur ELSE v.price_ngn END * v.quantity),
          0,
          SUM(CASE WHEN \${currency} = 'EUR' THEN v.price_eur ELSE v.price_ngn END * v.quantity),
          \${notes}
        FROM valid_products v
        WHERE (SELECT COUNT(*) FROM stock_updated) = (SELECT COUNT(*) FROM requested)
        GROUP BY \${customer?.id ?? null}::uuid
        RETURNING id, order_number, total, currency, status, payment_status, created_at
      ),
      items_created AS (
        INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, line_total)
        SELECT o.id, v.id, v.name_en, v.quantity,
          CASE WHEN \${currency} = 'EUR' THEN v.price_eur ELSE v.price_ngn END,
          CASE WHEN \${currency} = 'EUR' THEN v.price_eur ELSE v.price_ngn END * v.quantity
        FROM order_created o CROSS JOIN valid_products v
        RETURNING id
      )
      SELECT o.* FROM order_created o
    \`;

    if (!result.length) {
      return NextResponse.json({ error: "One or more items are unavailable or no longer have enough stock. Please refresh your cart." }, { status: 409 });
    }
    return NextResponse.json({ ok: true, order: result[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not place your order. Please try again." }, { status: 500 });
  }
}
