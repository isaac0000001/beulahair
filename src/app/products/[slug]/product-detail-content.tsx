"use client";

import SiteHeader from "@/components/site-header";
import { useSiteLanguage } from "@/components/use-site-language";
import ProductDetailActions from "./product-detail-actions";

type Product = {
 id:string; slug:string; name_en:string; name_es:string; description_en:string; description_es:string; name_fr:string; description_fr:string; name_de:string; description_de:string; name_it:string; description_it:string; name_pt:string; description_pt:string; name_nl:string; description_nl:string;
 category:string; price_eur:number; stock_quantity:number; image_url:string|null; seo_image_alt:string|null; seo_image_alt_en:string|null; seo_image_alt_es:string|null; seo_image_alt_fr:string|null; seo_image_alt_de:string|null; seo_image_alt_it:string|null; seo_image_alt_pt:string|null; seo_image_alt_nl:string|null;
};

const copy = {
 en:{home:"Home",shop:"Shop",available:"Available · In stock",sold:"Currently out of stock",back:"Back to shop",details:"Product details · English",eyebrow:"BEULAHAIRS · EUROPE",brandTitle:"Beulahairs · Hair and beauty in Europe",brandText:"Discover our selection of wigs, human hair, extensions, hair care and accessories. Shop online in euros and explore our beauty services."},
 es:{home:"Inicio",shop:"Tienda",available:"Disponible · En stock",sold:"Actualmente agotado",back:"Volver a la tienda",details:"Detalles del producto · Español",eyebrow:"BEULAHAIRS · EUROPA",brandTitle:"Beulahairs · Belleza y cabello en Europa",brandText:"Descubre nuestra selección de pelucas, cabello humano, extensiones, cuidado capilar y accesorios. Compra online en euros y consulta nuestros servicios de belleza."},
 fr:{home:"Accueil",shop:"Boutique",available:"Disponible · En stock",sold:"Actuellement indisponible",back:"Retour à la boutique",details:"Détails du produit",eyebrow:"BEULAHAIRS · EUROPE",brandTitle:"Beulahairs · Beauté et cheveux en Europe",brandText:"Découvrez notre sélection de perruques, cheveux naturels, extensions, soins capillaires et accessoires. Achetez en euros et découvrez nos services beauté."},
 de:{home:"Startseite",shop:"Shop",available:"Verfügbar · Auf Lager",sold:"Derzeit nicht verfügbar",back:"Zurück zum Shop",details:"Produktdetails",eyebrow:"BEULAHAIRS · EUROPA",brandTitle:"Beulahairs · Haar und Beauty in Europa",brandText:"Entdecken Sie unsere Auswahl an Perücken, Echthaar, Extensions, Haarpflege und Accessoires. Kaufen Sie online in Euro und entdecken Sie unsere Beauty-Services."},
 it:{home:"Home",shop:"Negozio",available:"Disponibile · In magazzino",sold:"Attualmente esaurito",back:"Torna al negozio",details:"Dettagli del prodotto",eyebrow:"BEULAHAIRS · EUROPA",brandTitle:"Beulahairs · Capelli e bellezza in Europa",brandText:"Scopri la nostra selezione di parrucche, capelli umani, extension, prodotti per la cura dei capelli e accessori. Acquista online in euro e scopri i nostri servizi beauty."},
 pt:{home:"Início",shop:"Loja",available:"Disponível · Em stock",sold:"Esgotado de momento",back:"Voltar à loja",details:"Detalhes do produto",eyebrow:"BEULAHAIRS · EUROPA",brandTitle:"Beulahairs · Cabelo e beleza na Europa",brandText:"Descubra a nossa seleção de perucas, cabelo humano, extensões, cuidados capilares e acessórios. Compre online em euros e conheça os nossos serviços de beleza."},
 nl:{home:"Home",shop:"Winkel",available:"Beschikbaar · Op voorraad",sold:"Momenteel uitverkocht",back:"Terug naar de winkel",details:"Productdetails",eyebrow:"BEULAHAIRS · EUROPA",brandTitle:"Beulahairs · Haar en beauty in Europa",brandText:"Ontdek onze selectie pruiken, mensenhaar, extensions, haarverzorging en accessoires. Shop online in euro's en ontdek onze beautydiensten."}
} as const;
const localeMap={en:"en-IE",es:"es-ES",fr:"fr-FR",de:"de-DE",it:"it-IT",pt:"pt-PT",nl:"nl-NL"} as const;

