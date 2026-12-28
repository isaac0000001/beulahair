import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import ShopClient from "./shop-client";

type ShopProduct = {
  id: string; slug: string; name: string; nameEn: string; nameEs: string;
  nameFR: string; nameDE: string; nameIT: string; namePT: string; nameNL: string;
  description: string; descriptionEn: string; descriptionEs: string;
  descriptionFR: string; descriptionDE: string; descriptionIT: string;
  descriptionPT: string; descriptionNL: string; category: string;
  priceEUR: number; stock: number; imageUrl: string | null; featured: boolean;
};

export default async function ShopPage() {
  let initialProducts: ShopProduct[] = [];
  try {
    const requestHeaders = await headers();
    const language = requestHeaders.get("x-beulahairs-locale") || "es";
    const sql = getDb();
    const rows = await sql`
      SELECT id, slug, name_en, name_es, description_en, description_es,
             name_fr, name_de, name_it, name_pt, name_nl,
             description_fr, description_de, description_it, description_pt, description_nl,
             category, price_eur, stock_quantity, reserved_stock, image_url, is_featured
      FROM products
      WHERE is_active = TRUE
      ORDER BY is_featured DESC, created_at DESC
      LIMIT 25
    `;
    const initialHasMore = rows.length > 24;
    initialProducts = rows.slice(0, 24).map((p) => {
      const name = language === "es" ? p.name_es : language === "fr" ? (p.name_fr || p.name_en) : language === "de" ? (p.name_de || p.name_en) : language === "it" ? (p.name_it || p.name_en) : language === "pt" ? (p.name_pt || p.name_en) : language === "nl" ? (p.name_nl || p.name_en) : p.name_en;
      const description = language === "es" ? p.description_es : language === "fr" ? (p.description_fr || p.description_en) : language === "de" ? (p.description_de || p.description_en) : language === "it" ? (p.description_it || p.description_en) : language === "pt" ? (p.description_pt || p.description_en) : language === "nl" ? (p.description_nl || p.description_en) : p.description_en;
      return {
        id: String(p.id), slug: String(p.slug), name: String(name || p.name_en || ""),
        nameEn: String(p.name_en || ""), nameEs: String(p.name_es || ""),
        nameFR: String(p.name_fr || ""), nameDE: String(p.name_de || ""), nameIT: String(p.name_it || ""), namePT: String(p.name_pt || ""), nameNL: String(p.name_nl || ""),
        description: String(description || p.description_en || ""), descriptionEn: String(p.description_en || ""), descriptionEs: String(p.description_es || ""),
        descriptionFR: String(p.description_fr || ""), descriptionDE: String(p.description_de || ""), descriptionIT: String(p.description_it || ""), descriptionPT: String(p.description_pt || ""), descriptionNL: String(p.description_nl || ""),
        category: String(p.category || ""), priceEUR: Number(p.price_eur), stock: Math.max(0, Number(p.stock_quantity || 0) - Number(p.reserved_stock || 0)),
        imageUrl: p.image_url ? String(p.image_url) : null, featured: Boolean(p.is_featured),
      };
    });
  } catch {
    // The client shop still loads from the products API if server-side data is unavailable.
  }
  return <ShopClient initialProducts={initialProducts} initialHasMore={initialProducts.length > 0 && initialProducts.length === 24} />;
}