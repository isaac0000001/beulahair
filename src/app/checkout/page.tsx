"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";

type CartItem = { productId: string; name: string; spanish: string; price: number; priceEUR?: number; quantity: number };
type Form = { name: string; email: string; phone: string; city: string; address: string; postalCode: string; countryCode: string; notes: string };
type Quote = { provider: string; service: string; amount: number; currency: string; deliveryDate?: string; validUntil: string };
const WHATSAPP_NUMBER = "34688259800";
const COUNTRIES = [
  ["ES","Spain","España"],["AT","Austria","Austria"],["BE","Belgium","Bélgica"],["BG","Bulgaria","Bulgaria"],
  ["CY","Cyprus","Chipre"],["CZ","Czechia","Chequia"],["DE","Germany","Alemania"],["DK","Denmark","Dinamarca"],
  ["EE","Estonia","Estonia"],["FI","Finland","Finlandia"],["FR","France","Francia"],["GR","Greece","Grecia"],
  ["HR","Croatia","Croacia"],["HU","Hungary","Hungría"],["IE","Ireland","Irlanda"],["IT","Italy","Italia"],
  ["LT","Lithuania","Lituania"],["LU","Luxembourg","Luxemburgo"],["LV","Latvia","Letonia"],["MT","Malta","Malta"],
  ["NL","Netherlands","Países Bajos"],["PL","Poland","Polonia"],["PT","Portugal","Portugal"],["RO","Romania","Rumanía"],
  ["SE","Sweden","Suecia"],["SI","Slovenia","Eslovenia"],["SK","Slovakia","Eslovaquia"],["GB","United Kingdom","Reino Unido"],
  ["AD","Andorra","Andorra"],["AL","Albania","Albania"],["AM","Armenia","Armenia"],["AZ","Azerbaijan","Azerbaiyán"],
  ["BA","Bosnia and Herzegovina","Bosnia y Herzegovina"],["BY","Belarus","Bielorrusia"],["CH","Switzerland","Suiza"],
  ["GE","Georgia","Georgia"],["IS","Iceland","Islandia"],["LI","Liechtenstein","Liechtenstein"],["MC","Monaco","Mónaco"],
  ["MD","Moldova","Moldavia"],["ME","Montenegro","Montenegro"],["MK","North Macedonia","Macedonia del Norte"],
  ["NO","Norway","Noruega"],["RS","Serbia","Serbia"],["RU","Russia","Rusia"],["SM","San Marino","San Marino"],
  ["TR","Türkiye","Turquía"],["UA","Ukraine","Ucrania"],["VA","Vatican City","Ciudad del Vaticano"],["XK","Kosovo","Kosovo"],
] as const;

