import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Beulahairs | Europe",
  description:
    "Contact Beulahairs with questions about wigs, human hair extensions, hair care products, orders or salon appointments.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact Beulahairs",
    description:
      "Get in touch with Beulahairs about products, orders and salon services.",
    url: "/contact",
    type: "website",
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
