import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hair & Wig Salon Services in Spain",
  description:
    "Explore Beulahairs salon services, including personal hair consultations, wig fitting, extensions, styling and hair care in Spain.",
  alternates: { canonical: "/services" },
  keywords: [
    "wig fitting Spain",
    "hair extensions salon Spain",
    "hair consultation Spain",
    "servicios de peluquería",
    "colocación de pelucas",
  ],
  openGraph: {
    title: "Hair & Wig Salon Services | Beulahairs",
    description:
      "Personal hair consultations, wig fitting, extensions, styling and hair care.",
    url: "/services",
    type: "website",
  },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
