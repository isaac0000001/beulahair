"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const socialLinks = [
  { name: "TikTok", handle: "@funkysalonreus", href: "https://www.tiktok.com/@funkysalonreus?_r=1&_t=ZG-9CYGgcVR8fx" },
  { name: "Instagram", handle: "@funkysalonreus", href: "https://www.instagram.com/funkysalonreus?avpt=amkxaHVhdmo3cHd1&utm_source=qr" },
  { name: "Facebook", handle: "Visit our page", href: "https://www.facebook.com/share/1G36YDjtn8/?mibextid=wwXIfr" },
];

export default function SocialMediaLinks() {
  const pathname = usePathname() || "/";
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/")) return null;

  return (
    <section className="w-full border-t border-[#dce8d0] bg-[#f4f8ee] px-4 py-6 sm:px-6" aria-label="Beulahairs social media">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#536b3c]">Connect with Beulahairs</p>
          <p className="mt-1 text-sm text-[#526047]">Follow our latest styles, salon moments and updates.</p>
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3" aria-label="Social media accounts">
          {socialLinks.map((social) => (
            <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer" className="group inline-flex flex-col items-center rounded-sm text-sm font-semibold text-[#304322] transition-colors hover:text-[#718d45] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#718d45]">
              <span>{social.name}</span>
              <span className="mt-0.5 text-xs font-normal text-[#66765a] group-hover:text-[#536b3c]">{social.handle}</span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
