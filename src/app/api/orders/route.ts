import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { sendOrderNotification } from "@/lib/order-email";
import { getClientAddress, isRateLimited } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type NormalizedOrderItem = { product_id: string; quantity: number };

export async function POST(request: NextRequest) {
  const worldpayEnvironment = process.env.WORLDPAY_ENVIRONMENT ?? "try";
  const worldpayReady = Boolean(
    process.env.WORLDPAY_API_USERNAME &&
    process.env.WORLDPAY_API_PASSWORD &&
    process.env.WORLDPAY_ENTITY &&
    (worldpayEnvironment === "try" || worldpayEnvironment === "live")
  );
  if (!worldpayReady) {
    return NextResponse.json(
      { error: "Secure Worldpay checkout is not configured yet. Your cart has not been submitted and stock has not been reserved." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const country = body.country === "Spain" ? "Spain" : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : "";
    const items: unknown[] = Array.isArray(body.items) ? body.items : [];

    if (name.length < 2 || name.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        phone.length < 6 || phone.length > 40 || !country ||
        city.length < 1 || city.length > 120 || address.length < 5 || address.length > 500 ||
        items.length < 1 || items.length > 50) {
      return NextResponse.json({ error: "Please complete your contact and delivery details and check your cart." }, { status: 400 });
    }

    const normalized: NormalizedOrderItem[] = items.map((item: unknown) => {
      const value = item as { productId?: unknown; quantity?: unknown } | null;
      return {
        product_id: value && typeof value.productId === "string" ? value.productId : "",
        quantity: Number(value?.quantity),
      };
    });
    if (normalized.some((item: NormalizedOrderItem) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.product_id) ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20)) {
      return NextResponse.json({ error: "Your cart contains an invalid product or quantity." }, { status: 400 });
    }

    const clientAddress = getClientAddress(request);
    const [ipLimited, emailLimited] = await Promise.all([
      isRateLimited(`order:create:ip:${clientAddress}`, 10, 900),
      isRateLimited(`order:create:email:${email}`, 5, 900),
    ]);
    if (ipLimited || emailLimited) {
      return NextResponse.json(
        { error: "Too many order attempts. Please wait before trying again." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }

    const customer = await getCurrentCustomer();
    const sql = getDb();
    // Expired holds are released before checking availability for this new order.
    await sql`SELECT release_expired_order_stock_reservations()`;
    const result = await sql`
      WITH requested_raw AS MATERIALIZED (
        SELECT product_id::uuid AS product_id, quantity::integer AS quantity
        FROM jsonb_to_recordset(${JSON.stringify(normalized)}::jsonb)
          AS item(product_id text, quantity integer)
      ),
      requested AS MATERIALIZED (
        SELECT product_id, SUM(quantity)::integer AS quantity
        FROM requested_raw GROUP BY product_id
      ),
      locked_products AS MATERIALIZED (
        SELECT p.id, p.name_en, p.price_eur, p.stock_quantity, p.reserved_stock, r.quantity
        FROM requested r
        JOIN products p ON p.id = r.product_id
        WHERE p.is_active = TRUE
        ORDER BY p.id
        FOR UPDATE OF p
      ),
      valid_products AS MATERIALIZED (
        SELECT * FROM locked_products WHERE stock_quantity - reserved_stock >= quantity
      ),
      stock_updated AS (
        UPDATE products p
        SET reserved_stock = p.reserved_stock + v.quantity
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
          ${customer?.id ?? null}::uuid, ${name}, ${email}, ${phone},
          ${city} || ', ' || ${address},
          ${country}, 'EUR',
          SUM(v.price_eur * v.quantity),
          0,
          SUM(v.price_eur * v.quantity),
          ${notes}
        FROM valid_products v
        WHERE (SELECT COUNT(*) FROM stock_updated) = (SELECT COUNT(*) FROM requested)
        GROUP BY ${customer?.id ?? null}::uuid
        RETURNING id, order_number, total, currency, status, payment_status, created_at
      ),
      items_created AS (
        INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, line_total)
        SELECT o.id, v.id, v.name_en, v.quantity,
          v.price_eur,
          v.price_eur * v.quantity
        FROM order_created o CROSS JOIN valid_products v
        RETURNING id
      ),
      reservation_created AS (
        INSERT INTO order_stock_reservations (order_id, items, expires_at)
        SELECT o.id,
          jsonb_agg(jsonb_build_object('product_id', v.id, 'quantity', v.quantity)),
          NOW() + INTERVAL '30 minutes'
        FROM order_created o
        CROSS JOIN valid_products v
        CROSS JOIN (SELECT COUNT(*) AS item_count FROM items_created) item_guard
        GROUP BY o.id
        RETURNING order_id
      )
      SELECT o.* FROM order_created o
    `;

    if (!result.length) {
      return NextResponse.json({ error: "One or more items are unavailable or no longer have enough stock. Please refresh your cart." }, { status: 409 });
    }

    const createdOrder = result[0];
    // Email delivery is best-effort: a mail outage must never undo a valid customer order.
    try {
      const [orderItems, adminUsers] = await Promise.all([
        sql`
          SELECT product_name, quantity, unit_price, line_total
          FROM order_items WHERE order_id = ${createdOrder.id}::uuid ORDER BY created_at ASC
        `,
        sql`
          SELECT email FROM admin_users
          WHERE status = 'active'
          ORDER BY CASE WHEN role = 'owner' THEN 0 ELSE 1 END, created_at ASC
          LIMIT 5
        `,
      ]);
      const recipients = adminUsers
        .map((admin: { email?: string }) => String(admin.email || "").trim().toLowerCase())
        .filter((adminEmail: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail));

      await sendOrderNotification({
        recipients,
        orderNumber: String(createdOrder.order_number),
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        deliveryAddress: `${city}, ${address}`,
        country,
        total: createdOrder.total,
        currency: "EUR",
        paymentStatus: String(createdOrder.payment_status || "not_paid"),
        createdAt: createdOrder.created_at,
        items: orderItems as Array<{ product_name: string; quantity: number; unit_price: string | number; line_total: string | number }>,
      });
    } catch (emailError) {
      console.error("Order was saved, but notification preparation failed:", emailError);
    }

    return NextResponse.json({ ok: true, order: createdOrder }, { status: 201 });
  } catch (error) {
    console.error("Order creation failed:", error);
    return NextResponse.json({ error: "We could not place your order. Please try again." }, { status: 500 });
  }
}
