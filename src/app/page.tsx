"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import NewsletterSignup from "@/components/newsletter-signup";
import FeaturedProducts from "@/components/featured-products";
import { useState } from "react";

const copy = {
  en: {
    home:"Home", shop:"Store", about:"Our story", services:"The salon", contact:"Contact",
    eyebrow:"THE ART OF BEAUTIFUL HAIR", title:"Your beauty.\nYour signature.", intro:"Discover considered luxury in wigs, extensions and hair care, selected to help you feel effortlessly confident.", explore:"Shop now", appointment:"Book a private consultation",
    note:"Complimentary personal guidance · Spain", collections:"Shop by category", collectionsIntro:"Explore thoughtfully selected wigs, extensions, hair care and accessories.",
    wigs:"Luxury wigs", extensions:"Hair extensions", care:"Hair rituals", accessories:"Finishing touches",
    storyEyebrow:"THE BEULAHAIRS EXPERIENCE", storyTitle:"Beauty is personal. So is our approach.", story:"At Beulahairs, we believe great hair should feel as individual as the woman wearing it. Discover a warm, considered experience built around quality, confidence and the details that matter.",
    salonEyebrow:"A MOMENT FOR YOU", salonTitle:"Your hair, cared for beautifully.", salonText:"From a personal consultation to styling and care, our salon experience is designed around you.", book:"Reserve your appointment",
    contactTitle:"Let’s find your perfect look.", contactText:"Questions about a style, product or appointment? We would love to help.", footer:"Luxury hair, thoughtfully chosen."
  },
  es: {
    home:"Inicio", shop:"Tienda", about:"Nuestra esencia", services:"El salón", contact:"Contacto",
    eyebrow:"EL ARTE DE UN CABELLO BELLO", title:"Tu belleza.\nTu sello personal.", intro:"Descubre el lujo en pelucas, extensiones y cuidado capilar, seleccionados para que te sientas segura y auténtica.", explore:"Comprar ahora", appointment:"Reservar una consulta",
    note:"Asesoramiento personal · España", collections:"Compra por categoría", collectionsIntro:"Descubre pelucas, extensiones, cuidado capilar y accesorios seleccionados para ti.",
    wigs:"Pelucas de lujo", extensions:"Extensiones", care:"Rituales capilares", accessories:"Detalles finales",
    storyEyebrow:"LA EXPERIENCIA BEULAHAIRS", storyTitle:"La belleza es personal. Nuestra atención también.", story:"En Beulahairs creemos que un cabello extraordinario debe reflejar la personalidad de quien lo lleva. Te ofrecemos una experiencia cercana y cuidada, centrada en la calidad, la confianza y los pequeños detalles.",
    salonEyebrow:"UN MOMENTO PARA TI", salonTitle:"Tu cabello, cuidado con mimo.", salonText:"Desde una consulta personal hasta el peinado y el cuidado capilar, diseñamos cada experiencia pensando en ti.", book:"Reserva tu cita",
    contactTitle:"Vamos a encontrar tu estilo ideal.", contactText:"¿Tienes dudas sobre un estilo, producto o cita? Estaremos encantados de ayudarte.", footer:"Cabello de lujo, elegido con mimo."
  }
};

const categories = [
  { key:"wigs", href:"/shop", image:"https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=85", alt:"Luxury beauty portrait" },
  { key:"extensions", href:"/shop", image:"https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1000&q=85", alt:"Elegant hair and fashion portrait" },
  { key:"care", href:"/shop", image:"https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1000&q=85", alt:"Premium hair care products" },
  { key:"accessories", href:"/shop", image:"https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1000&q=85", alt:"Elegant beauty accessories" }
] as const;

