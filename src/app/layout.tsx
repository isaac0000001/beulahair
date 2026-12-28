import type { Metadata } from "next";
import { headers } from "next/headers";
import SiteLanguageProvider from "@/components/site-language-provider";
import CurtainTransition from "@/components/curtain-transition";
import SocialMediaLinks from "@/components/social-media-links";
import "./globals.css";
import "./beulahairs-brand.css";

const siteUrl = "https://beulahair.vercel.app";
const supportedLocales = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
type Locale = (typeof supportedLocales)[number];
const localeCodes: Record<Locale, string> = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-PT", nl: "nl-NL" };

function isLocale(value: string): value is Locale {
  return supportedLocales.includes(value as Locale);
}

function localePath(path: string, locale: Locale) {
  return locale === "es" ? path : `/${locale}${path === "/" ? "" : path}`;
}

const publicLocalizedPaths = new Set(["/", "/shop", "/services", "/appointments", "/about", "/contact", "/faq"]);

function supportsLocalizedPath(path: string) {
  return publicLocalizedPaths.has(path) || path.startsWith("/products/");
}

function alternatesFor(path: string) {
  return {
    es: localePath(path, "es"), en: localePath(path, "en"), fr: localePath(path, "fr"),
    de: localePath(path, "de"), it: localePath(path, "it"), pt: localePath(path, "pt"),
    nl: localePath(path, "nl"), "x-default": localePath(path, "en"),
  };
}

const localizedMetadata: Record<Locale, { title: string; description: string }> = {
  en: { title: "Beulahairs | Premium Wigs, Hair Extensions & Beauty in Europe", description: "Shop carefully selected wigs, human hair extensions, hair care and accessories at Beulahairs. Explore premium hair and beauty services for customers across Europe." },
  es: { title: "Beulahairs | Pelucas, extensiones y belleza premium en Europa", description: "Compra pelucas, extensiones de cabello humano, cuidado capilar y accesorios cuidadosamente seleccionados. Descubre los productos y servicios de belleza de Beulahairs para clientes de toda Europa." },
  fr: { title: "Beulahairs | Perruques, extensions et beauté premium en Europe", description: "Découvrez des perruques, extensions de cheveux naturels, soins capillaires et accessoires soigneusement sélectionnés par Beulahairs. Des produits et services beauté pour toute l'Europe." },
  de: { title: "Beulahairs | Premium-Perücken, Extensions und Beauty in Europa", description: "Entdecken Sie sorgfältig ausgewählte Perücken, Echthaar-Extensions, Haarpflege und Accessoires bei Beulahairs. Haar- und Beautyprodukte für Kundinnen und Kunden in ganz Europa." },
  it: { title: "Beulahairs | Parrucche, extension e bellezza premium in Europa", description: "Scopri parrucche, extension di capelli umani, prodotti per la cura dei capelli e accessori selezionati da Beulahairs. Prodotti e servizi beauty per clienti in tutta Europa." },
  pt: { title: "Beulahairs | Perucas, extensões e beleza premium na Europa", description: "Descubra perucas, extensões de cabelo humano, cuidados capilares e acessórios cuidadosamente selecionados pela Beulahairs. Produtos e serviços de beleza para clientes em toda a Europa." },
  nl: { title: "Beulahairs | Premium pruiken, extensions en beauty in Europa", description: "Ontdek zorgvuldig geselecteerde pruiken, human hair extensions, haarverzorging en accessoires bij Beulahairs. Haar- en beautyproducten voor klanten in heel Europa." },
};

const baseMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: localizedMetadata.es.title, template: "%s | Beulahairs Europe" },
  description: localizedMetadata.es.description,
  applicationName: "Beulahairs",
  keywords: ["human hair wigs Europe", "buy wigs online Europe", "hair extensions Europe", "pelucas de cabello humano Europa", "perruques cheveux naturels Europe", "Echthaarperücken Europa", "parrucche capelli umani Europa", "perucas cabelo humano Europa", "pruiken echt haar Europa", "Beulahairs"],
  openGraph: { type: "website", url: siteUrl, locale: "es_ES", alternateLocale: ["en_GB", "fr_FR", "de_DE", "it_IT", "pt_PT", "nl_NL"], siteName: "Beulahairs", title: localizedMetadata.es.title, description: localizedMetadata.es.description },
  twitter: { card: "summary_large_image", title: localizedMetadata.es.title, description: localizedMetadata.es.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": siteUrl + "/#organization", name: "Beulahairs", url: siteUrl, description: "A hair and beauty retailer with salon services for customers across Europe.", areaServed: { "@type": "Place", name: "Europe" }, knowsLanguage: ["es", "en", "fr", "de", "it", "pt", "nl"] },
    { "@type": "WebSite", "@id": siteUrl + "/#website", url: siteUrl, name: "Beulahairs", publisher: { "@id": siteUrl + "/#organization" }, inLanguage: ["es-ES", "en-GB", "fr-FR", "de-DE", "it-IT", "pt-PT", "nl-NL"] },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const rawLocale = requestHeaders.get("x-beulahairs-locale") || "es";
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "es";
  const pathname = requestHeaders.get("x-beulahairs-path") || "/";
  const copy = localizedMetadata[locale];
  const openGraphLocale = ({ en: "en_GB", es: "es_ES", fr: "fr_FR", de: "de_DE", it: "it_IT", pt: "pt_PT", nl: "nl_NL" } as const)[locale];
  const localizedRoute = supportsLocalizedPath(pathname);
  const canonical = localizedRoute ? localePath(pathname, locale) : pathname;
  return {
    ...baseMetadata,
    title: { default: copy.title, template: "%s | Beulahairs Europe" },
    description: copy.description,
    alternates: localizedRoute ? { canonical, languages: alternatesFor(pathname) } : { canonical },
    openGraph: { ...baseMetadata.openGraph, url: siteUrl + canonical, title: copy.title, description: copy.description, locale: openGraphLocale },
    twitter: { ...baseMetadata.twitter, title: copy.title, description: copy.description },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers();
  const rawLocale = requestHeaders.get("x-beulahairs-locale") || "es";
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "es";
  const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");
  return <html lang={localeCodes[locale]}><body><SiteLanguageProvider initialLanguage={locale}>{children}<SocialMediaLinks /></SiteLanguageProvider><CurtainTransition /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /></body></html>;
}
