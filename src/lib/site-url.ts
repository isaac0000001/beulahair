const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const deploymentHost = process.env.VERCEL_URL?.trim();
const fallbackSiteUrl = deploymentHost
  ? `https://${deploymentHost}`
  : "http://localhost:3000";

const resolvedSiteUrl = new URL(configuredSiteUrl || fallbackSiteUrl);
if (resolvedSiteUrl.protocol !== "https:" && resolvedSiteUrl.protocol !== "http:") {
  throw new Error("NEXT_PUBLIC_SITE_URL must use HTTP or HTTPS.");
}

export const siteUrl = resolvedSiteUrl.origin;
