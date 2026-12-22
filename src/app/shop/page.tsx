"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Product = {
  id: string; slug: string; name: string; nameEn: string; nameEs: string;
  description: string; descriptionEn: string; descriptionEs: string;
  category: string; priceEUR: number; priceNGN: number; stock: number;
  imageUrl: string | null; featured: boolean;
};

export default function Shop() {
  const [language,setLanguage]=useState<"en"|"es">("en");
  const [market,setMarket]=useState<"Spain"|"Nigeria">("Spain");
  const [products,setProducts]=useState<Product[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  useEffect(()=>{
    try { const saved=localStorage.getItem("beulahairs_market"); if(saved==="Nigeria") setMarket("Nigeria"); } catch {}
  },[]);

  useEffect(()=>{
    let active=true;
    setLoading(true);
    fetch("/api/products?language="+language,{cache:"no-store"})
      .then(async response=>{
        const data=await response.json();
        if(!response.ok) throw new Error(data.error || "Unable to load products.");
        if(active) setProducts(data.products || []);
      })
      .catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load products.");})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[language]);

  function changeMarket(value:"Spain"|"Nigeria") {
    setMarket(value);
    localStorage.setItem("beulahairs_market",value);
  }

  function addToCart(product:Product) {
    const cart=JSON.parse(localStorage.getItem("beulahairs_cart") || "[]") as Array<Record<string,any>>;
    const existing=cart.find(item=>item.productId===product.id && item.market===market);
    if(existing) existing.quantity=Number(existing.quantity || 1)+1;
    else cart.push({
      id:product.id, productId:product.id, name:product.nameEn, spanish:product.nameEs,
      price:market==="Spain"?product.priceEUR:product.priceNGN,
      currency:market==="Spain"?"EUR":"NGN", market:market,
      priceEUR:product.priceEUR, priceNGN:product.priceNGN,
      image:product.imageUrl || "", quantity:1
    });
    localStorage.setItem("beulahairs_cart",JSON.stringify(cart));
    alert(language==="en"?"Added to your shopping bag.":"Añadido a tu cesta.");
  }

  const labels=language==="en"
    ? {title:"Our Luxury Shop",intro:"Discover beauty, elegance and quality.",add:"ADD TO BAG",empty:"Our collection is being prepared. Please visit again soon.",cart:"Shopping bag",market:"Shopping in"}
    : {title:"Nuestra Tienda",intro:"Descubre belleza, elegancia y calidad.",add:"AÑADIR A LA CESTA",empty:"Estamos preparando nuestra colección. Vuelve pronto.",cart:"Mi cesta",market:"Comprar en"};

  return <main className="min-h-screen bg-[#FAF7F2]">
    <header className="flex flex-wrap items-center justify-between gap-4 bg-[#542536] p-6 text-white">
      <Link href="/" className="text-2xl tracking-widest">BEULAHAIRS</Link>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <button onClick={()=>setLanguage(language==="en"?"es":"en")}>{language==="en"?"ESPAÑOL":"ENGLISH"}</button>
        <label className="flex items-center gap-2"><span>{labels.market}</span><select value={market} onChange={e=>changeMarket(e.target.value as "Spain"|"Nigeria")} className="rounded bg-white px-2 py-1 text-[#542536]"><option value="Spain">Spain · EUR</option><option value="Nigeria">Nigeria · NGN</option></select></label>
        <Link href="/cart">{labels.cart}</Link>
        <Link href="/account">{language==="en"?"Account":"Cuenta"}</Link>
      </div>
    </header>
    <section className="py-16 text-center">
      <p className="text-xs tracking-[5px] text-[#C6A15B]">BEULAHAIRS COLLECTION</p>
      <h1 className="mt-5 font-serif text-5xl text-[#542536]">{labels.title}</h1>
      <p className="mt-5 text-gray-600">{labels.intro}</p>
    </section>
    <section className="px-6 pb-20 md:px-16">
      {loading?<p className="py-12 text-center text-gray-500">Loading collection…</p>:
      error?<p role="alert" className="rounded-lg bg-white p-6 text-center text-red-700">{error}</p>:
      products.length===0?<p className="rounded-xl bg-white p-10 text-center text-gray-600">{labels.empty}</p>:
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {products.map(product=><article key={product.id} className="bg-white shadow-sm">
          {product.imageUrl?<img src={product.imageUrl} alt={product.name} className="h-80 w-full object-cover"/>:<div className="flex h-80 items-center justify-center bg-[#F0E7DE] font-serif text-2xl text-[#542536]">BEULAHAIRS</div>}
          <div className="p-6">
            <p className="text-xs uppercase tracking-widest text-[#C6A15B]">{product.category.replace("-"," ")}</p>
            <h2 className="mt-3 font-serif text-xl">{language==="en"?product.nameEn:product.nameEs}</h2>
            <p className="mt-3 line-clamp-3 text-sm text-gray-600">{language==="en"?product.descriptionEn:product.descriptionEs}</p>
            <p className="mt-4 text-lg text-[#542536]">{market==="Spain"?"€"+product.priceEUR.toFixed(2):"₦"+product.priceNGN.toLocaleString()}</p>
            <p className="mt-1 text-xs text-gray-500">{product.stock>0?(language==="en"?product.stock+" available":product.stock+" disponibles"):(language==="en"?"Out of stock":"Agotado")}</p>
            <button disabled={product.stock<1} onClick={()=>addToCart(product)} className="mt-5 w-full bg-[#542536] py-4 text-xs tracking-widest text-white disabled:cursor-not-allowed disabled:opacity-40">{labels.add}</button>
          </div>
        </article>)}
      </div>}
    </section>
    <footer className="bg-[#542536] p-8 text-center text-white">BEULAHAIRS © 2026</footer>
  </main>;
}
