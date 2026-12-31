"use client";

import { useEffect,useState } from "react";

import type { SiteLanguage } from "@/components/use-site-language";

type Product={id:string;slug:string;nameEn:string;nameEs:string;priceEUR:number;imageUrl:string|null;stock:number;featured:boolean};

export default function FeaturedProducts({language}:{language:SiteLanguage}) {
  const [products,setProducts]=useState<Product[]>([]);
  useEffect(()=>{let active=true;fetch("/api/products?language="+language,{cache:"no-store"}).then(r=>r.json()).then(data=>{if(active&&Array.isArray(data.products))setProducts(data.products.filter((p:Product)=>p.featured&&p.stock>0).slice(0,4));}).catch(()=>{});return()=>{active=false;};},[language]);
  function addToBag(p:Product){
    try{const raw=localStorage.getItem("beulahairs_cart");const parsed=raw?JSON.parse(raw):[];const cart=Array.isArray(parsed)?parsed:[];const existing=cart.find((x:any)=>x.productId===p.id);if(existing)existing.quantity=Math.min(20,Math.max(1,Number(existing.quantity)||1)+1);else cart.push({id:p.id,productId:p.id,name:p.nameEn,spanish:p.nameEs,price:Number(p.priceEUR),currency:"EUR",market:"Spain",priceEUR:Number(p.priceEUR),image:p.imageUrl||"",quantity:1});localStorage.setItem("beulahairs_cart",JSON.stringify(cart));window.dispatchEvent(new Event("beulahairs-cart-change"));}catch{}
  }
  if(!products.length)return null;
  return <section className="featured-section section-pad">
    <div className="section-heading"><p className="eyebrow">{language==="es"?"FAVORITOS SELECCIONADOS":"CURATED FAVOURITES"}</p><h2>{language==="es"?"Productos destacados":"Featured products"}</h2><p>{language==="es"?"Descubre nuestros favoritos seleccionados con mimo.":"Discover a considered edit of our most-loved pieces."}</p></div>
    <div className="featured-grid">{products.map(p=><article className="featured-card" key={p.id}><a className="featured-photo" href={"/shop#"+p.slug}>{p.imageUrl?<img src={p.imageUrl} alt={language==="es"?p.nameEs:p.nameEn} loading="lazy"/>:<span>BEULAHAIRS</span>}<span className="featured-tag">{language==="es"?"SELECCIÓN":"THE EDIT"}</span></a><div className="featured-details"><h3>{language==="es"?p.nameEs:p.nameEn}</h3><p>{new Intl.NumberFormat(language==="es"?"es-ES":"en-IE",{style:"currency",currency:"EUR"}).format(Number(p.priceEUR)||0)}</p><button onClick={()=>addToBag(p)}>{language==="es"?"AÑADIR A LA CESTA":"ADD TO BAG"} ＋</button></div></article>)}</div>
    <div className="center-action"><a className="button-dark" href="/shop">{language==="es"?"VER TODA LA COLECCIÓN":"VIEW ALL PRODUCTS"}</a></div>
  </section>;
}
