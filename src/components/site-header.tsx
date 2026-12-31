"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LOCALE_LABELS, SITE_LOCALES, type SiteLocale, isSiteLocale } from "@/components/use-site-language";

const links: Record<SiteLocale, { href: string; label: string }[]> = {
  en: [{href:"/",label:"Home"},{href:"/shop",label:"Store"},{href:"/about",label:"Our story"},{href:"/services",label:"Services"},{href:"/appointments",label:"Appointments"},{href:"/orders",label:"Track order"},{href:"/contact",label:"Contact"},{href:"/faq",label:"Help"}],
  es: [{href:"/",label:"Inicio"},{href:"/shop",label:"Tienda"},{href:"/about",label:"Nosotros"},{href:"/services",label:"Servicios"},{href:"/appointments",label:"Citas"},{href:"/orders",label:"Pedidos"},{href:"/contact",label:"Contacto"},{href:"/faq",label:"Ayuda"}],
  fr: [{href:"/",label:"Accueil"},{href:"/shop",label:"Boutique"},{href:"/about",label:"Notre histoire"},{href:"/services",label:"Services"},{href:"/appointments",label:"Rendez-vous"},{href:"/orders",label:"Suivi de commande"},{href:"/contact",label:"Contact"},{href:"/faq",label:"Aide"}],
  de: [{href:"/",label:"Startseite"},{href:"/shop",label:"Shop"},{href:"/about",label:"Unsere Geschichte"},{href:"/services",label:"Services"},{href:"/appointments",label:"Termine"},{href:"/orders",label:"Bestellung verfolgen"},{href:"/contact",label:"Kontakt"},{href:"/faq",label:"Hilfe"}],
  it: [{href:"/",label:"Home"},{href:"/shop",label:"Negozio"},{href:"/about",label:"La nostra storia"},{href:"/services",label:"Servizi"},{href:"/appointments",label:"Appuntamenti"},{href:"/orders",label:"Traccia ordine"},{href:"/contact",label:"Contatti"},{href:"/faq",label:"Aiuto"}],
  pt: [{href:"/",label:"Início"},{href:"/shop",label:"Loja"},{href:"/about",label:"Nossa história"},{href:"/services",label:"Serviços"},{href:"/appointments",label:"Agendamentos"},{href:"/orders",label:"Acompanhar pedido"},{href:"/contact",label:"Contato"},{href:"/faq",label:"Ajuda"}],
  nl: [{href:"/",label:"Home"},{href:"/shop",label:"Winkel"},{href:"/about",label:"Ons verhaal"},{href:"/services",label:"Diensten"},{href:"/appointments",label:"Afspraken"},{href:"/orders",label:"Bestelling volgen"},{href:"/contact",label:"Contact"},{href:"/faq",label:"Help"}],
};

export default function SiteHeader() {
  const [language, setLanguage] = useState<SiteLocale>("es");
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
    if (isSiteLocale(saved)) { setLanguage(saved); document.documentElement.lang = saved; }
    updateCart();
    const sync = (event: Event) => {
      const next = (event as CustomEvent<unknown>).detail;
      if (isSiteLocale(next)) setLanguage(next);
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
  function changeLanguage(next: string) {
    if (!isSiteLocale(next)) return;
    window.localStorage.setItem("beulahairs_language", next);
    document.documentElement.lang = next;
    setLanguage(next);
    window.dispatchEvent(new CustomEvent("beulahairs-language-change", { detail: next }));\n    void fetch("/api/auth/preferences", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preferredLanguage: next }) }).catch(() => { /* Guest language remains saved locally. */ });
  }
  const navLabel: Record<SiteLocale,string> = {en:"Main navigation",es:"Navegación principal",fr:"Navigation principale",de:"Hauptnavigation",it:"Navigazione principale",pt:"Navegação principal",nl:"Hoofdnavigatie"};
  const account: Record<SiteLocale,string> = {en:"Account",es:"Cuenta",fr:"Compte",de:"Konto",it:"Account",pt:"Conta",nl:"Account"};
  const cart: Record<SiteLocale,string> = {en:"Cart",es:"Cesta",fr:"Panier",de:"Warenkorb",it:"Carrello",pt:"Carrinho",nl:"Winkelmand"};
  return <header className="site-header" aria-label="Beulahairs site header">
    <Link href="/" className="brand-mark" aria-label="Beulahairs">BEULAHAIRS<span>BEAUTY, REFINED</span></Link>
    <nav className="main-nav" aria-label={navLabel[language]}>
      {links[language].map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}
    </nav>
    <div className="header-actions">
      <label className="sr-only" htmlFor="site-language">Select language</label>
      <select id="site-language" value={language} onChange={event=>changeLanguage(event.target.value)} className="language-switch rounded-full border border-[#405b24]/30 bg-white/70 px-2 py-2 text-xs" aria-label="Select language">
        {SITE_LOCALES.map(locale=><option key={locale} value={locale}>{LOCALE_LABELS[locale]}</option>)}
      </select>
      <Link href="/account" className="header-link">{account[language]}</Link>
      <Link href="/cart" className="bag-link inline-flex items-center gap-2 rounded-full border border-[#405b24]/40 bg-white/50 px-3 py-2 font-semibold" aria-label={cart[language]}>
        <span className="text-base" aria-hidden="true">🛍</span><span>{cart[language]}</span>
        <span className="min-w-6 rounded-full bg-[#405b24] px-2 py-1 text-center text-[10px] text-white">{cartCount}</span>
      </Link>
    </div>
  </header>;
}
