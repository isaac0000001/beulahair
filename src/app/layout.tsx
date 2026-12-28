import type { Metadata } from "next";
import { headers } from "next/headers";
import SiteLanguageProvider from "@/components/site-language-provider";
import CurtainTransition from "@/components/curtain-transition";
import SocialMediaLinks from "@/components/social-media-links";
import "./globals.css";

const siteUrl = "https://beulahair.vercel.app";
const supportedLocales = ["en", "es", "fr", "de", "it", "pt", "nl"] as const;
type Locale = (typeof supportedLocales)[number];
const localeCodes: Record<Locale, string> = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-PT", nl: "nl-NL" };

function isLocale(value: string): value is Locale {
  return supportedLocales.includes(value as Locale);
}

function localePath(path: string, locale: Locale) {
  return locale === "es" ? path : `/${locale}${path === "/" ? "" : path}`;
}

const publicLocalizedPaths = new Set(["/", "/shop", "/services", "/appointments", "/about", "/contact", "/faq"]);
const noIndexPaths = ["/admin", "/account", "/cart", "/checkout", "/orders", "/login", "/register", "/forgot-password", "/reset-password"];
function shouldNoIndex(path: string) {
  return noIndexPaths.some((privatePath) => path === privatePath || path.startsWith(privatePath + "/"));
}

function supportsLocalizedPath(path: string) {
  return publicLocalizedPaths.has(path) || path.startsWith("/products/");
}

function alternatesFor(path: string) {
  return {
    es: localePath(path, "es"), en: localePath(path, "en"), fr: localePath(path, "fr"),
    de: localePath(path, "de"), it: localePath(path, "it"), pt: localePath(path, "pt"),
    nl: localePath(path, "nl"), "x-default": localePath(path, "en"),
  };
}

const localizedMetadata: Record<Locale, { title: string; description: string }> = {
  en: { title: "Premium Wigs & Human Hair Extensions in Spain & Europe", description: "Shop carefully selected wigs, human hair extensions, hair care and accessories at Beulahairs, based in Spain & Europe. Explore our hair and beauty collection." },
  es: { title: "Pelucas y extensiones de cabello premium en España y Europa", description: "Compra pelucas, extensiones de cabello humano, cuidado capilar y accesorios seleccionados por Beulahairs en España y Europa." },
  fr: { title: "Perruques et extensions de cheveux premium en Espagne et en Europe", description: "Découvrez les perruques, extensions de cheveux naturels, soins capillaires et accessoires sélectionnés par Beulahairs, en Espagne et en Europe." },
  de: { title: "Premium-Perücken und Extensions in Spanien und Europa", description: "Entdecken Sie sorgfältig ausgewählte Perücken, Echthaar-Extensions, Haarpflege und Accessoires von Beulahairs in Spanien und Europa." },
  it: { title: "Parrucche ed extension premium in Spagna e in Europa", description: "Scopri parrucche, extension di capelli umani, prodotti per la cura dei capelli e accessori selezionati da Beulahairs in Spagna e in Europa." },
  pt: { title: "Perucas e extensões premium em Espanha e na Europa", description: "Descubra perucas, extensões de cabelo humano, cuidados capilares e acessórios selecionados pela Beulahairs em Espanha e na Europa." },
  nl: { title: "Premium pruiken en extensions in Spanje en Europa", description: "Ontdek zorgvuldig geselecteerde pruiken, human hair extensions, haarverzorging en accessoires van Beulahairs in Spanje en Europa." },
};

const baseMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: localizedMetadata.es.title, template: "%s | Beulahairs" },
  description: localizedMetadata.es.description,
  applicationName: "Beulahairs",
  keywords: ["human hair wigs Spain", "buy wigs online Spain", "hair extensions Spain", "human hair wigs Europe", "buy wigs online Europe", "hair extensions Europe", "pelucas de cabello humano España", "comprar pelucas España", "extensiones de cabello Europa", "perruques cheveux naturels Europe", "Echthaarperücken Europa", "parrucche capelli umani Europa", "perucas cabelo humano Europa", "pruiken echt haar Europa", "Beulahairs"],
  openGraph: { type: "website", url: siteUrl, locale: "es_ES", alternateLocale: ["en_GB", "fr_FR", "de_DE", "it_IT", "pt_PT", "nl_NL"], siteName: "Beulahairs", title: localizedMetadata.es.title, description: localizedMetadata.es.description },
  twitter: { card: "summary_large_image", title: localizedMetadata.es.title, description: localizedMetadata.es.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": siteUrl + "/#organization", name: "Beulahairs", url: siteUrl, description: "A hair and beauty retailer offering hair products and salon services.", areaServed: [{ "@type": "Country", name: "Spain" }, { "@type": "Place", name: "Europe" }], knowsLanguage: ["es", "en", "fr", "de", "it", "pt", "nl"] },
    { "@type": "WebSite", "@id": siteUrl + "/#website", url: siteUrl, name: "Beulahairs", publisher: { "@id": siteUrl + "/#organization" }, inLanguage: ["es-ES", "en-GB", "fr-FR", "de-DE", "it-IT", "pt-PT", "nl-NL"] },
  ],
};

