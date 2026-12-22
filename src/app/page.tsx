"use client";

import { useState } from "react";

const copy = {
  en: {
    home:"Home", shop:"Collections", about:"Our story", services:"The salon", contact:"Contact",
    eyebrow:"THE ART OF BEAUTIFUL HAIR", title:"Your beauty.\nYour signature.", intro:"Discover considered luxury in wigs, extensions and hair care, selected to help you feel effortlessly confident.", explore:"Discover the collection", appointment:"Book a private consultation",
    note:"Complimentary personal guidance · Spain", collections:"A collection for every expression", collectionsIntro:"Thoughtfully selected pieces. Exceptional finishes. Beauty that feels like you.",
    wigs:"Luxury wigs", extensions:"Hair extensions", care:"Hair rituals", accessories:"Finishing touches",
    storyEyebrow:"THE BEULAHAIRS EXPERIENCE", storyTitle:"Beauty is personal. So is our approach.", story:"At Beulahairs, we believe great hair should feel as individual as the woman wearing it. Discover a warm, considered experience built around quality, confidence and the details that matter.",
    salonEyebrow:"A MOMENT FOR YOU", salonTitle:"Your hair, cared for beautifully.", salonText:"From a personal consultation to styling and care, our salon experience is designed around you.", book:"Reserve your appointment",
    contactTitle:"Let’s find your perfect look.", contactText:"Questions about a style, product or appointment? We would love to help.", contact:"Get in touch", footer:"Luxury hair, thoughtfully chosen."
  },
  es: {
    home:"Inicio", shop:"Colecciones", about:"Nuestra esencia", services:"El salón", contact:"Contacto",
    eyebrow:"EL ARTE DE UN CABELLO BELLO", title:"Tu belleza.\nTu sello personal.", intro:"Descubre el lujo en pelucas, extensiones y cuidado capilar, seleccionados para que te sientas segura y auténtica.", explore:"Descubrir la colección", appointment:"Reservar una consulta",
    note:"Asesoramiento personal · España", collections:"Una colección para cada estilo", collectionsIntro:"Piezas seleccionadas con mimo. Acabados excepcionales. Belleza que habla de ti.",
    wigs:"Pelucas de lujo", extensions:"Extensiones", care:"Rituales capilares", accessories:"Detalles finales",
    storyEyebrow:"LA EXPERIENCIA BEULAHAIRS", storyTitle:"La belleza es personal. Nuestra atención también.", story:"En Beulahairs creemos que un cabello extraordinario debe reflejar la personalidad de quien lo lleva. Te ofrecemos una experiencia cercana y cuidada, centrada en la calidad, la confianza y los pequeños detalles.",
    salonEyebrow:"UN MOMENTO PARA TI", salonTitle:"Tu cabello, cuidado con mimo.", salonText:"Desde una consulta personal hasta el peinado y el cuidado capilar, diseñamos cada experiencia pensando en ti.", book:"Reserva tu cita",
    contactTitle:"Vamos a encontrar tu estilo ideal.", contactText:"¿Tienes dudas sobre un estilo, producto o cita? Estaremos encantados de ayudarte.", contact:"Contactar", footer:"Cabello de lujo, elegido con mimo."
  }
};

const categories = [
  { key:"wigs", href:"/shop", image:"https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=85", alt:"Luxury beauty portrait" },
  { key:"extensions", href:"/shop", image:"https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1000&q=85", alt:"Elegant hair and fashion portrait" },
  { key:"care", href:"/shop", image:"https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1000&q=85", alt:"Premium hair care products" },
  { key:"accessories", href:"/shop", image:"https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1000&q=85", alt:"Elegant beauty accessories" }
] as const;

export default function Home() {
  const [language,setLanguage] = useState<"en"|"es">("es");
  const t = copy[language];
  return <main className="min-h-screen overflow-hidden">
    <div className="announcement-bar">{t.note}</div>
    <header className="site-header">
      <a href="#home" className="brand-mark" aria-label="Beulahairs home">BEULAHAIRS<span>BEAUTY, REFINED</span></a>
      <nav className="main-nav" aria-label="Main navigation">
        <a href="/">{t.home}</a><a href="/shop">{t.shop}</a><a href="/about">{t.about}</a><a href="/services">{t.services}</a><a href="/contact">{t.contact}</a>
      </nav>
      <div className="header-actions">
        <button className="language-switch" onClick={()=>setLanguage(language==="es"?"en":"es")} aria-label="Change language">{language==="es"?"EN":"ES"}</button>
        <a className="header-link" href="/account">{language==="es"?"Cuenta":"Account"}</a>
        <a className="bag-link" href="/cart" aria-label="Shopping bag">♡ <span>{language==="es"?"Cesta":"Bag"}</span></a>
      </div>
    </header>
    <section id="home" className="hero-section">
      <div className="hero-image" role="img" aria-label="Luxury hair and beauty editorial portrait" />
      <div className="hero-shade" />
      <div className="hero-content">
        <p className="eyebrow light">{t.eyebrow}</p>
        <h1>{t.title.split("\n").map((line,i)=><span key={i}>{line}</span>)}</h1>
        <p className="hero-copy">{t.intro}</p>
        <div className="hero-buttons"><a className="button-light" href="/shop">{t.explore}</a><a className="button-outline-light" href="/appointments">{t.appointment}</a></div>
      </div>
      <span className="hero-index">01 / 04</span>
    </section>
    <section className="trust-strip"><span>01 · QUALITY FIRST</span><span>02 · PERSONAL SERVICE</span><span>03 · MADE TO FEEL LIKE YOU</span></section>
    <section id="shop" className="collection-section section-pad">
      <div className="section-heading"><p className="eyebrow">{t.eyebrow}</p><h2>{t.collections}</h2><p>{t.collectionsIntro}</p></div>
      <div className="collection-grid">{categories.map((item)=><a href={item.href} className="collection-card" key={item.key}><div className="collection-image"><img src={item.image} alt={item.alt} loading="lazy"/><span className="collection-arrow">↗</span></div><div className="collection-caption"><h3>{t[item.key]}</h3><span>EXPLORE</span></div></a>)}</div>
      <div className="center-action"><a className="button-dark" href="/shop">{t.explore}</a></div>
    </section>
    <section id="about" className="story-section">
      <div className="story-photo" role="img" aria-label="Editorial beauty portrait" />
      <div className="story-copy"><p className="eyebrow">{t.storyEyebrow}</p><h2>{t.storyTitle}</h2><p>{t.story}</p><a className="text-link" href="/contact">{t.contact} <span>↗</span></a></div>
    </section>
    <section id="services" className="salon-section"><p className="eyebrow">{t.salonEyebrow}</p><h2>{t.salonTitle}</h2><p>{t.salonText}</p><a className="button-light" href="/appointments">{t.book}</a></section>
    <section id="contact" className="contact-section"><p className="eyebrow">{t.contact}</p><h2>{t.contactTitle}</h2><p>{t.contactText}</p><a className="button-dark" href="/contact">{t.contact}</a></section>
    <footer className="site-footer"><a href="#home" className="footer-brand">BEULAHAIRS</a><p>{t.footer}</p><div className="footer-links"><a href="/shop">{t.shop}</a><a href="/about">{t.about}</a><a href="/services">{t.services}</a><a href="/contact">{t.contact}</a><a href="/faq">FAQ</a><a href="/orders">{language==="es"?"Seguimiento de pedido":"Order tracking"}</a></div><small>© {new Date().getFullYear()} Beulahairs. {language==="es"?"Todos los derechos reservados.":"All rights reserved."}</small></footer>
  </main>;
}
