"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { useSiteLanguage } from "@/components/use-site-language";

export default function CheckoutResultClient({ order, sessionId }: { order: string; sessionId: string }) {
  const [language] = useSiteLanguage("es");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("unverified");

  async function verifyPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const params = new URLSearchParams({ order, email });
      if (sessionId) params.set("session_id", sessionId);
      const response = await fetch(\`/api/payments/stripe/status?\${params.toString()}\`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to verify payment.");
      setStatus(data.status || "pending");
      setMessage(data.message || "Payment status updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to verify payment.");
    } finally {
      setBusy(false);
    }
  }

  const es = language === "es";
  const heading = status === "paid" ? (es ? "Pago confirmado" : "Payment confirmed")
    : status === "failed" ? (es ? "Pago no aprobado" : "Payment not approved")
    : (es ? "Verifica tu pago" : "Verify your payment");

  return <main className="min-h-screen bg-[#f5faf1]"><SiteHeader />
    <section className="mx-auto max-w-xl px-5 py-16">
      <div className="bg-white p-8 text-center shadow-sm md:p-12">
        <p className="text-[9px] tracking-[.25em] text-[#78a95b]">BEULAHAIRS · SPAIN</p>
        <h1 className="mt-5 font-serif text-3xl text-[#34483a]">{heading}</h1>
        <p className="mt-4 text-sm text-[#647267]">{es ? "Pedido" : "Order"}: <strong>{order || "—"}</strong></p>
        {status !== "paid" && <form onSubmit={verifyPayment} className="mt-8 space-y-4 text-left">
          <label className="block text-xs text-[#34483a]">{es ? "Correo electrónico del pedido" : "Email address used for this order"}</label>
          <input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)}
            className="w-full border border-[#dce8d6] bg-[#fbfef9] p-4" autoComplete="email" />
          <button disabled={busy || !order} className="w-full bg-[#a9d96b] py-4 text-xs font-semibold tracking-widest text-[#26372a] disabled:opacity-60">
            {busy ? (es ? "VERIFICANDO…" : "VERIFYING…") : (es ? "VERIFICAR PAGO" : "VERIFY PAYMENT")}
          </button>
        </form>}
        {message && <p role="status" className="mt-6 bg-[#edf7e9] p-4 text-sm leading-6 text-[#647267]">{message}</p>}
        <p className="mt-6 text-xs leading-6 text-[#647267]">
          {es ? "El regreso a esta página no confirma el pago. Verificamos el estado directamente con Stripe." : "Returning to this page does not itself confirm payment. We verify the payment directly with Stripe."}
        </p>
        <Link href="/shop" className="mt-8 inline-block text-xs tracking-widest text-[#34483a] underline">{es ? "VOLVER A LA TIENDA" : "RETURN TO SHOP"}</Link>
      </div>
    </section>
  </main>;
}
