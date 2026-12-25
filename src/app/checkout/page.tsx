"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";

type CartItem = {
  productId: string;
  name: string;
  spanish: string;
  price: number;
  priceEUR?: number;
  quantity: number;
};

type FormValues = {
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
};

export default function CheckoutPage() {
  const [language] = useSiteLanguage("es");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [form, setForm] = useState<FormValues>({
    name: "",
    email: "",
    phone: "",
    city: "",
    address: "",
    notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("beulahairs_cart");
      const items = raw ? JSON.parse(raw) : [];
      setCart(
        Array.isArray(items)
          ? items
              .filter((item) => item && typeof item.productId === "string")
              .map((item) => ({
                ...item,
                price: Number(item.priceEUR ?? item.price) || 0,
                quantity: Math.max(1, Math.min(20, Number(item.quantity) || 1)),
              }))
          : []
      );
    } catch {
      setCart([]);
    }
  }, []);

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const es = language === "es";

  const t = es
    ? {
        title: "Finalizar pedido",
        name: "Nombre completo",
        email: "Correo electrónico",
        phone: "Teléfono",
        city: "Ciudad",
        address: "Dirección de entrega en España",
        notes: "Información adicional",
        submit: "CONTINUAR AL PAGO",
        success: "¡Hemos recibido tu pedido!",
        message:
          "Tu pedido se ha guardado. Si el pago no se ha iniciado, no se ha realizado ningún cargo; contacta con Beulahairs para recibir ayuda.",
        back: "Volver a la tienda",
        empty: "Tu cesta está vacía.",
        payment: "Pago seguro con tarjeta bancaria a través de Worldpay.",
        card: "Tarjeta bancaria",
        cardNote: "El pago se procesa de forma segura en la página de Worldpay.",
        retry: "REINTENTAR PAGO CON WORLDPAY",
        sending: "ENVIANDO…",
        connecting: "CONECTANDO…",
      }
    : {
        title: "Complete your order",
        name: "Full name",
        email: "Email address",
        phone: "Phone number",
        city: "City",
        address: "Delivery address in Spain",
        notes: "Additional information",
        submit: "CONTINUE TO PAYMENT",
        success: "Your order has been received!",
        message:
          "Your order has been saved. If payment did not start, no charge has been taken; please contact Beulahairs for assistance.",
        back: "Return to shop",
        empty: "Your shopping bag is empty.",
        payment: "Secure card payment through Worldpay.",
        card: "Bank card",
        cardNote: "Your payment is processed securely on Worldpay's hosted page.",
        retry: "RETRY WORLDPAY PAYMENT",
        sending: "SUBMITTING…",
        connecting: "CONNECTING…",
      };

  async function startWorldpayPayment(targetOrderNumber: string) {
    const response = await fetch("/api/payments/worldpay/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: targetOrderNumber,
        email: form.email,
      }),
    });
    const data = await response.json();
    if (!response.ok || typeof data.redirectUrl !== "string") {
      throw new Error(data.error || "Worldpay could not start the payment.");
    }
    localStorage.removeItem("beulahairs_cart");
    window.location.assign(data.redirectUrl);
  }

  async function retryPayment() {
    if (!orderNumber || !form.email) return;
    setBusy(true);
    setPaymentMessage("");
    try {
      await startWorldpayPayment(orderNumber);
    } catch (cause) {
      setPaymentMessage(
        cause instanceof Error
          ? cause.message
          : "Unable to restart payment. Please contact Beulahairs."
      );
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!cart.length) {
      setError(t.empty);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          country: "Spain",
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.order?.order_number) {
        throw new Error(data.error || "Unable to place order.");
      }

      const newOrderNumber = String(data.order.order_number);
      setOrderNumber(newOrderNumber);
      try {
        await startWorldpayPayment(newOrderNumber);
      } catch (cause) {
        setPaymentMessage(
          cause instanceof Error
            ? cause.message
            : "Your order is saved, but online payment could not be started. No payment has been taken."
        );
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to place order.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "w-full border border-[#dce8d6] bg-[#fbfef9] p-4 text-[#34483a] outline-none transition focus:border-[#a9d96b] focus:ring-2 focus:ring-[#d8efb8]";

  return (
    <main className="min-h-screen bg-[#f5faf1]">
      <SiteHeader />
      <section className="mx-auto max-w-3xl px-5 py-16">
        {orderNumber ? (
          <div className="bg-white p-8 text-center shadow-sm md:p-10">
            <p className="text-[9px] tracking-[.25em] text-[#78a95b]">
              BEULAHAIRS · SPAIN
            </p>
            <h1 className="mt-5 font-serif text-3xl text-[#34483a]">
              {t.success}
            </h1>
            <p className="mt-5 text-lg font-semibold text-[#34483a]">
              {orderNumber}
            </p>
            <p className="mt-5 text-sm leading-7 text-[#647267]">
              {paymentMessage || t.message}
            </p>
            {paymentMessage && (
              <button
                type="button"
                onClick={retryPayment}
                disabled={busy}
                className="mt-6 w-full bg-[#a9d96b] px-8 py-4 text-xs font-semibold tracking-widest text-[#26372a] disabled:opacity-60"
              >
                {busy ? t.connecting : t.retry}
              </button>
            )}
            <Link
              href="/shop"
              className="mt-8 inline-block bg-[#eaf5e5] px-8 py-4 text-xs tracking-widest text-[#34483a]"
            >
              {t.back}
            </Link>
          </div>
        ) : (
          <div className="bg-white p-7 shadow-sm md:p-12">
            <p className="text-[9px] tracking-[.25em] text-[#78a95b]">
              SECURE ORDER REQUEST · SPAIN
            </p>
            <h1 className="mb-8 mt-4 font-serif text-4xl text-[#34483a]">
              {t.title}
            </h1>
            {!cart.length ? (
              <p className="text-[#647267]">
                {t.empty}{" "}
                <Link href="/shop" className="underline">
                  {t.back}
                </Link>
              </p>
            ) : (
              <form onSubmit={submit} className="space-y-5">
                <div>
                  <label className="mb-2 block text-xs text-[#34483a]">
                    {t.name}
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={160}
                    autoComplete="name"
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs text-[#34483a]">
                    {t.email}
                  </label>
                  <input
                    required
                    type="email"
                    maxLength={254}
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) =>
                      setForm({ ...form, email: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs text-[#34483a]">
                    {t.phone}
                  </label>
                  <input
                    required
                    type="tel"
                    maxLength={40}
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(event) =>
                      setForm({ ...form, phone: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs text-[#34483a]">
                    {t.city}
                  </label>
                  <input
                    required
                    maxLength={120}
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(event) =>
                      setForm({ ...form, city: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs text-[#34483a]">
                    {t.address}
                  </label>
                  <textarea
                    required
                    minLength={5}
                    maxLength={500}
                    autoComplete="street-address"
                    rows={3}
                    value={form.address}
                    onChange={(event) =>
                      setForm({ ...form, address: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs text-[#34483a]">
                    {t.notes}
                  </label>
                  <textarea
                    maxLength={2000}
                    rows={3}
                    value={form.notes}
                    onChange={(event) =>
                      setForm({ ...form, notes: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="bg-[#edf7e9] p-5">
                  <p className="font-serif text-xl text-[#34483a]">
                    {es ? "Total del pedido" : "Order total"}:{" "}
                    {new Intl.NumberFormat(es ? "es-ES" : "en-IE", {
                      style: "currency",
                      currency: "EUR",
                    }).format(total)}
                  </p>
                  <p className="mt-3 text-xs leading-6 text-[#647267]">
                    {t.payment}
                  </p>
                  <div className="mt-4 flex items-center gap-3 border border-[#cfe3c5] bg-white p-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf5e5] text-lg text-[#78a95b]">
                      ✓
                    </span>
                    <span>
                      <strong className="block text-sm text-[#34483a]">
                        {t.card}
                      </strong>
                      <span className="mt-1 block text-xs text-[#647267]">
                        {t.cardNote}
                      </span>
                    </span>
                  </div>
                </div>
                {error && (
                  <p role="alert" className="bg-red-50 p-3 text-sm text-red-700">
                    {error}
                  </p>
                )}
                <button
                  disabled={busy}
                  className="w-full bg-[#a9d96b] py-5 text-[10px] font-semibold tracking-[.2em] text-[#26372a] disabled:opacity-60"
                >
                  {busy ? t.sending : t.submit}
                </button>
              </form>
            )}
          </div>
        )}
      </section>
      <footer className="bg-[#eaf5e5] p-8 text-center text-xs tracking-widest text-[#34483a]">
        BEULAHAIRS · SPAIN © {new Date().getFullYear()}
      </footer>
    </main>
  );
}
