import type { Metadata } from "next";
import "./globals.css";
import "./beulahairs-brand.css";
import CurtainTransition from "@/components/curtain-transition";
import { siteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Beulahairs | Luxury Hair & Beauty in Spain",
    template: "%s | Beulahairs"
  },
  description: "Discover luxury wigs, human hair extensions, premium hair care and personal salon services at Beulahairs. A refined bilingual beauty experience in Spain.",
  applicationName: "Beulahairs",
  keywords: ["luxury wigs Spain", "human hair extensions Spain", "hair care", "pelucas de lujo", "extensiones de cabello", "salón"],
  openGraph: {
    type: "website",
    locale: "es_ES",
    alternateLocale: "en_GB",
    siteName: "Beulahairs",
    title: "Beulahairs | Luxury Hair & Beauty",
    description: "Luxury hair, thoughtfully chosen."
  },
  robots: { index: true, follow: true }
};

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="es"><body><CurtainTransition />{children}</body></html>;
}