const routeSeo: Record<string, Record<Locale, { title: string; description: string }>> = {
  "/": {
    en: { title: "Premium Wigs & Human Hair Extensions in Spain & Europe", description: "Discover carefully selected wigs, human hair extensions, hair care and beauty accessories at Beulahairs, based in Spain & Europe." },
    es: { title: "Pelucas y extensiones de cabello humano en España y Europa", description: "Descubre pelucas, extensiones de cabello humano, cuidado capilar y accesorios seleccionados por Beulahairs en España y Europa." },
    fr: { title: "Perruques et extensions de cheveux en Espagne et en Europe", description: "Découvrez les perruques, extensions de cheveux naturels et soins capillaires sélectionnés par Beulahairs en Espagne et en Europe." },
    de: { title: "Perücken und Echthaar-Extensions in Spanien und Europa", description: "Entdecken Sie Perücken, Echthaar-Extensions und Haarpflege von Beulahairs in Spanien und Europa." },
    it: { title: "Parrucche ed extension di capelli in Spagna e in Europa", description: "Scopri parrucche, extension di capelli umani e prodotti per capelli selezionati da Beulahairs in Spagna e in Europa." },
    pt: { title: "Perucas e extensões de cabelo em Espanha e na Europa", description: "Descubra perucas, extensões de cabelo humano e cuidados capilares selecionados pela Beulahairs em Espanha e na Europa." },
    nl: { title: "Pruiken en hairextensions in Spanje en Europa", description: "Ontdek pruiken, human hair extensions en haarverzorging van Beulahairs in Spanje en Europa." },
  },
  "/shop": {
    en: { title: "Shop Wigs, Human Hair & Extensions", description: "Browse Beulahairs wigs, human hair, extensions, hair care and accessories. Explore product details, availability and euro pricing in our online shop." },
    es: { title: "Comprar pelucas, cabello humano y extensiones", description: "Descubre pelucas, cabello humano, extensiones, cuidado capilar y accesorios Beulahairs. Consulta productos, disponibilidad y precios en euros." },
    fr: { title: "Acheter perruques, cheveux naturels et extensions", description: "Découvrez les perruques, cheveux naturels, extensions, soins capillaires et accessoires Beulahairs. Consultez les produits, disponibilités et prix en euros." },
    de: { title: "Perücken, Echthaar und Extensions kaufen", description: "Entdecken Sie Perücken, Echthaar, Extensions, Haarpflege und Accessoires von Beulahairs. Sehen Sie Produkte, Verfügbarkeit und Preise in Euro." },
    it: { title: "Acquista parrucche, capelli umani ed extension", description: "Scopri parrucche, capelli umani, extension, cura dei capelli e accessori Beulahairs. Consulta prodotti, disponibilità e prezzi in euro." },
    pt: { title: "Comprar perucas, cabelo humano e extensões", description: "Explore perucas, cabelo humano, extensões, cuidados capilares e acessórios Beulahairs. Consulte produtos, disponibilidade e preços em euros." },
    nl: { title: "Pruiken, echt haar en extensions kopen", description: "Ontdek pruiken, echt haar, extensions, haarverzorging en accessoires van Beulahairs. Bekijk producten, beschikbaarheid en prijzen in euro's." },
  },
  "/services": {
    en: { title: "Hair & Beauty Services", description: "Explore Beulahairs hair consultations, wig fitting and installation, extensions and hair-care guidance. Request an appointment with our team." },
    es: { title: "Servicios de peluquería y belleza", description: "Descubre las consultas capilares, colocación de pelucas, extensiones y orientación sobre cuidado del cabello de Beulahairs. Solicita una cita." },
    fr: { title: "Services de coiffure et de beauté", description: "Découvrez les consultations capillaires, la pose de perruques, les extensions et les conseils de soins Beulahairs. Demandez un rendez-vous." },
    de: { title: "Haar- und Beauty-Services", description: "Entdecken Sie Haarberatung, Perückenanpassung, Extensions und Haarpflegeberatung von Beulahairs. Fragen Sie einen Termin an." },
    it: { title: "Servizi per capelli e bellezza", description: "Scopri consulenze, applicazione di parrucche, extension e consigli per la cura dei capelli Beulahairs. Richiedi un appuntamento." },
    pt: { title: "Serviços de cabelo e beleza", description: "Conheça as consultas capilares, aplicação de perucas, extensões e aconselhamento de cuidados Beulahairs. Solicite um agendamento." },
    nl: { title: "Haar- en beautydiensten", description: "Ontdek haarconsulten, het plaatsen van pruiken, extensions en haarverzorgingsadvies van Beulahairs. Vraag een afspraak aan." },
  },
  "/appointments": {
    en: { title: "Book a Hair & Beauty Appointment", description: "Request a Beulahairs appointment for a hair consultation, wig fitting, extensions or hair-care service. Our team will contact you to confirm availability." },
    es: { title: "Reservar una cita de peluquería y belleza", description: "Solicita una cita Beulahairs para una consulta capilar, colocación de peluca, extensiones o cuidado del cabello. Nuestro equipo confirmará disponibilidad." },
    fr: { title: "Prendre rendez-vous coiffure et beauté", description: "Demandez un rendez-vous Beulahairs pour une consultation, une pose de perruque, des extensions ou des soins capillaires. Notre équipe confirmera les disponibilités." },
    de: { title: "Termin für Haar- und Beauty-Service buchen", description: "Fragen Sie einen Beulahairs-Termin für Haarberatung, Perückenanpassung, Extensions oder Haarpflege an. Unser Team bestätigt die Verfügbarkeit." },
    it: { title: "Prenota un appuntamento capelli e bellezza", description: "Richiedi un appuntamento Beulahairs per consulenza, applicazione di parrucche, extension o cura dei capelli. Il team confermerà la disponibilità." },
    pt: { title: "Marcar um serviço de cabelo e beleza", description: "Solicite um agendamento Beulahairs para consulta capilar, aplicação de peruca, extensões ou cuidados. A nossa equipa confirmará a disponibilidade." },
    nl: { title: "Boek een haar- en beautyafspraak", description: "Vraag een afspraak aan bij Beulahairs voor haaradvies, het plaatsen van een pruik, extensions of haarverzorging. Ons team bevestigt de beschikbaarheid." },
  },
  "/about": {
    en: { title: "About Beulahairs", description: "Learn about Beulahairs, our approach to hair, beauty, product selection and personal customer care." },
    es: { title: "Sobre Beulahairs", description: "Conoce Beulahairs y nuestra forma de entender el cabello, la belleza, la selección de productos y la atención personal." },
    fr: { title: "À propos de Beulahairs", description: "Découvrez Beulahairs, notre approche des cheveux, de la beauté, de la sélection de produits et du service personnalisé." },
    de: { title: "Über Beulahairs", description: "Erfahren Sie mehr über Beulahairs, unseren Ansatz für Haare, Schönheit, Produktauswahl und persönliche Kundenbetreuung." },
    it: { title: "Chi è Beulahairs", description: "Scopri Beulahairs, il nostro approccio ai capelli, alla bellezza, alla selezione dei prodotti e all'assistenza personale." },
    pt: { title: "Sobre a Beulahairs", description: "Conheça a Beulahairs, a nossa abordagem ao cabelo, à beleza, à seleção de produtos e ao atendimento personalizado." },
    nl: { title: "Over Beulahairs", description: "Lees meer over Beulahairs, onze kijk op haar, beauty, productselectie en persoonlijke klantenservice." },
  },
  "/contact": {
    en: { title: "Contact Beulahairs", description: "Get in touch with Beulahairs about products, orders, hair services or appointments. Our team is ready to help." },
    es: { title: "Contactar con Beulahairs", description: "Ponte en contacto con Beulahairs para consultas sobre productos, pedidos, servicios capilares o citas. Nuestro equipo está aquí para ayudarte." },
    fr: { title: "Contacter Beulahairs", description: "Contactez Beulahairs pour toute question sur les produits, commandes, services capillaires ou rendez-vous. Notre équipe est à votre écoute." },
    de: { title: "Beulahairs kontaktieren", description: "Kontaktieren Sie Beulahairs bei Fragen zu Produkten, Bestellungen, Haarservices oder Terminen. Unser Team hilft Ihnen gerne." },
    it: { title: "Contatta Beulahairs", description: "Contatta Beulahairs per informazioni su prodotti, ordini, servizi per capelli o appuntamenti. Il nostro team è a tua disposizione." },
    pt: { title: "Contactar a Beulahairs", description: "Contacte a Beulahairs sobre produtos, encomendas, serviços capilares ou agendamentos. A nossa equipa está disponível para ajudar." },
    nl: { title: "Contact opnemen met Beulahairs", description: "Neem contact op met Beulahairs over producten, bestellingen, haarservices of afspraken. Ons team helpt je graag." },
  },
  "/faq": {
    en: { title: "Frequently Asked Questions", description: "Find answers about Beulahairs products, delivery destinations, appointments, online payments, order tracking and pricing." },
    es: { title: "Preguntas frecuentes", description: "Encuentra respuestas sobre productos Beulahairs, destinos de envío, citas, pagos online, seguimiento de pedidos y precios." },
    fr: { title: "Questions fréquentes", description: "Trouvez des réponses sur les produits Beulahairs, la livraison, les rendez-vous, les paiements en ligne, le suivi des commandes et les prix." },
    de: { title: "Häufig gestellte Fragen", description: "Finden Sie Antworten zu Beulahairs-Produkten, Lieferzielen, Terminen, Onlinezahlungen, Bestellverfolgung und Preisen." },
    it: { title: "Domande frequenti", description: "Trova risposte su prodotti Beulahairs, destinazioni di spedizione, appuntamenti, pagamenti online, tracciamento degli ordini e prezzi." },
    pt: { title: "Perguntas frequentes", description: "Encontre respostas sobre produtos Beulahairs, destinos de entrega, agendamentos, pagamentos online, acompanhamento de encomendas e preços." },
    nl: { title: "Veelgestelde vragen", description: "Vind antwoorden over Beulahairs-producten, bezorgbestemmingen, afspraken, online betalingen, bestelstatus en prijzen." },
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const rawLocale = requestHeaders.get("x-beulahairs-locale") || "es";
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "es";
  const pathname = requestHeaders.get("x-beulahairs-path") || "/";
  const copy = localizedMetadata[locale];
  const routeCopy = routeSeo[pathname]?.[locale] || copy;
  const pageTitle = routeCopy.title;
  const openGraphLocale = ({ en: "en_GB", es: "es_ES", fr: "fr_FR", de: "de_DE", it: "it_IT", pt: "pt_PT", nl: "nl_NL" } as const)[locale];
  const localizedRoute = supportsLocalizedPath(pathname);
  const canonical = localizedRoute ? localePath(pathname, locale) : pathname;
  return {
    ...baseMetadata,
    title: { absolute: pageTitle + " | Beulahairs" },
    description: routeCopy.description,
    alternates: localizedRoute ? { canonical, languages: alternatesFor(pathname) } : { canonical },
    openGraph: { ...baseMetadata.openGraph, url: siteUrl + canonical, title: pageTitle, description: routeCopy.description, locale: openGraphLocale },
    twitter: { ...baseMetadata.twitter, title: pageTitle, description: routeCopy.description },
    robots: shouldNoIndex(pathname) ? { index: false, follow: false, googleBot: { index: false, follow: false } } : baseMetadata.robots,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers();
  const rawLocale = requestHeaders.get("x-beulahairs-locale") || "es";
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "es";
  const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");
  return <html lang={localeCodes[locale]}><body><SiteLanguageProvider initialLanguage={locale}>{children}<SocialMediaLinks /></SiteLanguageProvider><CurtainTransition /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /></body></html>;
}
