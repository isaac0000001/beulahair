"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import { useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";

type Product={id:string;slug:string;name:string;nameEn:string;nameEs:string;description:string;descriptionEn:string;descriptionEs:string;category:string;priceEUR:number;stock:number;imageUrl:string|null;featured:boolean};

export default function Shop(){
 const [language,setLanguage]=useSiteLanguage("es");
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true);
 const [loadingMore,setLoadingMore]=useState(false);
 const [hasMore,setHasMore]=useState(false);
 const [error,setError]=useState("");
 const [added,setAdded]=useState("");
 const [quantities,setQuantities]=useState<Record<string,number>>({});
 const [search,setSearch]=useState("");
 const [category,setCategory]=useState("all");
 const [sort,setSort]=useState("featured");
 const [inStock,setInStock]=useState(false);
 useEffect(()=>{let active=true;const timer=window.setTimeout(()=>{setLoading(true);setError("");const params=new URLSearchParams({language,offset:"0",q:search,category,sort,inStock:String(inStock)});fetch("/api/products?"+params.toString()).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"Unable to load products.");if(active){setProducts(Array.isArray(data.products)?data.products:[]);setHasMore(Boolean(data.hasMore));}}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load products.");}).finally(()=>{if(active)setLoading(false);});},search?220:0);return()=>{active=false;window.clearTimeout(timer);};},[language,search,category,sort,inStock]);
 async function loadMore(){if(loadingMore||!hasMore)return;setLoadingMore(true);try{const params=new URLSearchParams({language,offset:String(products.length),q:search,category,sort,inStock:String(inStock)});const r=await fetch("/api/products?"+params.toString());const data=await r.json();if(!r.ok)throw new Error(data.error||"Unable to load more products.");setProducts(current=>[...current,...(Array.isArray(data.products)?data.products:[])]);setHasMore(Boolean(data.hasMore));}catch(e){setError(e instanceof Error?e.message:"Unable to load more products.");}finally{setLoadingMore(false);}}
 function setQuantity(product:Product,next:number){
  const max=Math.max(1,Math.min(20,Number(product.stock)||1));
  setQuantities(current=>({...current,[product.id]:Math.max(1,Math.min(max,Math.floor(next)||1))}));
 }
 function addToCart(product:Product){
  try{
   const amount=Math.max(1,Math.min(20,Math.min(Number(product.stock)||1,quantities[product.id]||1)));
   const raw=localStorage.getItem("beulahairs_cart");const parsed=raw?JSON.parse(raw):[];
   const cart=Array.isArray(parsed)?parsed.filter((x)=>x&&typeof x==="object"):[];
   const existing=cart.find((item:any)=>item.productId===product.id);
   if(existing)existing.quantity=Math.min(Math.max(1,Number(product.stock)||1),20,Math.max(1,Number(existing.quantity)||1)+amount);
   else cart.push({id:product.id,productId:product.id,name:product.nameEn,spanish:product.nameEs,price:Number(product.priceEUR),currency:"EUR",market:"Spain",priceEUR:Number(product.priceEUR),image:product.imageUrl||"",quantity:amount});
   localStorage.setItem("beulahairs_cart",JSON.stringify(cart));
   window.dispatchEvent(new Event("beulahairs-cart-change"));
   setAdded(product.id);window.setTimeout(()=>setAdded(""),1800);
  }catch{setError(language==="es"?"No se ha podido actualizar la cesta.":"Your cart could not be updated.");}
 }
 const t=language==="es"?{title:"Tienda Beulahairs",intro:"Descubre y compra belleza, calidad y elegancia en cada detalle.",add:"AÑADIR A LA CESTA",added:"AÑADIDO A LA CESTA",empty:"Estamos preparando nuestra tienda. Vuelve pronto.",cart:"Ver cesta",account:"Cuenta",loading:"Cargando productos…",error:"No se pudieron cargar los productos.",quantity:"Cantidad",inStock:"Disponible",sold:"Agotado"}:{title:"Shop Beulahairs",intro:"Beauty, quality and elegance in every detail.",add:"ADD TO CART",added:"ADDED TO CART",empty:"Our store is being prepared. Please visit again soon.",cart:"View cart",account:"Account",loading:"Loading products…",error:"Products could not be loaded.",quantity:"Quantity",inStock:"In stock",sold:"Sold out"};
 return <main className="min-h-screen bg-[#faf7f2] text-[#302522]">
  <SiteHeader />
  <section className="px-5 py-16 text-center md:py-24"><p className="text-[9px] tracking-[.3em] text-[#b99a6a]">BEULAHAIRS · SPAIN</p><h1 className="mt-5 font-serif text-4xl text-[#512333] md:text-6xl">{t.title}</h1><p className="mt-5 text-sm text-[#756963]">{t.intro}</p><p className="mt-3 text-xs tracking-widest text-[#9b806d]">PRICES IN EUR · €</p></section>
  <section className="mx-auto max-w-7xl px-5 pb-8 md:px-12">
   <div className="grid gap-3 rounded-xl border border-[#e8ded3] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
    <label className="text-xs text-[#756963]">{language==="es"?"Buscar productos":"Search products"}<input value={search} onChange={e=>setSearch(e.target.value)} placeholder={language==="es"?"Buscar…":"Search…"} className="mt-2 w-full border border-[#d9cec4] bg-[#fffdfa] px-3 py-3 text-sm outline-none focus:border-[#527b35]"/></label>
    <label className="text-xs text-[#756963]">{language==="es"?"Categoría":"Category"}<select value={category} onChange={e=>setCategory(e.target.value)} className="mt-2 w-full border border-[#d9cec4] bg-[#fffdfa] px-3 py-3 text-sm"><option value="all">{language==="es"?"Todas las categorías":"All categories"}</option><option value="wigs">Wigs</option><option value="human-hair">Human hair</option><option value="extensions">Extensions</option><option value="hair-care">Hair care</option><option value="accessories">Accessories</option></select></label>
    <label className="text-xs text-[#756963]">{language==="es"?"Ordenar por":"Sort by"}<select value={sort} onChange={e=>setSort(e.target.value)} className="mt-2 w-full border border-[#d9cec4] bg-[#fffdfa] px-3 py-3 text-sm"><option value="featured">{language==="es"?"Destacados":"Featured"}</option><option value="newest">{language==="es"?"Más recientes":"Newest"}</option><option value="price-asc">{language==="es"?"Precio: menor a mayor":"Price: low to high"}</option><option value="price-desc">{language==="es"?"Precio: mayor a menor":"Price: high to low"}</option><option value="name">{language==="es"?"Nombre":"Name"}</option></select></label>
    <label className="flex items-end gap-2 pb-3 text-xs text-[#756963]"><input type="checkbox" checked={inStock} onChange={e=>setInStock(e.target.checked)} className="h-4 w-4 accent-[#527b35]"/>{language==="es"?"Solo disponibles":"In-stock only"}</label>
   </div>
  </section>
  <section className="mx-auto max-w-7xl px-5 pb-24 md:px-12">
   {loading&&products.length===0?<p className="py-16 text-center text-[#756963]">{t.loading}</p>:error&&products.length===0?<p role="alert" className="bg-white p-8 text-center text-red-700">{error}</p>:products.length===0?<p className="bg-white p-12 text-center text-[#756963]">{t.empty}</p>:(
    <>
     <div className="mb-4 flex min-h-5 items-center justify-end text-xs text-[#756963]" aria-live="polite">{loading?t.loading:error}</div>
     <div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p,index)=>{const quantity=quantities[p.id]||1;return <article key={p.id} className="group shop-product-card">
       <Link href={"/products/"+encodeURIComponent(p.slug)} className="block overflow-hidden bg-[#eee6df]" aria-label={language==="es"?"Ver "+p.nameEs:"View "+p.nameEn}>{p.imageUrl?<img src={p.imageUrl} alt={language==="es"?p.nameEs:p.nameEn} loading={index<2?"eager":"lazy"} decoding="async" fetchPriority={index<2?"high":"auto"} className="h-[390px] w-full object-cover transition duration-700 group-hover:scale-[1.035]"/>:<div className="flex h-[390px] items-center justify-center font-serif text-3xl text-[#512333]">BEULAHAIRS</div>}</Link>
       <div className="pt-5">
        <p className="text-[9px] uppercase tracking-[.2em] text-[#b99a6a]">{p.category.replaceAll("-"," ")}</p>
        <h2 className="mt-2 font-serif text-2xl text-[#512333]"><Link href={"/products/"+encodeURIComponent(p.slug)} className="hover:underline">{language==="es"?p.nameEs:p.nameEn}</Link></h2>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#756963]">{language==="es"?p.descriptionEs:p.descriptionEn}</p>
        <div className="mt-4 flex items-center justify-between"><span className="font-serif text-xl text-[#512333]">{new Intl.NumberFormat(language==="es"?"es-ES":"en-IE",{style:"currency",currency:"EUR"}).format(Number(p.priceEUR)||0)}</span><span className="text-[9px] uppercase tracking-widest text-[#8a7770]">{p.stock>0?(language==="es"?"Disponible":"In stock"):(language==="es"?"Agotado":"Sold out")}</span></div>
        <div className="mt-5 flex items-center justify-between gap-4"><span className="text-xs text-[#756963]">{t.quantity}</span><div className="flex items-center border border-[#d9cec4] bg-white"><button type="button" disabled={p.stock<1||quantity<=1} onClick={()=>setQuantity(p,quantity-1)} aria-label="Decrease quantity" className="px-4 py-2 text-lg disabled:opacity-30">−</button><span className="min-w-9 text-center text-sm tabular-nums">{quantity}</span><button type="button" disabled={p.stock<1||quantity>=Math.min(20,p.stock)} onClick={()=>setQuantity(p,quantity+1)} aria-label="Increase quantity" className="px-4 py-2 text-lg disabled:opacity-30">+</button></div></div>
        <button disabled={p.stock<1} onClick={()=>addToCart(p)} className="mt-4 w-full border border-[#512333] py-4 text-[9px] tracking-[.18em] text-[#512333] transition hover:bg-[#512333] hover:text-white disabled:cursor-not-allowed disabled:opacity-40">{added===p.id?t.added:t.add}</button>
       </div>
      </article>})}
     </div>
     {hasMore&&<div className="mt-14 text-center"><button type="button" onClick={loadMore} disabled={loadingMore} className="border border-[#527b35] px-9 py-4 text-xs tracking-[.18em] text-[#314a25] transition hover:bg-[#e5f2d5] disabled:opacity-60">{loadingMore?(language==="es"?"CARGANDO…":"LOADING…"):(language==="es"?"VER MÁS PRODUCTOS":"LOAD MORE PRODUCTS")}</button></div>}
    </>
   )}
  </section>
  <footer className="bg-[#351722] p-8 text-center text-xs tracking-widest text-white">BEULAHAIRS · SPAIN © {new Date().getFullYear()}</footer>
  <Link href="/cart" className="fixed bottom-5 right-5 z-[60] flex items-center gap-3 rounded-full bg-[#512333] px-6 py-4 text-xs font-semibold tracking-widest text-white shadow-2xl">{t.cart}<span aria-hidden="true">→</span></Link>
 </main>;
}