export default function CheckoutPage() {
  const [language] = useSiteLanguage("es");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [form, setForm] = useState<Form>({ name:"", email:"", phone:"", city:"", address:"", postalCode:"", countryCode:"ES", notes:"" });
  const [busy, setBusy] = useState(false);
  const [quoting, setQuoting] = useState(false);
  const [error, setError] = useState("");
  const [quoteMessage, setQuoteMessage] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [orderNumber, setOrderNumber] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("beulahairs_cart");
      const items = raw ? JSON.parse(raw) : [];
      setCart(Array.isArray(items) ? items.filter((x) => x && typeof x.productId === "string").map((x) => ({
        ...x, price: Number(x.priceEUR ?? x.price) || 0, quantity: Math.max(1, Math.min(20, Number(x.quantity) || 1)),
      })) : []);
    } catch { setCart([]); }
  }, []);

  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
  const es = language === "es";
  const currency = (value: number) => new Intl.NumberFormat(es ? "es-ES" : "en-IE", { style:"currency", currency:"EUR" }).format(value);
  const countryName = COUNTRIES.find(([code]) => code === form.countryCode)?.[es ? 2 : 1] || form.countryCode;
  const t = es ? {
    title:"Finalizar pedido", name:"Nombre completo", email:"Correo electrónico", phone:"Teléfono",
    city:"Ciudad", address:"Dirección de entrega", postal:"Código postal", country:"País de entrega",
    notes:"Información adicional", submit:"REALIZAR PEDIDO POR WHATSAPP", quote:"CALCULAR ENVÍO",
    quotePending:"El coste de envío se confirmará por WhatsApp antes del pago.",
    payment:"No se realizará ningún cargo en línea. Nuestro equipo te enviará las instrucciones de pago por WhatsApp.",
    success:"¡Hemos recibido tu pedido!", back:"Volver a la tienda", empty:"Tu cesta está vacía.",
  } : {
    title:"Complete your order", name:"Full name", email:"Email address", phone:"Phone number",
    city:"City", address:"Delivery address", postal:"Postcode", country:"Delivery country",
    notes:"Additional information", submit:"PLACE ORDER VIA WHATSAPP", quote:"GET DELIVERY QUOTE",
    quotePending:"The delivery cost will be confirmed on WhatsApp before payment.",
    payment:"No online payment will be taken. Our team will send your payment instructions through WhatsApp.",
    success:"Your order has been received!", back:"Return to shop", empty:"Your shopping bag is empty.",
  };

  async function requestQuote() {
    setError(""); setQuoteMessage(""); setQuote(null); setQuoting(true);
    try {
      const response = await fetch("/api/shipping/quote", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ countryCode:form.countryCode, postalCode:form.postalCode, city:form.city,
          items:cart.map((item)=>({productId:item.productId,quantity:item.quantity})) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Delivery quotation is unavailable.");
      setQuote(data.quote);
    } catch (e) {
      setQuoteMessage(e instanceof Error ? e.message : "Delivery quotation is unavailable.");
    } finally { setQuoting(false); }
  }

  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!cart.length) { setError(t.empty); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ name:form.name, email:form.email, phone:form.phone, city:form.city,
          address:form.address, postalCode:form.postalCode, countryCode:form.countryCode, notes:form.notes,
          items:cart.map((item)=>({productId:item.productId,quantity:item.quantity})) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to place order.");
      const order = data.order;
      const number = String(order.order_number);
      const savedItems = Array.isArray(data.items) ? data.items : [];
      const itemLines = savedItems.map((item: { product_name: string; quantity: number; line_total: number | string }) =>
        `• ${item.product_name} × ${item.quantity} — ${currency(Number(item.line_total))}`).join("\n");
      const hasQuote = order.shipping_status === "quoted";
      const message = [
        es ? "Hola Beulahairs, he realizado un pedido y necesito instrucciones para completar el pago." : "Hello Beulahairs, I have placed an order and need instructions to complete payment.",
        `Order: ${number}`, `Name: ${form.name}`, `Email: ${form.email}`, `Phone: ${form.phone}`,
        `Delivery: ${form.address}, ${form.city}, ${form.postalCode}, ${countryName}`,
        `Items:\n${itemLines}`, `Products subtotal: ${currency(Number(order.subtotal))}`,
        hasQuote ? `${order.shipping_provider || "Carrier"} delivery (${order.shipping_service || "Standard"}): ${currency(Number(order.shipping_amount))}` : "Delivery charge: carrier quote pending; please confirm shipping cost before payment.",
        `Order total: ${currency(Number(order.total))}`,
        form.notes ? `Notes: ${form.notes}` : "",
        es ? "Por favor, enviadme las instrucciones de pago y confirmad el envío." : "Please send payment instructions and confirm delivery.",
      ].filter(Boolean).join("\n");
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
      localStorage.removeItem("beulahairs_cart"); setCart([]); setOrderNumber(number); setWhatsappUrl(url);
      window.location.assign(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to place order.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#faf7f2]">
    <SiteHeader />
    <section className="mx-auto max-w-3xl px-5 py-16">
      {orderNumber ? <div className="bg-white p-10 text-center shadow-sm">
        <p className="text-[9px] tracking-[.25em] text-[#b99a6a]">BEULAHAIRS · EUROPE</p>
        <h1 className="mt-5 font-serif text-3xl text-[#512333]">{t.success}</h1>
        <p className="mt-5 text-lg font-semibold">{orderNumber}</p>
        <a href={whatsappUrl} className="mt-6 inline-block w-full bg-[#527b35] px-8 py-4 text-xs tracking-widest text-white">CONTINUE TO WHATSAPP · +34 688 25 98 00</a>
        <Link href="/shop" className="mt-8 inline-block bg-[#512333] px-8 py-4 text-xs tracking-widest text-white">{t.back}</Link>
      </div> : <div className="bg-white p-7 shadow-sm md:p-12">
        <p className="text-[9px] tracking-[.25em] text-[#b99a6a]">ORDER REQUEST · EUROPE</p>
        <h1 className="mb-8 mt-4 font-serif text-4xl text-[#512333]">{t.title}</h1>
        {!cart.length ? <p className="text-[#756963]">{t.empty} <Link href="/shop" className="underline">{t.back}</Link></p> : <form onSubmit={submit} className="space-y-5">
          <div><label className="mb-2 block text-xs">{t.name}</label><input required minLength={2} maxLength={160} autoComplete="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div><label className="mb-2 block text-xs">{t.email}</label><input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div><label className="mb-2 block text-xs">{t.phone}</label><input required type="tel" maxLength={40} autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div><label className="mb-2 block text-xs">{t.country}</label><select required value={form.countryCode} onChange={e=>{setForm({...form,countryCode:e.target.value});setQuote(null);setQuoteMessage("");}} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4">{COUNTRIES.map(([code,en,esName])=><option key={code} value={code}>{es?esName:en}</option>)}</select></div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div><label className="mb-2 block text-xs">{t.city}</label><input required maxLength={120} autoComplete="address-level2" value={form.city} onChange={e=>{setForm({...form,city:e.target.value});setQuote(null);}} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
            <div><label className="mb-2 block text-xs">{t.postal}</label><input required maxLength={24} autoComplete="postal-code" value={form.postalCode} onChange={e=>{setForm({...form,postalCode:e.target.value});setQuote(null);}} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          </div>
          <div><label className="mb-2 block text-xs">{t.address}</label><textarea required minLength={5} maxLength={500} autoComplete="street-address" rows={3} value={form.address} onChange={e=>setForm({...form,address:e.target.value})} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div><label className="mb-2 block text-xs">{t.notes}</label><textarea maxLength={2000} rows={3} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div className="bg-[#f7f1eb] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><p className="font-serif text-xl text-[#512333]">{es?"Subtotal":"Products subtotal"}: {currency(subtotal)}</p><button type="button" onClick={requestQuote} disabled={quoting||busy||!form.city||!form.postalCode} className="border border-[#527b35] px-4 py-3 text-[10px] tracking-widest text-[#527b35] disabled:opacity-50">{quoting?(es?"CONSULTANDO TRANSPORTE…":"CHECKING CARRIERS…"):t.quote}</button></div>
            {quote ? <div className="mt-4 border-t border-[#e5d9ce] pt-4 text-sm"><p className="font-semibold text-[#527b35]">{quote.provider} · {quote.service}</p><p className="mt-1 text-lg font-semibold text-[#512333]">{currency(quote.amount)}</p>{quote.deliveryDate&&<p className="mt-1 text-xs text-[#756963]">{es?"Entrega estimada":"Estimated delivery"}: {new Date(quote.deliveryDate).toLocaleDateString(es?"es-ES":"en-IE")}</p>}</div> : <p className="mt-3 text-xs leading-6 text-[#756963]">{quoteMessage||t.quotePending}</p>}
            <p className="mt-4 border-t border-[#e5d9ce] pt-4 text-sm font-semibold text-[#512333]">{t.payment}</p>
            <p className="mt-2 text-xs font-semibold text-[#527b35]">WhatsApp: +34 688 25 98 00</p>
          </div>
          {error&&<p role="alert" className="bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="w-full bg-[#512333] py-5 text-[10px] tracking-[.2em] text-white disabled:opacity-60">{busy?(es?"ENVIANDO…":"SUBMITTING…"):t.submit}</button>
        </form>}
      </div>}
    </section>
    <footer className="bg-[#351722] p-8 text-center text-xs tracking-widest text-white">BEULAHAIRS · EUROPE © {new Date().getFullYear()}</footer>
  </main>;
}
