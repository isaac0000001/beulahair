import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

const siteUrl = "https://beulahair.vercel.app";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publicPages = [
    { path: "", priority: 1 },
    { path: "/shop", priority: 0.9 },
    { path: "/services", priority: 0.8 },
    { path: "/appointments", priority: 0.7 },
    { path: "/about", priority: 0.6 },
    { path: "/contact", priority: 0.6 },
    { path: "/faq", priority: 0.5 },
  ];

  const staticEntries: MetadataRoute.Sitemap = publicPages.map(({ path, priority }) => ({
    url: siteUrl + path,
    changeFrequency: path === "" || path === "/shop" ? "weekly" : "monthly",
    priority,
  }));

  try {
    const sql = getDb();
    const products = await sql`
      SELECT slug, updated_at
      FROM products
      WHERE is_active = TRUE
      ORDER BY updated_at DESC
    `;

    const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
      url: siteUrl + "/products/" + encodeURIComponent(String(product.slug)),
      lastModified: product.updated_at ? new Date(String(product.updated_at)) : undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticEntries, ...productEntries];
  } catch {
    // Keep the public-page sitemap available if the product database is temporarily unavailable.
    return staticEntries;
  }
}
