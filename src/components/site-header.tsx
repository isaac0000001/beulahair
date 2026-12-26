"use client";

import Link from "next/link";
import { useEffect, useState } from "react";\nimport { useSiteLanguage } from "@/components/use-site-language";

type Language = "en" | "es" | "fr" | "de" | "it" | "pt" | "nl";

const languageOptions: { code: Language; label: string }[] = [
  { code: "en", label: "English" }, { code: "es", label: "Español" },
  { code: "fr", label: "Français" }, { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" }, { code: "pt", label: "Português" },
  { code: "nl", label: "Nederlands" },
];

const navigation: Record<Language, { home: string; shop: string; about: string; services: string; appointments: string; orders: string; contact: string; help: string; account: string; staff: string; cart: string; aria: string }> = {
  en: { home: "Home", shop: "Shop", about: "Our story", services: "Services", appointments: "Appointments", orders: "Track order", contact: "Contact", help: "Help", account: "Account", staff: "Staff login", cart: "Cart", aria: "Main navigation" },
  es: { home: "Inicio", shop: "Tienda", about: "Nosotros", services: "Servicios", appointments: "Citas", orders: "Pedidos", contact: "Contacto", help: "Ayuda", account: "Cuenta", staff: "Acceso staff", cart: "Cesta", aria: "Navegación principal" },
  fr: { home: "Accueil", shop: "Boutique", about: "Notre histoire", services: "Services", appointments: "Rendez-vous", orders: "Suivre ma commande", contact: "Contact", help: "Aide", account: "Compte", staff: "Accès équipe", cart: "Panier", aria: "Navigation principale" },
  de: { home: "Startseite", shop: "Shop", about: "Über uns", services: "Services", appointments: "Termine", orders: "Bestellung verfolgen", contact: "Kontakt", help: "Hilfe", account: "Konto", staff: "Mitarbeiter-Login", cart: "Warenkorb", aria: "Hauptnavigation" },
  it: { home: "Home", shop: "Negozio", about: "La nostra storia", services: "Servizi", appointments: "Appuntamenti", orders: "Segui ordine", contact: "Contatti", help: "Aiuto", account: "Account", staff: "Accesso staff", cart: "Carrello", aria: "Navigazione principale" },
  pt: { home: "Início", shop: "Loja", about: "A nossa história", services: "Serviços", appointments: "Marcações", orders: "Acompanhar pedido", contact: "Contacto", help: "Ajuda", account: "Conta", staff: "Acesso da equipa", cart: "Carrinho", aria: "Navegação principal" },
  nl: { home: "Home", shop: "Winkel", about: "Ons verhaal", services: "Diensten", appointments: "Afspraken", orders: "Bestelling volgen", contact: "Contact", help: "Hulp", account: "Account", staff: "Medewerkerlogin", cart: "Winkelwagen", aria: "Hoofdnavigatie" },
};

function getPathLanguage(): Language | null {
  if (typeof window === "undefined") return null;
  const first = window.location.pathname.split("/")[1];
  return languageOptions.some((item) => item.code === first) ? first as Language : null;
}

export default function SiteHeader() {
  const [language, changeLanguage] = useSiteLanguage("es");
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const valid = (value: unknown): value is Language =>
      typeof value === "string" && languageOptions.some((item) => item.code === value);
    const pathLanguage = getPathLanguage();
    const saved = window.localStorage.getItem("beulahairs_language");
    const initial = pathLanguage || (valid(saved) ? saved : "es");
    setLanguage(initial);
    document.documentElement.lang = ({en:"en-GB",es:"es-ES",fr:"fr-FR",de:"de-DE",it:"it-IT",pt:"pt-PT",nl:"nl-NL"} as const)[initial];
    const updateCart = () => {
      try {
        const raw = window.localStorage.getItem("beulahairs_cart");
        const items = raw ? JSON.parse(raw) : [];
        setCartCount(Array.isArray(items) ? items.reduce((sum, item) => sum + Math.max(0, Number(item?.quantity) || 0), 0) : 0);
      } catch { setCartCount(0); }
    };
    const sync = (event: Event) => {
      const next = (event as CustomEvent).detail;
      if (valid(next)) setLanguage(next);
    };
    updateCart();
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

e client";

import Link from "next/link";
import { useEffect, useState } from "react";\nimport { useSiteLanguage } from "@/components/use-site-language";

type Language = "en" | "es" | "fr" | "de" | "it" | "pt" | "nl";

const languageOptions: { code: Language; label: string }[] = [
  { code: "en", label: "English" }, { code: "es", label: "Español" },
  { code: "fr", label: "Français" }, { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" }, { code: "pt", label: "Português" },
  { code: "nl", label: "Nederlands" },
];

const navigation: Record<Language, { home: string; shop: string; about: string; services: string; appointments: string; orders: string; contact: string; help: string; account: string; staff: string; cart: string; aria: string }> = {
  en: { home: "Home", shop: "Shop", about: "Our story", services: "Services", appointments: "Appointments", orders: "Track order", contact: "Contact", help: "Help", account: "Account", staff: "Staff login", cart: "Cart", aria: "Main navigation" },
  es: { home: "Inicio", shop: "Tienda", about: "Nosotros", services: "Servicios", appointments: "Citas", orders: "Pedidos", contact: "Contacto", help: "Ayuda", account: "Cuenta", staff: "Acceso staff", cart: "Cesta", aria: "Navegación principal" },
  fr: { home: "Accueil", shop: "Boutique", about: "Notre histoire", services: "Services", appointments: "Rendez-vous", orders: "Suivre ma commande", contact: "Contact", help: "Aide", account: "Compte", staff: "Accès équipe", cart: "Panier", aria: "Navigation principale" },
  de: { home: "Startseite", shop: "Shop", about: "Über uns", services: "Services", appointments: "Termine", orders: "Bestellung verfolgen", contact: "Kontakt", help: "Hilfe", account: "Konto", staff: "Mitarbeiter-Login", cart: "Warenkorb", aria: "Hauptnavigation" },
  it: { home: "Home", shop: "Negozio", about: "La nostra storia", services: "Servizi", appointments: "Appuntamenti", orders: "Segui ordine", contact: "Contatti", help: "Aiuto", account: "Account", staff: "Accesso staff", cart: "Carrello", aria: "Navigazione principale" },
  pt: { home: "Início", shop: "Loja", about: "A nossa história", services: "Serviços", appointments: "Marcações", orders: "Acompanhar pedido", contact: "Contacto", help: "Ajuda", account: "Conta", staff: "Acesso da equipa", cart: "Carrinho", aria: "Navegação principal" },
  nl: { home: "Home", shop: "Winkel", about: "Ons verhaal", services: "Diensten", appointments: "Afspraken", orders: "Bestelling volgen", contact: "Contact", help: "Hulp", account: "Account", staff: "Medewerkerlogin", cart: "Winkelwagen", aria: "Hoofdnavigatie" },
};

function getPathLanguage(): Language | null {
  if (typeof window === "undefined") return null;
  const first = window.location.pathname.split("/")[1];
  return languageOptions.some((item) => item.code === first) ? first as Language : null;
}

export default function SiteHeader() {
  const [language, changeLanguage] = useSiteLanguage("es");
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const valid = (value: unknown): value is Language =>
      typeof value === "string" && languageOptions.some((item) => item.code === value);
    const pathLanguage = getPathLanguage();
    const saved = window.localStorage.getItem("beulahairs_language");
    const initial = pathLanguage || (valid(saved) ? saved : "es");
    setLanguage(initial);
    document.documentElement.lang = ({en:"en-GB",es:"es-ES",fr:"fr-FR",de:"de-DE",it:"it-IT",pt:"pt-PT",nl:"nl-NL"} as const)[initial];
    const updateCart = () => {
      try {
        const raw = window.localStorage.getItem("beulahairs_cart");
        const items = raw ? JSON.parse(raw) : [];
        setCartCount(Array.isArray(items) ? items.reduce((sum, item) => sum + Math.max(0, Number(item?.quantity) || 0), 0) : 0);
      } catch { setCartCount(0); }
    };
    const sync = (event: Event) => {
      const next = (event as CustomEvent).detail;
      if (valid(next)) setLanguage(next);
    };
    updateCart();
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

  function changeLanguage(next: Language) {
    window.localStorage.setItem("beulahairs_language", next);
    document.cookie = `beulahairs_language=${next}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
    setLanguage(next);
    window.dispatchEvent(new CustomEvent("beulahairs-language-change", { detail: next }));
    const parts = window.location.pathname.split("/").filter(Boolean);
    if (languageOptions.some((item) => item.code === parts[0])) parts.shift();
    window.location.assign((next === "es" ? `/${parts.join("/")}` || "/" : `/${next}${parts.length ? `/${parts.join("/")}` : ""}`) + window.location.search);
  }

  const t = navigation[language];
  const prefix = (path: string) => language === "es" ? path : `/${language}${path === "/" ? "" : path}`;
  const links = [
    [prefix("/"), t.home], [prefix("/shop"), t.shop], [prefix("/about"), t.about],
    [prefix("/services"), t.services], [prefix("/appointments"), t.appointments],
    [prefix("/contact"), t.contact], [prefix("/faq"), t.help], ["/orders", t.orders],
  ];

  return <header className="site-header" aria-label="Beulahairs site header">
    <Link href={prefix("/")} className="brand-mark" aria-label="Beulahairs">BEULAHAIRS<span>BEAUTY, REFINED</span></Link>
    <nav className="main-nav" aria-label={t.aria}>
      {links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
    </nav>
    <div className="header-actions">
      <label className="sr-only" htmlFor="beulahairs-language">Choose language</label>
      <select id="beulahairs-language" className="language-switch" value={language} onChange={(event) => changeLanguage(event.target.value as Language)} aria-label="Choose language">
        {languageOptions.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
      </select>
      <Link href="/account" className="header-link">{t.account}</Link>
      <Link href="/admin/login" className="header-link">{t.staff}</Link>
      <Link href="/cart" className="bag-link inline-flex items-center gap-2 rounded-full border border-[#405b24]/40 bg-white/50 px-3 py-2 font-semibold" aria-label={t.cart}>
        <span className="text-base" aria-hidden="true">🛍</span><span>{t.cart}</span>
        <span className="min-w-6 rounded-full bg-[#405b24] px-2 py-1 text-center text-[10px] text-white">{cartCount}</span>
      </Link>
    </div>
  </header>;
}
