import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

const siteUrl = "https://beulahair.com";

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
    products = await sql`SELECT slug, updated_at FROM products WHERE is_active = TRUE ORDER BY updated_at DESC`;
  } catch {
    // Keep the static sitemap available if the product database is temporarily unavailable.
  }
  return [...publicPages.map((path) => ({
    url: siteUrl + path,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/shop" ? 0.9 : 0.7,
  })), ...products.map((product) => ({
    url: siteUrl + "/products/" + product.slug,
    lastModified: product.updated_at,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }))];
}
