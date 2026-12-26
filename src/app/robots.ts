import type { MetadataRoute } from "next";

const siteUrl = "https://beulahair.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/account",
        "/cart",
        "/checkout",
        "/orders",
        "/api/",
      ],
    },
    sitemap: siteUrl + "/sitemap.xml",
    host: siteUrl,
  };
}
