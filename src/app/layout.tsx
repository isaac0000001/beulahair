import type { Metadata } from "next";
import { headers } from "next/headers";
import SiteLanguageProvider from "@/components/site-language-provider";
import SiteBlindsIntro from "@/components/site-blinds-intro";
import "./globals.css";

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
    nl: localePath(path, "nl"), "x-default": path,
  };
}

const localizedMetadata: Record<Locale, { title: string; description: string }> = {
  en: { title: "Beulahairs | Premium Wigs, Hair Extensions & Salon in Europe", description: "Shop carefully selected wigs, human hair extensions, hair care and accessories at Beulahairs. Discover premium hair and beauty services from our European-focused hair and beauty brand." },
  es: { title: "Beulahairs | Pelucas, extensiones y belleza premium en Europa", description: "Compra pelucas, extensiones de cabello humano, cuidado capilar y accesorios cuidadosamente seleccionados. Descubre la belleza y los servicios de Beulahairs, orientada al mercado europeo." },
  fr: { title: "Beulahairs | Perruques, extensions et beauté premium en Europe", description: "Découvrez des perruques, extensions de cheveux naturels, soins capillaires et accessoires soigneusement sélectionnés par Beulahairs, une marque de beauté et de soins capillaires tournée vers l’Europe." },
  de: { title: "Beulahairs | Premium-Perücken, Extensions und Beauty in Europa", description: "Entdecken Sie sorgfältig ausgewählte Perücken, Echthaar-Extensions, Haarpflege und Accessoires bei Beulahairs, einer auf den europäischen Markt ausgerichteten Haar- und Beauty-Marke." },
  it: { title: "Beulahairs | Parrucche, extension e bellezza premium in Europa", description: "Scopri parrucche, extension di capelli umani, prodotti per la cura dei capelli e accessori selezionati da Beulahairs, un marchio di bellezza e cura dei capelli orientato al mercato europeo." },
  pt: { title: "Beulahairs | Perucas, extensões e beleza premium na Europa", description: "Descubra perucas, extensões de cabelo humano, cuidados capilares e acessórios cuidadosamente selecionados pela Beulahairs, uma marca de beleza e cuidados capilares orientada para o mercado europeu." },
  nl: { title: "Beulahairs | Premium pruiken, extensions en beauty in Europa", description: "Ontdek zorgvuldig geselecteerde pruiken, human hair extensions, haarverzorging en accessoires bij Beulahairs, een op de Europese markt gericht haar- en beautymerk." },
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
    { "@type": "Organization", "@id": siteUrl + "/#organization", name: "Beulahairs", url: siteUrl, description: "A European-focused hair and beauty retailer and salon service brand.", areaServed: { "@type": "Place", name: "Europe" }, knowsLanguage: ["es", "en", "fr", "de", "it", "pt", "nl"] },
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
  return <html lang={localeCodes[locale]}><body><SiteBlindsIntro /><SiteLanguageProvider initialLanguage={locale}>{children}</SiteLanguageProvider><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /></body></html>;
}
