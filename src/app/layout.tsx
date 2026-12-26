import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://beulahair.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Beulahairs | Premium Wigs, Hair Extensions & Salon in Spain",
    template: "%s | Beulahairs Spain",
  },
  description:
    "Shop carefully selected wigs, human hair extensions, hair care and accessories at Beulahairs. Discover our bilingual English and Spanish beauty store and salon services in Spain.",
  applicationName: "Beulahairs",
  keywords: [
    "human hair wigs Spain",
    "buy wigs online Spain",
    "hair extensions Spain",
    "pelucas de cabello humano España",
    "comprar pelucas online España",
    "extensiones de cabello España",
    "hair care Spain",
    "Beulahairs",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    locale: "es_ES",
    alternateLocale: ["en_GB"],
    siteName: "Beulahairs",
    title: "Beulahairs | Premium Hair & Beauty in Spain",
    description:
      "Discover carefully selected wigs, human hair extensions, hair care and salon services in Spain.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Beulahairs | Premium Hair & Beauty in Spain",
    description:
      "Discover carefully selected wigs, human hair extensions, hair care and salon services in Spain.",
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
        "A bilingual beauty retailer and salon service brand serving customers in Spain.",
      areaServed: {
        "@type": "Country",
        name: "Spain",
      },
      knowsLanguage: ["es", "en"],
    },
    {
      "@type": "WebSite",
      "@id": siteUrl + "/#website",
      url: siteUrl,
      name: "Beulahairs",
      publisher: {
        "@id": siteUrl + "/#organization",
      },
      inLanguage: ["es-ES", "en"],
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
