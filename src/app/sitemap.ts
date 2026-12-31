import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site-url";

const locales = ["en", "fr", "de", "it", "pt", "nl"] as const;
const localizedPath = (path: string, locale: string) => `/${locale}${path === "/" ? "" : path}`;

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publicPages = [
    { path: "/", priority: 1 }, { path: "/shop", priority: 0.9 },
    { path: "/services", priority: 0.8 }, { path: "/appointments", priority: 0.7 },
    { path: "/about", priority: 0.6 }, { path: "/contact", priority: 0.6 },
    { path: "/faq", priority: 0.5 },
  ];
  const staticEntries: MetadataRoute.Sitemap = publicPages.flatMap(({ path, priority }) => {
    const common = {
      lastModified: new Date(),
      changeFrequency: (path === "/" || path === "/shop" ? "weekly" : "monthly") as "weekly" | "monthly",
      priority,
      alternates: { languages: {
        es: siteUrl + path, en: siteUrl + localizedPath(path, "en"),
        fr: siteUrl + localizedPath(path, "fr"), de: siteUrl + localizedPath(path, "de"),
        it: siteUrl + localizedPath(path, "it"), pt: siteUrl + localizedPath(path, "pt"),
        nl: siteUrl + localizedPath(path, "nl"), "x-default": siteUrl + localizedPath(path, "en"),
      } },
    };
    return [{ url: siteUrl + path, ...common }, ...locales.map(locale => ({ url: siteUrl + localizedPath(path, locale), ...common }))];
  });

  try {
    const sql = getDb();
    const products = await sql`
      SELECT slug, updated_at, name_en, description_en, name_es, description_es,
             name_fr, description_fr, name_de, description_de, name_it, description_it,
             name_pt, description_pt, name_nl, description_nl
      FROM products WHERE is_active = TRUE ORDER BY updated_at DESC
    `;
    const productEntries: MetadataRoute.Sitemap = products.flatMap(product => {
      const path = "/products/" + encodeURIComponent(String(product.slug));
      const languages: Record<string, string> = {};
      for (const locale of ["es", "en", ...locales] as const) {
        const name = product["name_" + locale];
        const description = product["description_" + locale];
        if (typeof name === "string" && name.trim() && typeof description === "string" && description.trim()) {
          languages[locale] = siteUrl + (locale === "es" ? path : localizedPath(path, locale));
        }
      }
      if (languages.es || languages.en) languages["x-default"] = languages.es || languages.en;
      const common = {
        lastModified: product.updated_at ? new Date(String(product.updated_at)) : undefined,
        changeFrequency: "weekly" as const, priority: 0.8, alternates: { languages },
      };
      return (["es", "en", ...locales] as const).filter(locale => languages[locale]).map(locale => ({ url: languages[locale], ...common }));
    });
    return [...staticEntries, ...productEntries];
  } catch {
    return staticEntries;
  }
}
