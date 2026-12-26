import type { MetadataRoute } from "next";

const siteUrl = "https://beulahair.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const publicPages = [
    { path: "", priority: 1 },
    { path: "/shop", priority: 0.9 },
    { path: "/services", priority: 0.8 },
    { path: "/appointments", priority: 0.7 },
    { path: "/about", priority: 0.6 },
    { path: "/contact", priority: 0.6 },
    { path: "/faq", priority: 0.5 },
  ];

  return publicPages.map(({ path, priority }) => ({
    url: siteUrl + path,
    changeFrequency: path === "" || path === "/shop" ? "weekly" : "monthly",
    priority,
  }));
}
