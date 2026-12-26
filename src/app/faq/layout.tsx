import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Find answers about Beulahairs products, EUR pricing, appointments, orders and shopping with our Spain-focused beauty store.",
  alternates: { canonical: "/faq" },
  openGraph: {
    title: "Beulahairs Help Centre",
    description:
      "Answers about shopping, products, appointments and orders at Beulahairs Spain.",
    url: "/faq",
    type: "website",
  },
};

export default function FAQLayout({ children }: { children: React.ReactNode }) {
  return children;
}
