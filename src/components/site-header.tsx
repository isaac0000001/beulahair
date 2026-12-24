"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const links = {
  en: [
    { href: "/", label: "Home" }, { href: "/shop", label: "Collections" },
    { href: "/about", label: "Our story" }, { href: "/services", label: "Services" },
    { href: "/appointments", label: "Appointments" }, { href: "/orders", label: "Track order" },
    { href: "/contact", label: "Contact" }, { href: "/admin/login", label: "Admin login" }, { href: "/faq", label: "Help" }
  ],
  es: [
    { href: "/", label: "Inicio" }, { href: "/shop", label: "Colecciones" },
    { href: "/about", label: "Nosotros" }, { href: "/services", label: "Servicios" },
    { href: "/appointments", label: "Citas" }, { href: "/orders", label: "Pedidos" },
    { href: "/contact", label: "Contacto" }, { href: "/admin/login", label: "Acceso admin" }, { href: "/faq", label: "Ayuda" }
  ]
};

export default function SiteHeader() {
  const [language, setLanguage] = useState<"en" | "es">("es");
  useEffect(() => {
    const saved = window.localStorage.getItem("beulahairs_language");
    if (saved === "en" || saved === "es") setLanguage(saved);
    const sync = (event: Event) => {
      const next = (event as CustomEvent).detail;
      if (next === "en" || next === "es") setLanguage(next);
    };
    window.addEventListener("beulahairs-language-change", sync);
    return () => window.removeEventListener("beulahairs-language-change", sync);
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
      <Link href="/cart" className="bag-link" aria-label={language === "es" ? "Cesta de compra" : "Shopping bag"}>♡ <span>{language === "es" ? "Cesta" : "Bag"}</span></Link>
    </div>
  </header>;
}
