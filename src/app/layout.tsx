import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import "./beulahairs-brand.css";
import CurtainTransition from "@/components/curtain-transition";
import SiteLanguageProvider, { SITE_LANGUAGES, type SiteLanguage } from "@/components/site-language-provider";
import { siteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Beulahairs | Luxury Hair & Beauty in Spain", template: "%s | Beulahairs" },
  description: "Discover luxury wigs, human hair extensions, premium hair care and personal salon services at Beulahairs. A refined multilingual beauty experience in Spain.",
  applicationName: "Beulahairs",
  keywords: ["luxury wigs Spain", "human hair extensions Spain", "hair care", "pelucas de lujo", "extensiones de cabello", "salón"],
  alternates: {
    languages: {
      "en-GB": "/en", "es-ES": "/", "fr-FR": "/fr", "de-DE": "/de",
      "it-IT": "/it", "pt-PT": "/pt", "nl-NL": "/nl",
    },
  },
  openGraph: {
    type: "website", locale: "es_ES",
    alternateLocale: ["en_GB", "fr_FR", "de_DE", "it_IT", "pt_PT", "nl_NL"],
    siteName: "Beulahairs", title: "Beulahairs | Luxury Hair & Beauty",
    description: "Luxury hair, thoughtfully chosen."
  },
  robots: { index: true, follow: true }
};

const htmlLocale: Record<SiteLanguage, string> = {
  en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-PT", nl: "nl-NL",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers();
  const candidate = requestHeaders.get("x-beulahairs-locale");
  const initialLanguage: SiteLanguage = SITE_LANGUAGES.includes(candidate as SiteLanguage) ? candidate as SiteLanguage : "es";
  return <html lang={htmlLocale[initialLanguage]}><body><SiteLanguageProvider initialLanguage={initialLanguage}><CurtainTransition />{children}</SiteLanguageProvider></body></html>;
}
