import type { MetadataRoute } from "next";

const siteUrl = "https://beulahair.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const publicPages = [
    "",
    "/about",
    "/services",
    "/shop",
    "/appointments",
    "/contact",
    "/faq",
  ];

  return publicPages.map((path) => ({
    url: siteUrl + path,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/shop" ? 0.9 : 0.7,
  }));
}
