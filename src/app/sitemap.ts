import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publicPages = [
    "",
    "/about",
    "/services",
    "/shop",
    "/appointments",
    "/contact",
    "/faq",
  ];

  let products: Array<{ slug: string; updated_at: Date }> = [];
  try {
    const sql = getDb();
    const rows = await sql`SELECT slug, updated_at FROM products WHERE is_active = TRUE ORDER BY updated_at DESC`;
    products = rows.map((row: any) => ({
      slug: String(row.slug),
      updated_at: row.updated_at instanceof Date ? row.updated_at : new Date(row.updated_at),
    }));
  } catch {
    // Keep the static sitemap available if the product database is temporarily unavailable.
  }

  const staticEntries: MetadataRoute.Sitemap = publicPages.map((path) => ({
    url: siteUrl + path,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/shop" ? 0.9 : 0.7,
  }));
  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: siteUrl + "/products/" + product.slug,
    lastModified: product.updated_at,
    changeFrequency: "weekly",
    priority: 0.8,
  }));
  return [...staticEntries, ...productEntries];
}
