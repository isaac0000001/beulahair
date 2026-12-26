import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

const siteUrl = "https://beulahair.vercel.app";
const localeCodes = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-PT", nl: "nl-NL" } as const;
function localePath(path: string, locale: string) {\n  if (locale === "es") return path;\n  return `/${locale}${path === "/" ? "" : path}`;\n}\n\nfunction alternatesFor(path: string) {\n  return { es: path, en: localePath(path, "en"), fr: localePath(path, "fr"), de: localePath(path, "de"), it: localePath(path, "it"), pt: localePath(path, "pt"), nl: localePath(path, "nl"), "x-default": path };\n}

const baseMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Beulahairs | Premium Wigs, Hair Extensions & Salon in Europe", template: "%s | Beulahairs Europe" },
  description: "Shop carefully selected wigs, human hair extensions, hair care and accessories at Beulahairs. Discover our premium hair and beauty collection and salon services for customers across Europe. Our business is based in Spain.",
  applicationName: "Beulahairs",
  keywords: ["human hair wigs Europe", "buy wigs online Europe", "hair extensions Europe", "pelucas de cabello humano Europa", "perruques cheveux naturels Europe", "Echthaarperücken Europa", "parrucche capelli umani Europa", "perucas cabelo humano Europa", "pruiken echt haar Europa", "Beulahairs"],
  openGraph: {
    type: "website", url: siteUrl, locale: "es_ES",
    alternateLocale: ["en_GB", "fr_FR", "de_DE", "it_IT", "pt_PT", "nl_NL"],
    siteName: "Beulahairs", title: "Beulahairs | Premium Hair & Beauty in Europe",
    description: "Discover carefully selected wigs, human hair extensions, hair care and salon services for customers across Europe.",
  },
  twitter: { card: "summary_large_image", title: "Beulahairs | Premium Hair & Beauty in Europe", description: "Discover carefully selected wigs, human hair extensions, hair care and salon services for customers across Europe." },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": siteUrl + "/#organization", name: "Beulahairs", url: siteUrl,
      description: "A beauty retailer and salon service brand based in Spain, serving customers across Europe.",
      areaServed: { "@type": "Place", name: "Europe" }, knowsLanguage: ["es", "en", "fr", "de", "it", "pt", "nl"] },
    { "@type": "WebSite", "@id": siteUrl + "/#website", url: siteUrl, name: "Beulahairs",
      publisher: { "@id": siteUrl + "/#organization" },
      inLanguage: ["es-ES", "en-GB", "fr-FR", "de-DE", "it-IT", "pt-PT", "nl-NL"] },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-beulahairs-locale") || "es";
  const pathname = requestHeaders.get("x-beulahairs-path") || "/";\n  const canonical = localePath(pathname, locale);
  const openGraphLocale = ({ en: "en_GB", es: "es_ES", fr: "fr_FR", de: "de_DE", it: "it_IT", pt: "pt_PT", nl: "nl_NL" } as const)[locale as keyof typeof localeCodes] || "es_ES";
  return {
    ...baseMetadata,
    alternates: { canonical, languages: alternatesFor(pathname) },
    openGraph: { ...baseMetadata.openGraph, locale: openGraphLocale },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-beulahairs-locale") || "es";
  const htmlLang = localeCodes[locale as keyof typeof localeCodes] || "es-ES";
  const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");
  return <html lang={htmlLang}><body>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /></body></html>;
}
