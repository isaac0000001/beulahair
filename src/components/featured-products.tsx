"use client";

import { useEffect,useState } from "react";
import type { SiteLocale } from "@/components/use-site-language";

type Product={id:string;slug:string;name:string;nameEn:string;nameEs:string;priceEUR:number;imageUrl:string|null;stock:number;featured:boolean};
export default function FeaturedProducts({language}:{language:SiteLocale}) {
  const [products,setProducts]=useState<Product[]>([]);
  useEffect(()=>{let active=true;fetch("/api/products?language="+language,{cache:"no-store"}).then(r=>r.json()).then(data=>{if(active&&Array.isArray(data.products))setProducts(data.products.filter((p:Product)=>p.featured&&p.stock>0).slice(0,4));}).catch(()=>{});return()=>{active=false;};},[language]);
  function addToBag(p:Product){
    try{const raw=localStorage.getItem("beulahairs_cart");const parsed=raw?JSON.parse(raw):[];const cart=Array.isArray(parsed)?parsed:[];const existing=cart.find((x:any)=>x.productId===p.id);if(existing)existing.quantity=Math.min(20,Math.max(1,Number(existing.quantity)||1)+1);else cart.push({id:p.id,productId:p.id,name:p.nameEn,spanish:p.nameEs,price:Number(p.priceEUR),currency:"EUR",market:"Spain",priceEUR:Number(p.priceEUR),image:p.imageUrl||"",quantity:1});localStorage.setItem("beulahairs_cart",JSON.stringify(cart));window.dispatchEvent(new Event("beulahairs-cart-change"));}catch{}
  }
  const text:Record<SiteLocale,{eyebrow:string;title:string;intro:string;tag:string;add:string;view:string}> = {
    en:{eyebrow:"CURATED FAVOURITES",title:"Featured products",intro:"Discover a considered edit of our most-loved pieces.",tag:"THE EDIT",add:"ADD TO BAG",view:"VIEW ALL PRODUCTS"},
    es:{eyebrow:"FAVORITOS SELECCIONADOS",title:"Productos destacados",intro:"Descubre nuestros favoritos seleccionados con mimo.",tag:"SELECCIÓN",add:"AÑADIR A LA CESTA",view:"VER TODA LA COLECCIÓN"},
    fr:{eyebrow:"NOS COUPS DE CŒUR",title:"Produits vedettes",intro:"Découvrez notre sélection de pièces préférées.",tag:"LA SÉLECTION",add:"AJOUTER AU PANIER",view:"VOIR TOUS LES PRODUITS"},
    de:{eyebrow:"UNSERE FAVORITEN",title:"Ausgewählte Produkte",intro:"Entdecken Sie unsere sorgfältig ausgewählten Favoriten.",tag:"AUSWAHL",add:"IN DEN WARENKORB",view:"ALLE PRODUKTE ANSEHEN"},
    it:{eyebrow:"I NOSTRI PREFERITI",title:"Prodotti in evidenza",intro:"Scopri una selezione curata dei nostri prodotti preferiti.",tag:"SELEZIONE",add:"AGGIUNGI AL CARRELLO",view:"VEDI TUTTI I PRODOTTI"},
    pt:{eyebrow:"OS NOSSOS FAVORITOS",title:"Produtos em destaque",intro:"Descubra uma seleção cuidada dos nossos favoritos.",tag:"SELEÇÃO",add:"ADICIONAR AO CARRINHO",view:"VER TODOS OS PRODUTOS"},
    nl:{eyebrow:"ONZE FAVORIETEN",title:"Uitgelichte producten",intro:"Ontdek een zorgvuldig samengestelde selectie favorieten.",tag:"SELECTIE",add:"IN WINKELWAGEN",view:"BEKIJK ALLE PRODUCTEN"}
  };
  if(!products.length)return null;
  const t=text[language];
  return <section className="featured-section section-pad"><div className="section-heading"><p className="eyebrow">{t.eyebrow}</p><h2>{t.title}</h2><p>{t.intro}</p></div>
    <div className="featured-grid">{products.map(p=><article className="featured-card" key={p.id}><a className="featured-photo" href={"/products/"+p.slug}>{p.imageUrl?<img src={p.imageUrl} alt={p.name} loading="lazy"/>:<span>BEULAHAIRS</span>}<span className="featured-tag">{t.tag}</span></a><div className="featured-details"><h3>{p.name}</h3><p>{new Intl.NumberFormat(language,{style:"currency",currency:"EUR"}).format(Number(p.priceEUR)||0)}</p><button onClick={()=>addToBag(p)}>{t.add} ＋</button></div></article>)}</div>
    <div className="center-action"><a className="button-dark" href="/shop">{t.view}</a></div>
  </section>;
}
