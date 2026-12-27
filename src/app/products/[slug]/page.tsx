import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import ProductDetailContent from "./product-detail-content";

const siteUrl = "https://beulahair.vercel.app";
const localeFields = {
  en: { name: "name_en", description: "description_en" },
  es: { name: "name_es", description: "description_es" },
  fr: { name: "name_fr", description: "description_fr" },
  de: { name: "name_de", description: "description_de" },
  it: { name: "name_it", description: "description_it" },
  pt: { name: "name_pt", description: "description_pt" },
  nl: { name: "name_nl", description: "description_nl" },
} as const;

type Product = {
  id: string; slug: string; name_en: string; name_es: string; description_en: string; description_es: string;
  name_fr: string | null; description_fr: string | null; name_de: string | null; description_de: string | null;
  name_it: string | null; description_it: string | null; name_pt: string | null; description_pt: string | null;
  name_nl: string | null; description_nl: string | null; category: string; price_eur: string | number;
  stock_quantity: number; image_url: string | null; updated_at: string | Date;
  seo_title: string | null; seo_description: string | null; seo_image_alt: string | null; seo_title_en: string | null; seo_description_en: string | null; seo_image_alt_en: string | null; seo_title_es: string | null; seo_description_es: string | null; seo_image_alt_es: string | null; seo_title_fr: string | null; seo_description_fr: string | null; seo_image_alt_fr: string | null; seo_title_de: string | null; seo_description_de: string | null; seo_image_alt_de: string | null; seo_title_it: string | null; seo_description_it: string | null; seo_image_alt_it: string | null; seo_title_pt: string | null; seo_description_pt: string | null; seo_image_alt_pt: string | null; seo_title_nl: string | null; seo_description_nl: string | null; seo_image_alt_nl: string | null;
};

async function getProduct(slug: string): Promise<Product | null> {
  const sql = getDb();
  const rows = await sql`
    SELECT id, slug, name_en, name_es, description_en, description_es,
           name_fr, description_fr, name_de, description_de, name_it, description_it,
           name_pt, description_pt, name_nl, description_nl, category, price_eur,
           stock_quantity, image_url, updated_at, seo_title, seo_description, seo_image_alt, seo_title_en, seo_description_en, seo_image_alt_en, seo_title_es, seo_description_es, seo_image_alt_es, seo_title_fr, seo_description_fr, seo_image_alt_fr, seo_title_de, seo_description_de, seo_image_alt_de, seo_title_it, seo_description_it, seo_image_alt_it, seo_title_pt, seo_description_pt, seo_image_alt_pt, seo_title_nl, seo_description_nl, seo_image_alt_nl
    FROM products WHERE slug = ${slug} AND is_active = TRUE LIMIT 1
  `;
  return (rows[0] as Product | undefined) ?? null;
}

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } };

  const requestHeaders = await headers();
  const rawLocale = requestHeaders.get("x-beulahairs-locale") || "es";
  const locale = rawLocale in localeFields ? rawLocale as keyof typeof localeFields : "es";
  const fields = localeFields[locale];
  const sourceName = product[fields.name];
  const sourceDescription = product[fields.description];
  const hasTranslation = locale === "es" || locale === "en" || Boolean(sourceName?.trim() && sourceDescription?.trim());
  const localizedName = sourceName || product.name_en;
  const localizedDescription = sourceDescription || product.description_en || product.description_es;
  const localizedSeoTitle = product[`seo_title_${locale}` as keyof Product] as string | null;
  const localizedSeoDescription = product[`seo_description_${locale}` as keyof Product] as string | null;
  const title = (localizedSeoTitle?.trim() || (locale === "es" ? product.seo_title?.trim() : null) || localizedName + " | Beulahairs").slice(0, 180);
  const description = (localizedSeoDescription?.trim() || (locale === "es" ? product.seo_description?.trim() : null) || localizedDescription || (locale === "es" ? "Descubre este producto de Beulahairs." : "Discover this Beulahairs product.")).slice(0, 160);
  const productPath = "/products/" + encodeURIComponent(product.slug);
  const canonical = locale === "es" ? productPath : "/" + locale + productPath;
  const languages: Record<string, string> = { es: productPath, en: "/en" + productPath, "x-default": productPath };

  for (const language of ["fr", "de", "it", "pt", "nl"] as const) {
    const translatedName = product[localeFields[language].name];
    const translatedDescription = product[localeFields[language].description];
    if (translatedName?.trim() && translatedDescription?.trim()) languages[language] = "/" + language + productPath;
  }

  const image = product.image_url || undefined;
  const openGraphLocale = ({ en: "en_GB", es: "es_ES", fr: "fr_FR", de: "de_DE", it: "it_IT", pt: "pt_PT", nl: "nl_NL" } as const)[locale];

  return {
    title, description,
    robots: hasTranslation ? { index: true, follow: true } : { index: false, follow: true },
    alternates: { canonical, languages },
    openGraph: {
      type: "website", title, description, url: canonical, siteName: "Beulahairs", locale: openGraphLocale,
      ...(image ? { images: [{ url: image, alt: (product[`seo_image_alt_${locale}` as keyof Product] as string | null)?.trim() || (locale === "es" ? product.seo_image_alt : null) || localizedName }] } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const requestHeaders = await headers();
  const rawLocale = requestHeaders.get("x-beulahairs-locale") || "es";
  const locale = rawLocale in localeFields ? rawLocale as keyof typeof localeFields : "es";
  const fields = localeFields[locale];
  const localizedName = product[fields.name] || product.name_en;
  const localizedDescription = product[fields.description] || product.description_en || product.description_es;
  const price = Number(product.price_eur);
  const inStock = Number(product.stock_quantity) > 0;
  const productUrl = siteUrl + (locale === "es" ? "" : "/" + locale) + "/products/" + encodeURIComponent(product.slug);
  const structuredData = {
    "@context": "https://schema.org", "@type": "Product", "@id": productUrl + "#product",
    name: localizedName, alternateName: product.name_en, description: localizedDescription,
    sku: product.id, category: product.category,
    ...(product.image_url ? { image: [product.image_url] } : {}),
    brand: { "@type": "Brand", name: "Beulahairs" },
    offers: {
      "@type": "Offer", url: productUrl, priceCurrency: "EUR", price: price.toFixed(2),
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition", seller: { "@type": "Organization", name: "Beulahairs" },
    },
  };
  const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");

  return <ProductDetailContent product={{
    id: product.id, slug: product.slug, name_en: product.name_en, name_es: product.name_es,
    description_en: product.description_en, description_es: product.description_es,
    name_fr: product.name_fr || "", description_fr: product.description_fr || "",
    name_de: product.name_de || "", description_de: product.description_de || "",
    name_it: product.name_it || "", description_it: product.description_it || "",
    name_pt: product.name_pt || "", description_pt: product.description_pt || "",
    name_nl: product.name_nl || "", description_nl: product.description_nl || "",
    category: product.category, price_eur: price, stock_quantity: Number(product.stock_quantity),
    image_url: product.image_url, seo_image_alt: product.seo_image_alt,
    seo_image_alt_en: product.seo_image_alt_en, seo_image_alt_es: product.seo_image_alt_es,
    seo_image_alt_fr: product.seo_image_alt_fr, seo_image_alt_de: product.seo_image_alt_de,
    seo_image_alt_it: product.seo_image_alt_it, seo_image_alt_pt: product.seo_image_alt_pt,
    seo_image_alt_nl: product.seo_image_alt_nl,
  }} structuredData={jsonLd} />;
}
