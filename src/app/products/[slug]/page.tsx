import type { Metadata } from "next";
import { notFound } from "next/navigation";\nimport { headers } from "next/headers";
import { getDb } from "@/lib/db";
import ProductDetailContent from "./product-detail-content";

const siteUrl = "https://beulahair.vercel.app";\nconst localeFields = { en: { name: "name_en", description: "description_en", html: "en-GB" }, es: { name: "name_es", description: "description_es", html: "es-ES" }, fr: { name: "name_fr", description: "description_fr", html: "fr-FR" }, de: { name: "name_de", description: "description_de", html: "de-DE" }, it: { name: "name_it", description: "description_it", html: "it-IT" }, pt: { name: "name_pt", description: "description_pt", html: "pt-PT" }, nl: { name: "name_nl", description: "description_nl", html: "nl-NL" } } as const;

type Product = {
  id: string;
  slug: string;
  name_en: string;
  name_es: string;
  description_en: string;
  description_es: string;
  name_fr: string | null;
  description_fr: string | null;
  name_de: string | null;
  description_de: string | null;
  name_it: string | null;
  description_it: string | null;
  name_pt: string | null;
  description_pt: string | null;
  name_nl: string | null;
  description_nl: string | null;
  category: string;
  price_eur: string | number;
  stock_quantity: number;
  image_url: string | null;
  updated_at: string | Date;
  seo_title: string | null; seo_description: string | null; seo_image_alt: string | null;
};

async function getProduct(slug: string): Promise<Product | null> {
  const sql = getDb();
  const rows = await sql`
    SELECT id, slug, name_en, name_es, description_en, description_es,
           name_fr, description_fr, name_de, description_de, name_it, description_it, name_pt, description_pt, name_nl, description_nl,
           category, price_eur, stock_quantity, image_url, updated_at,
           seo_title, seo_description, seo_image_alt
    FROM products
    WHERE slug = ${slug} AND is_active = TRUE
    LIMIT 1
  `;
  return (rows[0] as Product | undefined) ?? null;
}

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } };

  const title = product.seo_title?.trim() || (product.name_es + " | Beulahairs");
  const description = (product.seo_description?.trim() || product.description_es || product.description_en ||
    "Descubre este producto de Beulahairs.").slice(0, 160);
  const image = product.image_url || undefined;

  return {
    title,
    description,
    alternates: { canonical: "/products/" + encodeURIComponent(product.slug) },
    openGraph: {
      type: "website",
      title,
      description,
      url: "/products/" + encodeURIComponent(product.slug),
      siteName: "Beulahairs",
      ...(image ? { images: [{ url: image, alt: product.name_es }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const price = Number(product.price_eur);
  const inStock = Number(product.stock_quantity) > 0;
  const productUrl = siteUrl + "/products/" + encodeURIComponent(product.slug);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": productUrl + "#product",
    name: product.name_es,
    alternateName: product.name_en,
    description: product.description_es || product.description_en,
    sku: product.id,
    category: product.category,
    ...(product.image_url ? { image: [product.image_url] } : {}),
    brand: { "@type": "Brand", name: "Beulahairs" },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "EUR",
      price: price.toFixed(2),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "Beulahairs" },
    },
  };
  const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");

  return (
    <ProductDetailContent
      product={{
        id: product.id,
        slug: product.slug,
        name_en: product.name_en,
        name_es: product.name_es,
        description_en: product.description_en,
        description_es: product.description_es,
        name_fr: product.name_fr || "",
        description_fr: product.description_fr || "",
        name_de: product.name_de || "",
        description_de: product.description_de || "",
        name_it: product.name_it || "",
        description_it: product.description_it || "",
        name_pt: product.name_pt || "",
        description_pt: product.description_pt || "",
        name_nl: product.name_nl || "",
        description_nl: product.description_nl || "",
        category: product.category,
        price_eur: price,
        stock_quantity: Number(product.stock_quantity),
        image_url: product.image_url,
        seo_image_alt: product.seo_image_alt,
      }}
      structuredData={jsonLd}
    />
  );
}