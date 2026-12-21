
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beulahairs | Luxury Hair & Beauty",
  description:
    "Discover luxury wigs, human hair extensions, hair care and beauty services at Beulahairs. Shop in English or Spanish."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
