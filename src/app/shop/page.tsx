"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Product={id:string;slug:string;name:string;nameEn:string;nameEs:string;description:string;descriptionEn:string;descriptionEs:string;category:string;priceEUR:number;stock:number;imageUrl:string|null;featured:boolean};

export default function Shop(){
 const [language,setLanguage]=useState<"en"|"es">("es");
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [added,setAdded]=useState("");
 useEffect(()=>{let active=true;setLoading(true);setError("");fetch("/api/products?language="+language,{cache:"no-store"}).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"Unable to load products.");if(active)setProducts(Array.isArray(data.products)?data.products:[]);}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load products.");}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[language]);
 function addToCart(product:Product){
  try{
   const raw=localStorage.getItem("beulahairs_cart");const parsed=raw?JSON.parse(raw):[];
   const cart=Array.isArray(parsed)?parsed.filter((x)=>x&&typeof x==="object"):[];
   const existing=cart.find((item:any)=>item.productId===product.id);
   if(existing)existing.quantity=Math.min(20,Math.max(1,Number(existing.quantity)||1)+1);
   else cart.push({id:product.id,productId:product.id,name:product.nameEn,spanish:product.nameEs,price:Number(product.priceEUR),currency:"EUR",market:"Spain",priceEUR:Number(product.priceEUR),image:product.imageUrl||"",quantity:1});
   localStorage.setItem("beulahairs_cart",JSON.stringify(cart));setAdded(product.id);window.setTimeout(()=>setAdded(""),1800);
  }catch{setError(language==="es"?"No se ha podido actualizar la cesta.":"Your bag could not be updated.");}
 }
 const t=language==="es"?{title:"La colección Beulahairs",intro:"Belleza, calidad y elegancia en cada detalle.",add:"AÑADIR A LA CESTA",added:"AÑADIDO",empty:"Estamos preparando nuestra colección. Vuelve pronto.",cart:"Cesta",account:"Cuenta",loading:"Cargando colección…",error:"No se pudo cargar la colección."}:{title:"The Beulahairs Collection",intro:"Beauty, quality and elegance in every detail.",add:"ADD TO BAG",added:"ADDED",empty:"Our collection is being prepared. Please visit again soon.",cart:"Bag",account:"Account",loading:"Loading collection…",error:"The collection could not be loaded."};
 return <main className="min-h-screen bg-[#faf7f2] text-[#302522]">
  <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-4 border-b border-[#e9dfd5] bg-[#faf7f2]/95 px-5 py-5 backdrop-blur md:px-12"><Link href="/" className="font-serif text-xl tracking-[.2em] text-[#512333]">BEULAHAIRS</Link><nav className="flex items-center gap-5 text-[10px] uppercase tracking-[.15em]"><Link href="/">{language==="es"?"Inicio":"Home"}</Link><Link href="/account">{t.account}</Link><Link href="/cart">{t.cart}</Link><button onClick={()=>setLanguage(language==="es"?"en":"es")} className="border border-[#cdbdb2] px-3 py-2">{language==="es"?"EN":"ES"}</button></nav></header>
  <section className="px-5 py-16 text-center md:py-24"><p className="text-[9px] tracking-[.3em] text-[#b99a6a]">BEULAHAIRS · SPAIN</p><h1 className="mt-5 font-serif text-4xl text-[#512333] md:text-6xl">{t.title}</h1><p className="mt-5 text-sm text-[#756963]">{t.intro}</p><p className="mt-3 text-xs tracking-widest text-[#9b806d]">PRICES IN EUR · €</p></section>
  <section className="mx-auto max-w-7xl px-5 pb-24 md:px-12">{loading?<p className="py-16 text-center text-[#756963]">{t.loading}</p>:error?<p role="alert" className="bg-white p-8 text-center text-red-700">{error}</p>:products.length===0?<p className="bg-white p-12 text-center text-[#756963]">{t.empty}</p>:<div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{products.map(p=><article key={p.id} className="group"><Link href={"/shop/"+p.slug} className="block overflow-hidden bg-[#eee6df]">{p.imageUrl?<img src={p.imageUrl} alt={language==="es"?p.nameEs:p.nameEn} loading="lazy" className="h-[390px] w-full object-cover transition duration-700 group-hover:scale-[1.035]"/>:<div className="flex h-[390px] items-center justify-center font-serif text-3xl text-[#512333]">BEULAHAIRS</div>}</Link><div className="pt-5"><p className="text-[9px] uppercase tracking-[.2em] text-[#b99a6a]">{p.category.replaceAll("-"," ")}</p><h2 className="mt-2 font-serif text-2xl text-[#512333]">{language==="es"?p.nameEs:p.nameEn}</h2><p className="mt-2 line-clamp-2 text-sm leading-6 text-[#756963]">{language==="es"?p.descriptionEs:p.descriptionEn}</p><div className="mt-4 flex items-center justify-between"><span className="font-serif text-xl text-[#512333]">{new Intl.NumberFormat(language==="es"?"es-ES":"en-IE",{style:"currency",currency:"EUR"}).format(Number(p.priceEUR)||0)}</span><span className="text-[9px] uppercase tracking-widest text-[#8a7770]">{p.stock>0?(language==="es"?"Disponible":"In stock"):(language==="es"?"Agotado":"Sold out")}</span></div><button disabled={p.stock<1} onClick={()=>addToCart(p)} className="mt-5 w-full border border-[#512333] py-4 text-[9px] tracking-[.18em] text-[#512333] transition hover:bg-[#512333] hover:text-white disabled:cursor-not-allowed disabled:opacity-40">{added===p.id?t.added:t.add}</button></div></article>)}</div>}</section>
  <footer className="bg-[#351722] p-8 text-center text-xs tracking-widest text-white">BEULAHAIRS · SPAIN © {new Date().getFullYear()}</footer>
 </main>;
}
