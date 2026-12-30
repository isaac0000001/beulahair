import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { sendOrderNotification } from "@/lib/order-email";
import { getShippingQuote } from "@/lib/shipping-carriers";
import type { DhlPackage } from "@/lib/dhl";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type NormalizedOrderItem = { product_id: string; quantity: number };
const COUNTRIES: Record<string, string> = {
  ES:"Spain", AT:"Austria", BE:"Belgium", BG:"Bulgaria", CY:"Cyprus", CZ:"Czechia",
  DE:"Germany", DK:"Denmark", EE:"Estonia", FI:"Finland", FR:"France", GR:"Greece",
  HR:"Croatia", HU:"Hungary", IE:"Ireland", IT:"Italy", LT:"Lithuania", LU:"Luxembourg",
  LV:"Latvia", MT:"Malta", NL:"Netherlands", PL:"Poland", PT:"Portugal", RO:"Romania",
  SE:"Sweden", SI:"Slovenia", SK:"Slovakia", GB:"United Kingdom", AD:"Andorra",
  AL:"Albania", AM:"Armenia", AZ:"Azerbaijan", BA:"Bosnia and Herzegovina", BY:"Belarus",
  CH:"Switzerland", GE:"Georgia", IS:"Iceland", LI:"Liechtenstein", MC:"Monaco",
  MD:"Moldova", ME:"Montenegro", MK:"North Macedonia", NO:"Norway", RS:"Serbia",
  RU:"Russia", SM:"San Marino", TR:"Türkiye", UA:"Ukraine", VA:"Vatican City", XK:"Kosovo",
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const countryCode = typeof body.countryCode === "string" ? body.countryCode.trim().toUpperCase() : "";
    const country = COUNTRIES[countryCode] || "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const postalCode = typeof body.postalCode === "string" ? body.postalCode.trim().slice(0,24) : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : "";
    const items: unknown[] = Array.isArray(body.items) ? body.items : [];

    if (name.length < 2 || name.length > 160 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        phone.length < 6 || phone.length > 40 || !country ||
        city.length < 1 || city.length > 120 || address.length < 5 || address.length > 500 ||
        postalCode.length < 2 || items.length < 1 || items.length > 50) {
      return NextResponse.json({ error: "Please complete your contact and European delivery details and check your cart." }, { status: 400 });
    }

    const normalized: NormalizedOrderItem[] = items.map((item: unknown) => {
      const value = item as { productId?: unknown; quantity?: unknown } | null;
      return {
        product_id: value && typeof value.productId === "string" ? value.productId : "",
        quantity: Number(value?.quantity),
      };
    });
    if (normalized.some((item) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.product_id) ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20)) {
      return NextResponse.json({ error: "Your cart contains an invalid product or quantity." }, { status: 400 });
    }

    const customer = await getCurrentCustomer();
    const sql = getDb();

    // Release expired unpaid holds before checking availability. This makes the
    // 24-hour deadline effective on the next checkout even if a scheduled worker
    // has not run yet. The SQL operation is atomic and safe to retry.
    await sql`
      WITH expired_orders AS MATERIALIZED (
        SELECT o.id
        FROM orders o
        WHERE o.status IN ('pending', 'confirmed')
          AND o.payment_status NOT IN ('paid', 'refunded')
          AND EXISTS (
            SELECT 1 FROM stock_reservations r
            WHERE r.order_id = o.id AND r.status = 'reserved' AND r.expires_at <= NOW()
          )
        ORDER BY o.created_at
        LIMIT 500
        FOR UPDATE OF o SKIP LOCKED
      ),
      expired AS MATERIALIZED (
        SELECT r.id, r.order_id, r.product_id, r.quantity
        FROM stock_reservations r
        INNER JOIN expired_orders eo ON eo.id = r.order_id
        WHERE r.status = 'reserved' AND r.expires_at <= NOW()
        ORDER BY r.expires_at
        FOR UPDATE OF r SKIP LOCKED
      ),
      restored AS (
        UPDATE products p
        SET stock_quantity = p.stock_quantity + grouped.quantity
        FROM (
          SELECT product_id, SUM(quantity)::integer AS quantity
          FROM expired GROUP BY product_id
        ) grouped
        WHERE p.id = grouped.product_id
        RETURNING p.id
      ),
      marked AS (
        UPDATE stock_reservations r
        SET status = 'expired'
        WHERE r.id IN (SELECT id FROM expired)
        RETURNING r.order_id
      ),
      cancelled AS (
        UPDATE orders o
        SET status = 'cancelled'
        WHERE o.id IN (SELECT order_id FROM marked)
          AND o.status IN ('pending', 'confirmed')
          AND o.payment_status NOT IN ('paid', 'refunded')
          AND NOT EXISTS (
            SELECT 1 FROM stock_reservations active
            WHERE active.order_id = o.id AND active.status = 'reserved'
          )
        RETURNING o.id
      )
      SELECT COUNT(*)::integer AS expired_reservations FROM marked
    `;
    const totalUnits = normalized.reduce((sum, item) => sum + item.quantity, 0);
    let shippingAmount = 0;
    let shippingProvider: string | null = null;
    let shippingService: string | null = null;
    let shippingQuoteId: string | null = null;
    let shippingStatus: "quoted" | "manual_quote_required" = "manual_quote_required";

    // Carrier pricing is always recalculated server-side from database-owned parcel profiles; browser prices are ignored. DHL is primary and UPS is tried only when DHL cannot quote.
    try {
      if (totalUnits > 30) throw new Error("Cart exceeds the live DHL rating package limit.");
      const ids = [...new Set(normalized.map((item) => item.product_id))];
      const parcelProducts = await sql`
        SELECT id, package_weight_kg, package_length_cm, package_width_cm, package_height_cm
        FROM products WHERE id = ANY(${ids}::uuid[]) AND is_active = TRUE
      `;
      if (parcelProducts.length !== ids.length) throw new Error("One or more products are unavailable for rating.");
      const packages: DhlPackage[] = [];
      for (const item of normalized) {
        const product = parcelProducts.find((p: any) => String(p.id) === item.product_id);
        if (!product || !product.package_weight_kg || !product.package_length_cm || !product.package_width_cm || !product.package_height_cm) {
          throw new Error("A product has no measured parcel profile.");
        }
        for (let i = 0; i < item.quantity; i++) packages.push({
          weightKg: Number(product.package_weight_kg),
          lengthCm: Number(product.package_length_cm),
          widthCm: Number(product.package_width_cm),
          heightCm: Number(product.package_height_cm),
        });
      }
      const quote = await getShippingQuote({ destinationCountryCode: countryCode, destinationPostalCode: postalCode, destinationCity: city, packages });
      shippingAmount = quote.amount;
      shippingProvider = quote.provider;
      shippingService = quote.service;
      shippingQuoteId = quote.quoteId;
      shippingStatus = "quoted";
    } catch (quoteError) {
      console.warn("DHL and UPS quotes unavailable; order will require a manual delivery quote:", quoteError);
    }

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
        SELECT p.id, p.name_en, p.price_eur, p.stock_quantity, r.quantity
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
          customer_notes, shipping_amount, shipping_provider, shipping_service,
          shipping_status, shipping_quote_id, delivery_postal_code, delivery_city
        )
        SELECT
          'BEU-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
          ${customer?.id ?? null}::uuid, ${name}, ${email}, ${phone},
          ${address}, ${country}, 'EUR',
          SUM(v.price_eur * v.quantity),
          0,
          SUM(v.price_eur * v.quantity) + ${shippingAmount},
          ${notes}, ${shippingAmount}, ${shippingProvider}, ${shippingService},
          ${shippingStatus}, ${shippingQuoteId}, ${postalCode}, ${city}
        FROM valid_products v
        WHERE (SELECT COUNT(*) FROM stock_updated) = (SELECT COUNT(*) FROM requested)
        GROUP BY ${customer?.id ?? null}::uuid
        RETURNING id, order_number, total, currency, status, payment_status, created_at,
                  subtotal, shipping_amount, shipping_provider, shipping_service,
                  shipping_status, delivery_postal_code, delivery_city
      ),
      reservations_created AS (
        INSERT INTO stock_reservations (order_id, product_id, quantity, expires_at)
        SELECT o.id, v.id, v.quantity, NOW() + INTERVAL '24 hours'
        FROM order_created o CROSS JOIN valid_products v
        RETURNING id
      ),
      items_created AS (
        INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, line_total)
        SELECT o.id, v.id, v.name_en, v.quantity, v.price_eur, v.price_eur * v.quantity
        FROM order_created o CROSS JOIN valid_products v
        RETURNING id
      )
      SELECT o.* FROM order_created o
      WHERE (SELECT COUNT(*) FROM reservations_created) = (SELECT COUNT(*) FROM valid_products)
    `;

    if (!result.length) {
      return NextResponse.json({ error: "One or more items are unavailable or no longer have enough stock. Please refresh your cart." }, { status: 409 });
    }

    const createdOrder = result[0];
    let orderItems: Array<{ product_name: string; quantity: number; unit_price: string | number; line_total: string | number }> = [];
    try {
      const [savedItems, adminUsers] = await Promise.all([
        sql`SELECT product_name, quantity, unit_price, line_total FROM order_items WHERE order_id = ${createdOrder.id}::uuid ORDER BY created_at ASC`,
        sql`SELECT email FROM admin_users WHERE status = 'active' ORDER BY CASE WHEN role = 'owner' THEN 0 ELSE 1 END, created_at ASC LIMIT 5`,
      ]);
      orderItems = savedItems as typeof orderItems;
      const recipients = adminUsers
        .map((admin: { email?: string }) => String(admin.email || "").trim().toLowerCase())
        .filter((adminEmail: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail));
      await sendOrderNotification({
        recipients, orderNumber: String(createdOrder.order_number), customerName: name,
        customerEmail: email, customerPhone: phone,
        deliveryAddress: `${address}, ${city}, ${postalCode}`, country,
        total: createdOrder.total, currency: "EUR",
        paymentStatus: String(createdOrder.payment_status || "not_paid"),
        createdAt: createdOrder.created_at,
        items: orderItems,
      });
    } catch (emailError) {
      console.error("Order was saved, but notification preparation failed:", emailError);
    }

    return NextResponse.json({ ok: true, order: createdOrder, items: orderItems }, { status: 201 });
  } catch (error) {
    console.error("Order creation failed:", error);
    return NextResponse.json({ error: "We could not place your order. Please try again." }, { status: 500 });
  }
}
