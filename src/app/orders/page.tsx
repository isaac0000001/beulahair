"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

type Order=Record<string,any>;
export default function OrdersPage() {
  const [email,setEmail]=useState("");
  const [orderNumber,setOrderNumber]=useState("");
  const [order,setOrder]=useState<Order|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function searchOrders(event:FormEvent) {
    event.preventDefault();setError("");setOrder(null);setBusy(true);
    try {
      const response=await fetch("/api/orders/lookup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,orderNumber})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Order not found.");
      setOrder(data.order);
    } catch(e) {setError(e instanceof Error?e.message:"Order lookup failed.");}
    finally {setBusy(false);}
  }
  return <main className="min-h-screen bg-[#FAF7F2] px-5 py-12">
    <div className="mx-auto max-w-2xl">
      <Link href="/" className="text-sm text-[#542536]">← Beulahairs home</Link>
      <h1 className="mt-8 font-serif text-4xl text-[#542536]">Track your order</h1>
      <p className="mt-3 text-gray-600">Enter the order number from your confirmation and the email address used at checkout.</p>
      <form onSubmit={searchOrders} className="mt-8 space-y-3 rounded-xl border border-[#E8D8C3] bg-white p-6">
        <input required value={orderNumber} onChange={e=>setOrderNumber(e.target.value)} placeholder="Order number (e.g. BEU-0123456789AB)" className="w-full rounded-lg border p-3"/>
        <input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" className="w-full rounded-lg border p-3"/>
        <button disabled={busy} className="w-full rounded-lg bg-[#542536] p-3 text-white disabled:opacity-60">{busy?"SEARCHING…":"FIND ORDER"}</button>
      </form>
      {error&&<p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {order&&<article className="mt-6 rounded-xl border border-[#E8D8C3] bg-white p-6">
        <h2 className="text-xl font-semibold">{order.order_number}</h2>
        <p className="mt-2 text-sm text-gray-600">Placed {new Date(order.created_at).toLocaleString()}</p>
        <p className="mt-4">Order status: <strong>{order.status}</strong></p>
        <p>Payment status: <strong>{order.payment_status}</strong></p>
        <p className="mt-3 text-lg font-semibold">{order.currency} {Number(order.total).toLocaleString()}</p>
        <div className="mt-4 border-t pt-4">{(order.items||[]).map((item:Order,index:number)=><p key={index} className="text-sm">{item.productName} × {item.quantity}</p>)}</div>
      </article>}
    </div>
  </main>;
}
