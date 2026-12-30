"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";

export default function ReturnsPage() {
  const [form, setForm] = useState({ orderNumber: "", email: "", requestType: "return", reason: "damaged", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/order-service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We could not submit your request.");
      setReference(String(data.request?.id || ""));
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not submit your request.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="min-h-screen bg-[#fbfaf5] text-[#405346]">
    <SiteHeader />
    <section className="mx-auto max-w-2xl px-5 py-14">
      <p className="text-[10px] tracking-[.25em] text-[#78936d]">CUSTOMER CARE</p>
      <h1 className="mt-3 font-serif text-4xl">Returns, exchanges & replacements</h1>
      <p className="mt-4 text-sm leading-7 text-[#69766c]">Submit a request using the order number and email address used at checkout. Our team will review it and contact you about the next steps. Submitting a request does not automatically approve a return or issue a refund.</p>
      {reference ? <div className="mt-8 rounded-xl border border-[#dce7d5] bg-white p-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#78936d]">Request received</p>
        <h2 className="mt-3 font-serif text-2xl">Thank you. Your request is with our team.</h2>
        <p className="mt-3 break-all text-xs text-gray-500">Reference: {reference}</p>
        <Link href="/shop" className="mt-6 inline-block rounded-lg bg-[#405346] px-5 py-3 text-sm text-white">Return to shop</Link>
      </div> : <form onSubmit={submit} className="mt-8 space-y-5 rounded-xl border border-[#dce7d5] bg-white p-6 md:p-8">
        <label className="block text-sm font-medium">Order number
          <input required maxLength={24} value={form.orderNumber} onChange={e => setForm({ ...form, orderNumber: e.target.value.toUpperCase() })} placeholder="BEU-XXXXXXXXXXXX" className="mt-2 w-full rounded-lg border border-[#dbe3d8] bg-[#fdfbf8] p-4" />
        </label>
        <label className="block text-sm font-medium">Order email address
          <input required type="email" maxLength={254} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="mt-2 w-full rounded-lg border border-[#dbe3d8] bg-[#fdfbf8] p-4" />
        </label>
        <label className="block text-sm font-medium">What do you need?
          <select value={form.requestType} onChange={e => setForm({ ...form, requestType: e.target.value })} className="mt-2 w-full rounded-lg border border-[#dbe3d8] bg-[#fdfbf8] p-4">
            <option value="return">Return</option><option value="exchange">Exchange</option><option value="replacement">Replacement</option>
          </select>
        </label>
        <label className="block text-sm font-medium">Reason
          <select value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} className="mt-2 w-full rounded-lg border border-[#dbe3d8] bg-[#fdfbf8] p-4">
            <option value="damaged">Item arrived damaged</option><option value="wrong_item">Wrong item received</option><option value="not_as_described">Item not as described</option><option value="quality_issue">Quality concern</option><option value="size_or_fit">Size or fit issue</option><option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm font-medium">Additional details
          <textarea maxLength={2000} rows={5} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Tell us what happened and what outcome you are requesting." className="mt-2 w-full rounded-lg border border-[#dbe3d8] bg-[#fdfbf8] p-4" />
        </label>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-[#405346] px-6 py-4 text-xs tracking-widest text-white disabled:opacity-60">{busy ? "SUBMITTING…" : "SUBMIT CUSTOMER CARE REQUEST"}</button>
      </form>}
    </section>
  </main>;
}
