import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Beulahairs | Our Hair & Beauty Story",
  description:
    "Discover Beulahairs, a beauty brand focused on carefully selected hair products, personal service and a considered shopping experience for customers in Spain.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Beulahairs",
    description:
      "Learn about the Beulahairs approach to hair, beauty, quality and personal service in Spain.",
    url: "/about",
    type: "website",
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
