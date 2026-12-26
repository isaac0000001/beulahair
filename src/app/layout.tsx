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
    "Shop carefully selected wigs, human hair extensions, hair care and accessories at Beulahairs. Discover our English and Spanish beauty store and salon services for customers across Europe.",
  applicationName: "Beulahairs",
  keywords: [
    "human hair wigs Europe",
    "buy wigs online Europe",
    "hair extensions Europe",
    "pelucas de cabello humano Europa",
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
    alternateLocale: ["en_GB"],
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
