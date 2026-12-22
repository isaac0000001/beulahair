"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type CartProduct = {
  id: string; productId: string; name: string; spanish: string;
  price: number; currency: "EUR"|"NGN"; market: "Spain"|"Nigeria";
  image: string; quantity: number;
};

export default function CartPage() {
  const [cart,setCart]=useState<CartProduct[]>([]);
  const [language,setLanguage]=useState<"en"|"es">("en");
  useEffect(()=>{
    try { setCart(JSON.parse(localStorage.getItem("beulahairs_cart") || "[]")); } catch { setCart([]); }
  },[]);
  function save(next:CartProduct[]) {
    setCart(next);
    localStorage.setItem("beulahairs_cart",JSON.stringify(next));
  }
  function changeQuantity(index:number,delta:number) {
    const next=cart.map((item,i)=>i===index?{...item,quantity:Math.max(1,Math.min(20,item.quantity+delta))}:item);
    save(next);
  }
  function removeProduct(index:number) { save(cart.filter((_,i)=>i!==index)); }
  const total=useMemo(()=>cart.reduce((sum,item)=>sum+item.price*item.quantity,0),[cart]);
  const currency=cart[0]?.currency || "EUR";
  const mixed=cart.some(item=>item.currency!==currency);
  const t=language==="en"
    ? {title:"Your Shopping Bag",empty:"Your shopping bag is empty.",shop:"EXPLORE SHOP",remove:"Remove",total:"Total",checkout:"CONTINUE TO CHECKOUT",mixed:"Your bag contains items from different markets. Please keep one market per order."}
    : {title:"Tu Cesta",empty:"Tu cesta está vacía.",shop:"EXPLORAR TIENDA",remove:"Eliminar",total:"Total",checkout:"CONTINUAR AL PAGO",mixed:"Tu cesta contiene artículos de distintos mercados. Utiliza un solo mercado por pedido."};
  return <main className="min-h-screen bg-[#FAF7F2]">
    <header className="flex justify-between bg-[#542536] p-6 text-white">
      <Link href="/" className="text-2xl tracking-widest">BEULAHAIRS</Link>
      <button onClick={()=>setLanguage(language==="en"?"es":"en")}>{language==="en"?"ESPAÑOL":"ENGLISH"}</button>
    </header>
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="mb-10 font-serif text-4xl text-[#542536]">{t.title}</h1>
      {cart.length===0?<div className="bg-white p-12 text-center"><p className="mb-8 text-gray-500">{t.empty}</p><Link href="/shop" className="inline-block bg-[#542536] px-8 py-4 text-white">{t.shop}</Link></div>:
      <div className="bg-white p-6">
        {cart.map((product,index)=><div key={product.productId+"-"+index} className="flex flex-wrap items-center gap-5 border-b py-6">
          {product.image?<img src={product.image} alt={product.name} className="h-28 w-24 object-cover"/>:<div className="h-28 w-24 bg-[#F0E7DE]"/>}
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-xl text-[#542536]">{language==="en"?product.name:product.spanish}</h2>
            <p className="mt-2 text-sm">{product.currency==="EUR"?"€":"₦"}{product.price.toLocaleString(undefined,{minimumFractionDigits:product.currency==="EUR"?2:0,maximumFractionDigits:2})}</p>
            <div className="mt-3 flex items-center gap-3"><button onClick={()=>changeQuantity(index,-1)} className="rounded border px-3 py-1" aria-label="Decrease quantity">−</button><span>{product.quantity}</span><button onClick={()=>changeQuantity(index,1)} className="rounded border px-3 py-1" aria-label="Increase quantity">+</button></div>
          </div>
          <button onClick={()=>removeProduct(index)} className="text-sm text-red-600">{t.remove}</button>
        </div>)}
        <div className="mt-8 text-right">
          {mixed&&<p className="mb-4 text-left text-sm text-red-700">{t.mixed}</p>}
          <p className="font-serif text-xl text-[#542536]">{t.total}: {currency==="EUR"?"€":"₦"}{total.toLocaleString(undefined,{minimumFractionDigits:currency==="EUR"?2:0,maximumFractionDigits:2})}</p>
          <Link href="/checkout" aria-disabled={mixed} className={"mt-7 inline-block bg-[#542536] px-10 py-4 text-white "+(mixed?"pointer-events-none opacity-40":"")}>{t.checkout}</Link>
        </div>
      </div>}
    </section>
    <footer className="bg-[#542536] p-8 text-center text-white">BEULAHAIRS © 2026</footer>
  </main>;
}
