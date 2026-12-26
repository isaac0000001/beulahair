import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://beulahair.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Beulahairs | Premium Wigs, Hair Extensions & Salon in Europe",
    template: "%s | Beulahairs Europe",
  },
  description:
    "Shop carefully selected wigs, human hair extensions, hair care and accessories at Beulahairs. Discover our premium hair and beauty collection and salon services for customers across Europe. Our business is based in Spain.",
  applicationName: "Beulahairs",
  keywords: [
    "human hair wigs Europe",
    "buy wigs online Europe",
    "hair extensions Europe",
    "pelucas de cabello humano Europa",
    "perruques cheveux naturels Europe",
    "Echthaarperücken Europa",
    "parrucche capelli umani Europa",
    "perucas cabelo humano Europa",
    "pruiken echt haar Europa",
    "comprar pelucas online Europa",
    "extensiones de cabello Europa",
    "hair care Europe",
    "Beulahairs",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    locale: "es_ES",
    alternateLocale: ["en_GB", "fr_FR", "de_DE", "it_IT", "pt_PT", "nl_NL"],
    siteName: "Beulahairs",
    title: "Beulahairs | Premium Hair & Beauty in Europe",
    description:
      "Discover carefully selected wigs, human hair extensions, hair care and salon services for customers across Europe.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Beulahairs | Premium Hair & Beauty in Europe",
    description:
      "Discover carefully selected wigs, human hair extensions, hair care and salon services for customers across Europe.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": siteUrl + "/#organization",
      name: "Beulahairs",
      url: siteUrl,
      description:
        "A bilingual beauty retailer and salon service brand serving customers across Europe.",
      areaServed: {
        "@type": "Place",
        name: "Europe",
      },
      knowsLanguage: ["es", "en", "fr", "de", "it", "pt", "nl"],
    },
    {
      "@type": "WebSite",
      "@id": siteUrl + "/#website",
      url: siteUrl,
      name: "Beulahairs",
      publisher: {
        "@id": siteUrl + "/#organization",
      },
      inLanguage: ["es-ES", "en-GB", "fr-FR", "de-DE", "it-IT", "pt-PT", "nl-NL"],
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");

  return (
    <html lang="es">
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
      </body>
    </html>
  );
}
