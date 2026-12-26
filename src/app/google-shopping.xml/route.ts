import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const siteUrl = "https://beulahair.vercel.app";

function xml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isHttpsImageUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const categoryLabels: Record<string, string> = {
  wigs: "Pelucas",
  "human-hair": "Cabello humano",
  extensions: "Extensiones de cabello",
  "hair-care": "Cuidado capilar",
  accessories: "Accesorios para el cabello",
};

export async function GET() {
  try {
    const sql = getDb();
    const products = await sql`
      SELECT id, slug, name_es, description_es, category, price_eur,
             stock_quantity, image_url
      FROM products
      WHERE is_active = TRUE
        AND image_url IS NOT NULL
        AND BTRIM(image_url) <> ''
        AND BTRIM(COALESCE(description_es, '')) <> ''
      ORDER BY is_featured DESC, updated_at DESC
    `;

    const items = products.map((product) => {
      const price = Number(product.price_eur);
      const stock = Number(product.stock_quantity);
      const imageUrl = String(product.image_url || "").trim();

      // Google requires a crawlable image URL. Exclude relative, malformed,
      // and non-HTTPS image links rather than publishing unusable feed items.
      if (!Number.isFinite(price) || price < 0 || !isHttpsImageUrl(imageUrl)) return "";

      const productUrl = siteUrl + "/products/" + encodeURIComponent(String(product.slug));
      const availability = stock > 0 ? "in_stock" : "out_of_stock";
      const title = String(product.name_es || "").slice(0, 150);
      const description = String(product.description_es || "").slice(0, 5000);
      const productType = categoryLabels[String(product.category)] || "Belleza y cuidado personal";

      return [
        "<item>",
        "<g:id>" + xml(product.id) + "</g:id>",
        "<g:title>" + xml(title) + "</g:title>",
        "<g:description>" + xml(description) + "</g:description>",
        "<g:link>" + xml(productUrl) + "</g:link>",
        "<g:image_link>" + xml(imageUrl) + "</g:image_link>",
        "<g:availability>" + availability + "</g:availability>",
        "<g:condition>new</g:condition>",
        "<g:price>" + price.toFixed(2) + " EUR</g:price>",
        "<g:brand>Beulahairs</g:brand>",
        "<g:product_type>" + xml(productType) + "</g:product_type>",
        "</item>",
      ].join("");
    }).filter(Boolean).join("");

    const feed = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
      "<channel>",
      "<title>Beulahairs | European Hair &amp; Beauty</title>",
      "<link>" + siteUrl + "</link>",
      "<description>Pelucas, cabello humano, extensiones y cuidado capilar de Beulahairs.</description>",
      items,
      "</channel>",
      "</rss>",
    ].join("");

    return new NextResponse(feed, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Product feed temporarily unavailable.", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
}
