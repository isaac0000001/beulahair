import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const privateNoStoreHeaders = [
  ...securityHeaders,
  { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
  { key: "Pragma", value: "no-cache" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: privateNoStoreHeaders },
      { source: "/api/admin/:path*", headers: privateNoStoreHeaders },
      { source: "/api/auth/:path*", headers: privateNoStoreHeaders },
      { source: "/api/orders/:path*", headers: privateNoStoreHeaders },
      { source: "/api/payments/:path*", headers: privateNoStoreHeaders },
      { source: "/api/appointments/:path*", headers: privateNoStoreHeaders },
    ];
  },
};

export default nextConfig;
