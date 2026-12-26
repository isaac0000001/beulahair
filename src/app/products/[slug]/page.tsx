import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import SiteHeader from "@/components/site-header";
import ProductDetailActions from "./product-detail-actions";

const siteUrl = "https://beulahair.vercel.app";

type Product = {
  id: string;
  slug: string;
  name_en: string;
  name_es: string;
  description_en: string;
  description_es: string;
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
    <main className="min-h-screen bg-[#faf7f2] text-[#302522]">
      <SiteHeader />
      <nav aria-label="Migas de pan" className="mx-auto max-w-7xl px-5 pt-8 text-xs text-[#756963] md:px-12">
        <a href="/" className="underline">Inicio</a>
        <span className="px-2">/</span>
        <a href="/shop" className="underline">Tienda</a>
        <span className="px-2">/</span>
        <span aria-current="page">{product.name_es}</span>
      </nav>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-2 md:px-12 md:py-20">
        <div className="flex min-h-[320px] items-center justify-center overflow-hidden bg-[#eee6df]">
          {product.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image_url} alt={product.seo_image_alt || product.name_es} className="max-h-[680px] w-full object-cover" />
          ) : (
            <span className="font-serif text-4xl text-[#512333]">BEULAHAIRS</span>
          )}
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-[10px] uppercase tracking-[.25em] text-[#9b806d]">BEULAHAIRS · ESPAÑA</p>
          <h1 className="mt-4 font-serif text-4xl text-[#512333] md:text-5xl">{product.name_es}</h1>
          <p className="mt-3 text-sm text-[#756963]">{product.name_en}</p>
          <p className="mt-6 text-2xl text-[#512333]">{new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(price)}</p>
          <p className="mt-4 text-sm leading-7 text-[#756963]">{product.description_es || product.description_en}</p>
          {product.description_en && product.description_en !== product.description_es && (
            <div className="mt-5 border-t border-[#e8ded3] pt-5">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-[#512333]">Product details · English</h2>
              <p className="mt-2 text-sm leading-7 text-[#756963]">{product.description_en}</p>
            </div>
          )}
          <p className="mt-6 text-xs uppercase tracking-widest text-[#756963]">
            {inStock ? "Disponible · En stock" : "Actualmente agotado"}
          </p>
          <ProductDetailActions
            product={{
              id: product.id,
              slug: product.slug,
              nameEn: product.name_en,
              nameEs: product.name_es,
              priceEUR: price,
              imageUrl: product.image_url,
              stock: Number(product.stock_quantity),
            }}
          />
          <a href="/shop" className="mt-5 text-xs uppercase tracking-widest text-[#512333] underline underline-offset-4">Volver a la tienda</a>
        </div>
      </section>
      <section className="mx-auto max-w-7xl border-t border-[#e8ded3] px-5 py-10 md:px-12">
        <h2 className="font-serif text-2xl text-[#512333]">Beulahairs · Hair and beauty in Spain</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[#756963]">
          Descubre nuestra selección de pelucas, cabello humano, extensiones, cuidado capilar y accesorios. Compra online en euros y consulta nuestros servicios de belleza.
        </p>
      </section>
      <footer className="bg-[#351722] p-8 text-center text-xs tracking-widest text-white">BEULAHAIRS · SPAIN</footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    </main>
  );
}
