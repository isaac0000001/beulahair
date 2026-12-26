import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop Human Hair Wigs & Extensions Online",
  description:
    "Explore wigs, human hair, extensions, hair care and beauty accessories at Beulahairs, serving customers across Europe. Browse our English and Spanish store with prices in euros.",
  alternates: { canonical: "/shop" },
  keywords: [
    "buy human hair wigs Europe",
    "wigs online Europe",
    "hair extensions online Europe",
    "comprar pelucas Europa",
    "extensiones cabello humano Europa",
  ],
  openGraph: {
    title: "Shop Wigs & Hair Extensions | Beulahairs",
    description:
      "Discover wigs, human hair extensions, hair care and accessories at Beulahairs for customers across Europe.",
    url: "/shop",
    type: "website",
  },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