export default function ProductDetailContent({product,structuredData}:{product:Product;structuredData:string}){
 const [language]=useSiteLanguage("es");
 const t=copy[language];
 const name = language === "es" ? (product.name_es || product.name_en) : language === "fr" ? (product.name_fr || product.name_en) : language === "de" ? (product.name_de || product.name_en) : language === "it" ? (product.name_it || product.name_en) : language === "pt" ? (product.name_pt || product.name_en) : language === "nl" ? (product.name_nl || product.name_en) : product.name_en;
 const description = language === "es" ? (product.description_es || product.description_en) : language === "fr" ? (product.description_fr || product.description_en) : language === "de" ? (product.description_de || product.description_en) : language === "it" ? (product.description_it || product.description_en) : language === "pt" ? (product.description_pt || product.description_en) : language === "nl" ? (product.description_nl || product.description_en) : product.description_en;
 const imageAlt = (language === "en" ? product.seo_image_alt_en : language === "es" ? product.seo_image_alt_es || product.seo_image_alt : language === "fr" ? product.seo_image_alt_fr : language === "de" ? product.seo_image_alt_de : language === "it" ? product.seo_image_alt_it : language === "pt" ? product.seo_image_alt_pt : product.seo_image_alt_nl)?.trim() || name;
 const inStock=Number(product.stock_quantity)>0;
 return <main className="min-h-screen bg-[#faf7f2] text-[#302522]">
  <SiteHeader />
  <nav aria-label={language === "es" ? "Migas de pan" : "Breadcrumb"} className="mx-auto max-w-7xl px-5 pt-8 text-xs text-[#756963] md:px-12">
   <a href="/" className="underline">{t.home}</a><span className="px-2">/</span><a href="/shop" className="underline">{t.shop}</a><span className="px-2">/</span><span aria-current="page">{name}</span>
  </nav>
  <section className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-2 md:px-12 md:py-20">
   <div className="flex min-h-[320px] items-center justify-center overflow-hidden bg-[#eee6df]">
    {product.image_url?<img src={product.image_url} alt={imageAlt} className="max-h-[680px] w-full object-cover"/>:<span className="font-serif text-4xl text-[#512333]">BEULAHAIRS</span>}
   </div>
   <div className="flex flex-col justify-center">
    <p className="text-[10px] uppercase tracking-[.25em] text-[#9b806d]">{t.eyebrow}</p>
    <h1 className="mt-4 font-serif text-4xl text-[#512333] md:text-5xl">{name}</h1>
    <p className="mt-3 text-2xl text-[#512333]">{new Intl.NumberFormat(localeMap[language],{style:"currency",currency:"EUR"}).format(Number(product.price_eur)||0)}</p>
    <p className="mt-6 text-sm leading-7 text-[#756963]">{description}</p>
    {product.description_en&&product.description_es&&product.description_en!==product.description_es&&language!=="es"&&language!=="en"&&<div className="mt-5 border-t border-[#e8ded3] pt-5"><h2 className="text-xs font-semibold uppercase tracking-widest text-[#512333]">{t.details}</h2><p className="mt-2 text-sm leading-7 text-[#756963]">{product.description_en}</p></div>}
    <p className="mt-6 text-xs uppercase tracking-widest text-[#756963]">{inStock?t.available:t.sold}</p>
    <ProductDetailActions product={{id:product.id,slug:product.slug,nameEn:product.name_en,nameEs:product.name_es,nameFR:product.name_fr,nameDE:product.name_de,nameIT:product.name_it,namePT:product.name_pt,nameNL:product.name_nl,priceEUR:Number(product.price_eur),imageUrl:product.image_url,stock:Number(product.stock_quantity)}}/>
    <a href="/shop" className="mt-5 text-xs uppercase tracking-widest text-[#512333] underline underline-offset-4">{t.back}</a>
   </div>
  </section>
  <section className="mx-auto max-w-7xl border-t border-[#e8ded3] px-5 py-10 md:px-12"><h2 className="font-serif text-2xl text-[#512333]">{t.brandTitle}</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-[#756963]">{t.brandText}</p></section>
  <footer className="bg-[#351722] p-8 text-center text-xs tracking-widest text-white">BEULAHAIRS · EUROPE</footer>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:structuredData}}/>
 </main>;
}
