import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/site-header";
import ProductDetails from "@/components/product-details";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

async function getProduct(slug: string) {
  const sql = getDb();
  const rows = await sql`
    SELECT id, slug, name_en, name_es, name_fr, name_de, name_it, name_pt, name_nl,\n           description_en, description_es, description_fr, description_de, description_it, description_pt, description_nl, category,
           price_eur, stock_quantity, image_url, seo_title, seo_description,
           seo_focus_keyword, seo_keywords, seo_image_alt, seo_description_en
    FROM products
    WHERE slug = ${slug} AND is_active = TRUE
    LIMIT 1
  `;
  return rows[0] || null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found" };
  const title = product.seo_title || product.name_en;
  const description = product.seo_description || product.seo_description_en || product.description_en.slice(0, 160);
  const image = typeof product.image_url === "string" && product.image_url.startsWith("https://") ? product.image_url : undefined;
  const keywords = typeof product.seo_keywords === "string" ? product.seo_keywords.split(",").map((value: string) => value.trim()).filter(Boolean) : [];
  const productUrl = `${siteUrl}/products/${product.slug}`;
  return {
    title,
    description,
    keywords: [product.seo_focus_keyword, ...keywords].filter((value): value is string => typeof value === "string" && value.length > 0),
    alternates: { canonical: productUrl },
    openGraph: {
      type: "website",
      title,
      description,
      siteName: "Beulahairs",
      url: productUrl,
      ...(image ? { images: [{ url: image, alt: product.seo_image_alt || product.name_en }] } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const productUrl = `${siteUrl}/products/${product.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name_en,
    description: product.seo_description_en || product.description_en,
    sku: product.slug,
    brand: { "@type": "Brand", name: "Beulahairs" },
    ...(typeof product.image_url === "string" && product.image_url.startsWith("https://") ? { image: [product.image_url] } : {}),
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "EUR",
      price: Number(product.price_eur).toFixed(2),
      availability: Number(product.stock_quantity) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
  return (
    <>
      <SiteHeader />
      <ProductDetails product={{
        id: product.id, slug: product.slug, nameEn: product.name_en, nameEs: product.name_es,
        descriptionEn: product.description_en, descriptionEs: product.description_es,
        category: product.category, priceEUR: Number(product.price_eur),
        stock: Number(product.stock_quantity), imageUrl: product.image_url,
        imageAlt: product.seo_image_alt || product.name_en,
      }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
