"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";

type CartItem = { productId: string; name: string; spanish: string; price: number; priceEUR?: number; quantity: number };
type Form = { name: string; email: string; phone: string; city: string; address: string; notes: string };
const WHATSAPP_NUMBER = "34688259800";

export default function CheckoutPage() {
  const [language] = useSiteLanguage("es");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [form, setForm] = useState<Form>({ name: "", email: "", phone: "", city: "", address: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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

  const total = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
  const es = language === "es";
  const t = es ? {
    title: "Finalizar pedido", name: "Nombre completo", email: "Correo electrónico", phone: "Teléfono",
    city: "Ciudad", address: "Dirección de entrega en España", notes: "Información adicional",
    submit: "REALIZAR PEDIDO POR WHATSAPP", success: "¡Hemos recibido tu pedido!",
    message: "Tu pedido se ha guardado correctamente. No se ha realizado ningún cargo. Continúa por WhatsApp para recibir las instrucciones de pago.",
    continue: "CONTINUAR POR WHATSAPP", back: "Volver a la tienda", empty: "Tu cesta está vacía.",
    paymentTitle: "Pago por WhatsApp",
    payment: "Después de enviar tu pedido, te dirigiremos a WhatsApp para que nuestro equipo pueda confirmar los detalles y facilitarte las instrucciones de pago. Tu pedido permanecerá pendiente hasta que confirmemos el pago.",
  } : {
    title: "Complete your order", name: "Full name", email: "Email address", phone: "Phone number",
    city: "City", address: "Delivery address in Spain", notes: "Additional information",
    submit: "PLACE ORDER VIA WHATSAPP", success: "Your order has been received!",
    message: "Your order has been saved successfully. No payment has been taken. Continue to WhatsApp to receive payment instructions.",
    continue: "CONTINUE TO WHATSAPP", back: "Return to shop", empty: "Your shopping bag is empty.",
    paymentTitle: "Payment through WhatsApp",
    payment: "After you submit your order, we will direct you to WhatsApp so our team can confirm the details and provide payment instructions. Your order will remain pending until payment is confirmed.",
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!cart.length) { setError(t.empty); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, country: "Spain", items: cart.map((x) => ({ productId: x.productId, quantity: x.quantity })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to place order.");

      const number = String(data.order.order_number);
      const itemLines = cart.map((item) => `• ${item.name} × ${item.quantity} — ${new Intl.NumberFormat(es ? "es-ES" : "en-IE", { style: "currency", currency: "EUR" }).format(item.price * item.quantity)}`).join("\\n");
      const message = [
        es ? "Hola Beulahairs, he realizado un pedido y necesito instrucciones para completar el pago." : "Hello Beulahairs, I have placed an order and need instructions to complete payment.",
        `Order: ${number}`, `Name: ${form.name}`, `Email: ${form.email}`, `Phone: ${form.phone}`,
        `Delivery: ${form.address}, ${form.city}, Spain`, `Items:\\n${itemLines}`,
        `Total: ${new Intl.NumberFormat(es ? "es-ES" : "en-IE", { style: "currency", currency: "EUR" }).format(Number(data.order.total))}`,
        form.notes ? `Notes: ${form.notes}` : "",
        es ? "Por favor, enviadme las instrucciones de pago." : "Please send me the payment instructions.",
      ].filter(Boolean).join("\\n");
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
      localStorage.removeItem("beulahairs_cart");
      setCart([]);
      setOrderNumber(number);
      setWhatsappUrl(url);
      window.location.assign(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to place order.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#faf7f2]">
    <SiteHeader />
    <section className="mx-auto max-w-3xl px-5 py-16">
      {orderNumber ? <div className="bg-white p-10 text-center shadow-sm">
        <p className="text-[9px] tracking-[.25em] text-[#b99a6a]">BEULAHAIRS · SPAIN</p>
        <h1 className="mt-5 font-serif text-3xl text-[#512333]">{t.success}</h1>
        <p className="mt-5 text-lg font-semibold">{orderNumber}</p>
        <p className="mt-5 text-sm leading-7 text-[#756963]">{t.message}</p>
        <a href={whatsappUrl} className="mt-6 inline-block w-full bg-[#527b35] px-8 py-4 text-xs tracking-widest text-white">{t.continue}</a>
        <Link href="/shop" className="mt-8 inline-block bg-[#512333] px-8 py-4 text-xs tracking-widest text-white">{t.back}</Link>
      </div> : <div className="bg-white p-7 shadow-sm md:p-12">
        <p className="text-[9px] tracking-[.25em] text-[#b99a6a]">ORDER REQUEST · SPAIN</p>
        <h1 className="mb-8 mt-4 font-serif text-4xl text-[#512333]">{t.title}</h1>
        {!cart.length ? <p className="text-[#756963]">{t.empty} <Link href="/shop" className="underline">{t.back}</Link></p> : <form onSubmit={submit} className="space-y-5">
          <div><label className="mb-2 block text-xs">{t.name}</label><input required minLength={2} maxLength={160} autoComplete="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div><label className="mb-2 block text-xs">{t.email}</label><input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div><label className="mb-2 block text-xs">{t.phone}</label><input required type="tel" maxLength={40} autoComplete="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div><label className="mb-2 block text-xs">{t.city}</label><input required maxLength={120} autoComplete="address-level2" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div><label className="mb-2 block text-xs">{t.address}</label><textarea required minLength={5} maxLength={500} autoComplete="street-address" rows={3} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div><label className="mb-2 block text-xs">{t.notes}</label><textarea maxLength={2000} rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" /></div>
          <div className="bg-[#f7f1eb] p-5">
            <p className="font-serif text-xl text-[#512333]">{es ? "Total del pedido" : "Order total"}: {new Intl.NumberFormat(es ? "es-ES" : "en-IE", { style: "currency", currency: "EUR" }).format(total)}</p>
            <p className="mt-4 text-sm font-semibold text-[#512333]">{t.paymentTitle}</p>
            <p className="mt-2 text-xs leading-6 text-[#756963]">{t.payment}</p>
            <p className="mt-3 text-xs font-semibold text-[#527b35]">WhatsApp: +34 688 25 98 00</p>
          </div>
          {error && <p role="alert" className="bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="w-full bg-[#512333] py-5 text-[10px] tracking-[.2em] text-white disabled:opacity-60">{busy ? (es ? "ENVIANDO…" : "SUBMITTING…") : t.submit}</button>
        </form>}
      </div>}
    </section>
    <footer className="bg-[#351722] p-8 text-center text-xs tracking-widest text-white">BEULAHAIRS · SPAIN © {new Date().getFullYear()}</footer>
  </main>;
}