export default function Home() {
  const [language,setLanguage] = useSiteLanguage("es");
  const t = copy[language];
  return <main className="min-h-screen overflow-hidden">
    <div className="announcement-bar">{t.note}</div>
    <header className="site-header">
      <a href="#home" className="brand-mark" aria-label="Beulahairs home">BEULAHAIRS<span>BEAUTY, REFINED</span></a>
      <nav className="main-nav" aria-label="Main navigation">
        <a href="/">{t.home}</a><a href="/shop">{t.shop}</a><a href="/about">{t.about}</a><a href="/services">{t.services}</a><a href="/appointments">{language==="es"?"Citas":"Appointments"}</a><a href="/orders">{language==="es"?"Pedidos":"Track order"}</a><a href="/contact">{t.contact}</a><a href="/admin/login">{language==="es"?"Acceso admin":"Admin login"}</a><a href="/faq">{language==="es"?"Ayuda":"Help"}</a>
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
      <div className="hero-art" aria-hidden="true"><div className="hero-art-halo"></div><div className="hero-art-orbit"></div><div className="hero-art-orb"></div><div className="hero-art-caption">THE BEULAHAIRS EDIT</div></div><span className="hero-index">01 / 04</span>
    </section>
    <section className="trust-strip"><span>01 · QUALITY FIRST</span><span>02 · PERSONAL SERVICE</span><span>03 · MADE TO FEEL LIKE YOU</span></section>
    <section id="shop" className="collection-section section-pad">
      <div className="section-heading"><p className="eyebrow">{t.eyebrow}</p><h2>{t.collections}</h2><p>{t.collectionsIntro}</p></div>
      <div className="collection-grid">{categories.map((item)=><a href={item.href} className="collection-card" key={item.key}><div className="collection-image"><img src={item.image} alt={item.alt} loading="lazy"/><span className="collection-arrow">↗</span></div><div className="collection-caption"><h3>{t[item.key]}</h3><span>EXPLORE</span></div></a>)}</div>
      <div className="center-action"><a className="button-dark" href="/shop">{t.explore}</a></div>
    </section>
    <section className="bundle-editorial"><div className="bundle-editorial-image" role="img" aria-label="Premium human hair bundles" /><div className="bundle-editorial-copy"><p className="eyebrow">{language==="es"?"CALIDAD QUE SE SIENTE":"QUALITY YOU CAN FEEL"}</p><h2>{language==="es"?"Un cabello bonito empieza con una buena elección.":"Beautiful hair begins with a better choice."}</h2><p>{language==="es"?"Seleccionamos cuidadosamente nuestras extensiones de cabello humano por su suavidad, movimiento natural y versatilidad de peinado, para acompañarte en tu día a día y en las ocasiones más especiales.":"We carefully select our human hair bundles for their soft feel, fluid movement and styling versatility — made to complement your everyday look and your most memorable occasions."}</p><a className="text-link" href="/shop">{language==="es"?"EXPLORAR CABELLO HUMANO":"EXPLORE HUMAN HAIR"} <span>↗</span></a></div></section><a className="ready-ribbon" href="/shop"><span>BEULAHAIRS</span><strong>{language==="es"?"¿Lista para un nuevo look?":"Ready for your new look?"}</strong><em>{language==="es"?"HAZ CLIC AQUÍ":"CLICK HERE"} ↗</em></a><section className="newsletter-section"><div className="newsletter-mark">B</div><div className="newsletter-copy"><p className="eyebrow">{language==="es"?"LA CARTA DE BEULAHAIRS":"THE BEULAHAIRS LETTER"}</p><h2>{language==="es"?"Un toque de belleza en tu correo.":"A little beauty in your inbox."}</h2><p>{language==="es"?"Sé la primera en descubrir nuevas colecciones, inspiración capilar y ofertas exclusivas.":"Be the first to know about new collections, hair inspiration and exclusive offers."}</p></div><NewsletterSignup language={language}/></section>    <FeaturedProducts language={language}/>
    <section className="story-section reveal-section" id="about"><div className="story-photo" role="img" aria-label="Beulahairs beauty editorial portrait" /><div className="story-copy"><p className="eyebrow">{t.storyEyebrow}</p><h2>{t.storyTitle}</h2><p>{t.story}</p><a className="text-link" href="/about">{language==="es"?"DESCUBRE NUESTRA HISTORIA":"DISCOVER OUR STORY"} <span>↗</span></a></div></section>
    <section className="salon-section reveal-section" id="salon"><p className="eyebrow">{t.salonEyebrow}</p><h2>{t.salonTitle}</h2><p>{t.salonText}</p><a className="button-dark" href="/appointments">{t.book}</a></section>
    <section className="contact-section reveal-section"><p className="eyebrow">BEULAHAIRS · {language==="es"?"ESTAMOS AQUÍ PARA TI":"HERE FOR YOU"}</p><h2>{t.contactTitle}</h2><p>{t.contactText}</p><a className="button-dark" href="/contact">{language==="es"?"CONTÁCTANOS":"GET IN TOUCH"}</a></section>
    <footer className="site-footer"><a href="#home" className="footer-brand">BEULAHAIRS</a><p>{t.footer}</p><div className="footer-links"><a href="/shop">{t.shop}</a><a href="/about">{t.about}</a><a href="/services">{t.services}</a><a href="/contact">{t.contact}</a><a href="/faq">FAQ</a><a href="/orders">{language==="es"?"Seguimiento de pedido":"Order tracking"}</a></div><small>© {new Date().getFullYear()} Beulahairs. {language==="es"?"Todos los derechos reservados.":"All rights reserved."}</small></footer>
  </main>;
}
