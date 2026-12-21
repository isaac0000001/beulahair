
"use client";

import { useState } from "react";
import Link from "next/link";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const messages = JSON.parse(localStorage.getItem("beulahairs_messages") || "[]");
    messages.push(Object.fromEntries(data.entries()));
    localStorage.setItem("beulahairs_messages", JSON.stringify(messages));
    setSent(true);
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-5 py-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm text-[#542536]">← Beulahairs home</Link>
        <p className="mt-8 text-sm uppercase tracking-widest text-[#C6A15B]">We are here to help</p>
        <h1 className="mt-3 text-4xl font-semibold">Contact Beulahairs</h1>
        <p className="mt-3 text-gray-600">Send us a question about our products, salon services or orders.</p>
        {sent ? (
          <div className="mt-8 rounded-xl bg-white p-8">Your message has been saved on this device. Thank you for contacting us.</div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4 rounded-xl border border-[#E8D8C3] bg-white p-6">
            <input required name="name" placeholder="Your name" className="w-full rounded-lg border p-3" />
            <input required type="email" name="email" placeholder="Email address" className="w-full rounded-lg border p-3" />
            <input name="phone" placeholder="Phone / WhatsApp number" className="w-full rounded-lg border p-3" />
            <select name="topic" className="w-full rounded-lg border bg-white p-3">
              <option>Product enquiry</option><option>Order enquiry</option><option>Appointment</option><option>Other</option>
            </select>
            <textarea required name="message" placeholder="How can we help?" rows={5} className="w-full rounded-lg border p-3" />
            <button className="w-full rounded-lg bg-[#542536] p-4 text-white">Send message</button>
          </form>
        )}
      </div>
    </main>
  );
}
