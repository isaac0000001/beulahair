import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

const siteUrl = "https://beulahair.vercel.app";
const locales = ["en", "fr", "de", "it", "pt", "nl"] as const;

export const dynamic = "force-dynamic";

function localizedPath(path: string, locale: string) {
  return `/${locale}${path === "/" ? "" : path}`;
}

function staticAlternates(path: string) {
  return {
    es: siteUrl + path,
    en: siteUrl + localizedPath(path, "en"),
    fr: siteUrl + localizedPath(path, "fr"),
    de: siteUrl + localizedPath(path, "de"),
    it: siteUrl + localizedPath(path, "it"),
    pt: siteUrl + localizedPath(path, "pt"),
    nl: siteUrl + localizedPath(path, "nl"),
    "x-default": siteUrl + path,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publicPages = [
    { path: "/", priority: 1 },
    { path: "/shop", priority: 0.9 },
    { path: "/services", priority: 0.8 },
    { path: "/appointments", priority: 0.7 },
    { path: "/about", priority: 0.6 },
    { path: "/contact", priority: 0.6 },
    { path: "/faq", priority: 0.5 },
  ];

  const staticEntries: MetadataRoute.Sitemap = publicPages.flatMap(({ path, priority }) => {
    const common = {
      changeFrequency: (path === "/" || path === "/shop" ? "weekly" : "monthly") as "weekly" | "monthly",
      priority,
      alternates: { languages: staticAlternates(path) },
    };
    return [
      { url: siteUrl + path, ...common },
      ...locales.map((locale) => ({ url: siteUrl + localizedPath(path, locale), ...common })),
    ];
  });

  try {
    const sql = getDb();
    const products = await sql`
      SELECT slug, updated_at, name_en, description_en, name_es, description_es, name_fr, description_fr, name_de, description_de,
             name_it, description_it, name_pt, description_pt, name_nl, description_nl
      FROM products
      WHERE is_active = TRUE
      ORDER BY updated_at DESC
    `;

    const productEntries: MetadataRoute.Sitemap = products.flatMap((product) => {
      const path = "/products/" + encodeURIComponent(String(product.slug));
      const productLanguages: Record<string, string> = {};
      for (const locale of ["es", "en", ...locales] as const) {
        const translatedName = product["name_" + locale];
        const translatedDescription = product["description_" + locale];
        if (typeof translatedName === "string" && translatedName.trim() && typeof translatedDescription === "string" && translatedDescription.trim()) {
          productLanguages[locale] = locale === "es" ? siteUrl + path : siteUrl + localizedPath(path, locale);
        }
      }
      if (productLanguages.es || productLanguages.en) productLanguages["x-default"] = productLanguages.es || productLanguages.en;
      const common = {
        lastModified: product.updated_at ? new Date(String(product.updated_at)) : undefined,
        changeFrequency: "weekly" as const,
        priority: 0.8,
        alternates: { languages: productLanguages },
      };
      return [
        ...(["es", "en", ...locales] as const).filter((locale) => productLanguages[locale]).map((locale) => ({ url: productLanguages[locale], ...common })),
      ];
    });

    return [...staticEntries, ...productEntries];
  } catch {
    return staticEntries;
  }
}
