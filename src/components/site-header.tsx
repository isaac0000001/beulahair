"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const links = {
  en: [
    { href: "/", label: "Home" }, { href: "/shop", label: "Store" },
    { href: "/about", label: "Our story" }, { href: "/services", label: "Services" },
    { href: "/appointments", label: "Appointments" }, { href: "/orders", label: "Track order" },
    { href: "/contact", label: "Contact" }, { href: "/faq", label: "Help" }
  ],
  es: [
    { href: "/", label: "Inicio" }, { href: "/shop", label: "Tienda" },
    { href: "/about", label: "Nosotros" }, { href: "/services", label: "Servicios" },
    { href: "/appointments", label: "Citas" }, { href: "/orders", label: "Pedidos" },
    { href: "/contact", label: "Contacto" }, { href: "/faq", label: "Ayuda" }
  ]
};

export default function SiteHeader() {
  const [language, setLanguage] = useState<"en" | "es">("es");
  const [cartCount, setCartCount] = useState(0);
  useEffect(() => {
    const updateCart = () => {
      try {
        const raw = window.localStorage.getItem("beulahairs_cart");
        const items = raw ? JSON.parse(raw) : [];
        setCartCount(Array.isArray(items) ? items.reduce((sum, item) => sum + Math.max(0, Number(item?.quantity) || 0), 0) : 0);
      } catch { setCartCount(0); }
    };
    const saved = window.localStorage.getItem("beulahairs_language");
    if (saved === "en" || saved === "es") setLanguage(saved);
    updateCart();
    const sync = (event: Event) => {
      const next = (event as CustomEvent).detail;
      if (next === "en" || next === "es") setLanguage(next);
    };
    window.addEventListener("beulahairs-language-change", sync);
    window.addEventListener("beulahairs-cart-change", updateCart);
    window.addEventListener("storage", updateCart);
    window.addEventListener("pageshow", updateCart);
    return () => {
      window.removeEventListener("beulahairs-language-change", sync);
      window.removeEventListener("beulahairs-cart-change", updateCart);
      window.removeEventListener("storage", updateCart);
      window.removeEventListener("pageshow", updateCart);
    };
  }, []);
  function toggleLanguage() {
    const next = language === "es" ? "en" : "es";
    window.localStorage.setItem("beulahairs_language", next);
    setLanguage(next);
    window.dispatchEvent(new CustomEvent("beulahairs-language-change", { detail: next }));
  }
  return <header className="site-header" aria-label="Beulahairs site header">
    <Link href="/" className="brand-mark" aria-label="Beulahairs">BEULAHAIRS<span>BEAUTY, REFINED</span></Link>
    <nav className="main-nav" aria-label={language === "es" ? "Navegación principal" : "Main navigation"}>
      {links[language].map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}
    </nav>
    <div className="header-actions">
      <button type="button" onClick={toggleLanguage} className="language-switch" aria-label="Change language">{language === "es" ? "EN" : "ES"}</button>
      <Link href="/account" className="header-link">{language === "es" ? "Cuenta" : "Account"}</Link>
      <Link href="/admin/login" className="header-link">{language === "es" ? "Acceso staff" : "Staff login"}</Link>
      <Link href="/cart" className="bag-link inline-flex items-center gap-2 rounded-full border border-[#405b24]/40 bg-white/50 px-3 py-2 font-semibold" aria-label={language === "es" ? "Cesta de compra" : "Shopping cart"}>
        <span className="text-base" aria-hidden="true">🛍</span>
        <span>{language === "es" ? "Cesta" : "Cart"}</span>
        <span className="min-w-6 rounded-full bg-[#405b24] px-2 py-1 text-center text-[10px] text-white">{cartCount}</span>
      </Link>
    </div>
  </header>;
}
