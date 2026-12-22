"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type CartItem={productId:string;name:string;spanish:string;price:number;priceEUR:number;priceNGN:number;currency:string;market:string;quantity:number;};
type Form={name:string;email:string;phone:string;country:"Spain"|"Nigeria";city:string;address:string;notes:string;};

export default function CheckoutPage() {
  const [language,setLanguage]=useState<"en"|"es">("en");
  const [cart,setCart]=useState<CartItem[]>([]);
  const [form,setForm]=useState<Form>({name:"",email:"",phone:"",country:"Spain",city:"",address:"",notes:""});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [orderNumber,setOrderNumber]=useState("");
  useEffect(()=>{
    try {
      setCart(JSON.parse(localStorage.getItem("beulahairs_cart")||"[]"));
      const market=localStorage.getItem("beulahairs_market");
      if(market==="Nigeria") setForm(current=>({...current,country:"Nigeria"}));
    } catch { setCart([]); }
  },[]);
  const total=useMemo(()=>cart.reduce((sum,item)=>sum+(form.country==="Spain"?Number(item.priceEUR):Number(item.priceNGN))*item.quantity,0),[cart,form.country]);
  const currency=form.country==="Spain"?"EUR":"NGN";
  const t=language==="en"
    ? {title:"Complete Your Order",name:"Full Name",email:"Email Address",phone:"Phone Number",country:"Country",city:"City",address:"Delivery Address",notes:"Additional Information",submit:"SUBMIT ORDER",success:"Your order has been submitted!",message:"We will contact you to arrange payment and delivery. No online payment has been taken.",back:"Return to Shop",empty:"Your shopping bag is empty.",market:"Your prices will be calculated for the selected country."}
    : {title:"Completa tu Pedido",name:"Nombre Completo",email:"Correo Electrónico",phone:"Número de Teléfono",country:"País",city:"Ciudad",address:"Dirección de Entrega",notes:"Información Adicional",submit:"ENVIAR PEDIDO",success:"¡Tu pedido ha sido enviado!",message:"Nos pondremos en contacto contigo para organizar el pago y la entrega. No se ha realizado ningún pago en línea.",back:"Volver a la Tienda",empty:"Tu cesta está vacía.",market:"Los precios se calcularán según el país seleccionado."};

  async function submitOrder(event:FormEvent) {
    event.preventDefault();
    setError("");
    if(!cart.length){setError(t.empty);return;}
    setBusy(true);
    try {
      const response=await fetch("/api/orders",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...form,items:cart.map(item=>({productId:item.productId,quantity:item.quantity}))})
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Unable to place order.");
      setOrderNumber(data.order.order_number);
      localStorage.removeItem("beulahairs_cart");
      setCart([]);
    } catch(e) {
      setError(e instanceof Error?e.message:"Unable to place order.");
    } finally {setBusy(false);}
  }

  return <main className="min-h-screen bg-[#FAF7F2]">
    <header className="flex justify-between bg-[#542536] p-6 text-white">
      <Link href="/" className="text-2xl tracking-widest">BEULAHAIRS</Link>
      <button onClick={()=>setLanguage(language==="en"?"es":"en")}>{language==="en"?"ESPAÑOL":"ENGLISH"}</button>
    </header>
    <section className="mx-auto max-w-3xl px-6 py-16">
      {orderNumber?<div className="bg-white p-10 text-center shadow-sm">
        <h1 className="font-serif text-3xl text-[#542536]">{t.success}</h1>
        <p className="mt-5 text-lg font-semibold">{orderNumber}</p>
        <p className="mt-5 text-gray-600">{t.message}</p>
        <Link href="/shop" className="mt-8 inline-block bg-[#542536] px-8 py-4 text-white">{t.back}</Link>
      </div>:<div className="bg-white p-8 shadow-sm md:p-12">
        <h1 className="mb-8 font-serif text-4xl text-[#542536]">{t.title}</h1>
        {cart.length===0?<p className="text-gray-600">{t.empty} <Link href="/shop" className="underline">Shop</Link></p>:<>
        <p className="mb-6 text-sm text-gray-500">{t.market}</p>
        <form onSubmit={submitOrder} className="space-y-5">
          <div><label className="mb-2 block text-sm">{t.name}</label><input required minLength={2} maxLength={160} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="w-full border p-4"/></div>
          <div><label className="mb-2 block text-sm">{t.email}</label><input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="w-full border p-4"/></div>
          <div><label className="mb-2 block text-sm">{t.phone}</label><input required type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="w-full border p-4"/></div>
          <div><label className="mb-2 block text-sm">{t.country}</label><select value={form.country} onChange={e=>setForm({...form,country:e.target.value as "Spain"|"Nigeria"})} className="w-full border bg-white p-4"><option value="Spain">Spain</option><option value="Nigeria">Nigeria</option></select></div>
          <div><label className="mb-2 block text-sm">{t.city}</label><input required value={form.city} onChange={e=>setForm({...form,city:e.target.value})} className="w-full border p-4"/></div>
          <div><label className="mb-2 block text-sm">{t.address}</label><textarea required rows={3} value={form.address} onChange={e=>setForm({...form,address:e.target.value})} className="w-full border p-4"/></div>
          <div><label className="mb-2 block text-sm">{t.notes}</label><textarea rows={3} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} className="w-full border p-4"/></div>
          <div className="bg-[#FAF7F2] p-5"><p className="font-serif text-lg text-[#542536]">Order total: {currency==="EUR"?"€":"₦"}{total.toLocaleString(undefined,{minimumFractionDigits:currency==="EUR"?2:0,maximumFractionDigits:2})}</p><p className="mt-2 text-sm text-gray-600">No online payment is required. Payment will be arranged directly with Beulahairs.</p></div>
          {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="w-full bg-[#542536] py-5 text-white tracking-widest disabled:opacity-60">{busy?"SUBMITTING…":t.submit}</button>
        </form></>}
      </div>}
    </section>
    <footer className="bg-[#542536] p-8 text-center text-white">BEULAHAIRS © 2026</footer>
  </main>;
}
