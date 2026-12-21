
"use client";

import { useState } from "react";
import Link from "next/link";

export default function OrdersPage() {
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<any[]>([]);
  const [searched, setSearched] = useState(false);

  function searchOrders(event: React.FormEvent) {
    event.preventDefault();
    const saved = JSON.parse(localStorage.getItem("beulahairs_orders") || "[]");
    setOrders(saved.filter((order: any) => order.email?.toLowerCase() === email.toLowerCase()));
    setSearched(true);
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-5 py-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm text-[#542536]">← Beulahairs home</Link>
        <h1 className="mt-8 text-4xl font-semibold">Track your order</h1>
        <p className="mt-3 text-gray-600">Enter the email address used when submitting your order.</p>
        <form onSubmit={searchOrders} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Your email address" className="flex-1 rounded-lg border bg-white p-3" />
          <button className="rounded-lg bg-[#542536] px-6 py-3 text-white">Find orders</button>
        </form>
        {searched && (
          <div className="mt-8 space-y-4">
            {orders.length === 0 ? <p className="rounded-lg bg-white p-5">No matching orders were found on this device.</p> :
              orders.map((order, index) => (
                <div key={order.id || index} className="rounded-xl border border-[#E8D8C3] bg-white p-5">
                  <h2 className="font-semibold">Order {order.id || index + 1}</h2>
                  <p className="mt-2 text-sm">Customer: {order.name}</p>
                  <p className="text-sm">Status: {order.status || "Submitted"}</p>
                  <p className="text-sm">Total: {order.total ?? "Not available"}</p>
                </div>
              ))
            }
          </div>
        )}
      </div>
    </main>
  );
}
