"use client";

import { useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";

export default function CheckoutResultPage({ searchParams }: { searchParams: { order?: string; status?: string } }) {
  const order = typeof searchParams.order === "string" ? searchParams.order : "";
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("unverified");

  async function verifyPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const params = new URLSearchParams({ order, email });
      const response = await fetch(`/api/payments/worldpay/status?${params.toString()}`, { cache: "no-store" });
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

  const es = typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("es");
  const heading = status === "paid" ? (es ? "Pago confirmado" : "Payment confirmed")
    : status === "failed" ? (es ? "Pago no aprobado" : "Payment not approved")
    : (es ? "Verifica tu pago" : "Verify your payment");

  return <main className="min-h-screen bg-[#faf7f2]"><SiteHeader />
    <section className="mx-auto max-w-xl px-5 py-16">
      <div className="bg-white p-8 text-center shadow-sm md:p-12">
        <p className="text-[9px] tracking-[.25em] text-[#b99a6a]">BEULAHAIRS · SPAIN</p>
        <h1 className="mt-5 font-serif text-3xl text-[#512333]">{heading}</h1>
        <p className="mt-4 text-sm text-[#756963]">{es ? "Pedido" : "Order"}: <strong>{order || "—"}</strong></p>
        {status !== "paid" && <form onSubmit={verifyPayment} className="mt-8 space-y-4 text-left">
          <label className="block text-xs text-[#512333]">{es ? "Correo electrónico del pedido" : "Email address used for this order"}</label>
          <input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)}
            className="w-full border border-[#ded3ca] bg-[#fdfbf8] p-4" autoComplete="email" />
          <button disabled={busy || !order} className="w-full bg-[#512333] py-4 text-xs tracking-widest text-white disabled:opacity-60">
            {busy ? (es ? "VERIFICANDO…" : "VERIFYING…") : (es ? "VERIFICAR PAGO" : "VERIFY PAYMENT")}
          </button>
        </form>}
        {message && <p role="status" className="mt-6 bg-[#f7f1eb] p-4 text-sm leading-6 text-[#756963]">{message}</p>}
        <p className="mt-6 text-xs leading-6 text-[#756963]">
          {es ? "La página de retorno no confirma por sí sola un pago. Verificamos el estado directamente con Worldpay." : "Returning from the payment page does not by itself confirm payment. We verify the status directly with Worldpay."}
        </p>
        <Link href="/shop" className="mt-8 inline-block text-xs tracking-widest text-[#512333] underline">{es ? "VOLVER A LA TIENDA" : "RETURN TO SHOP"}</Link>
      </div>
    </section>
  </main>;
}
