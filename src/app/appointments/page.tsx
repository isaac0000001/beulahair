
"use client";

import { useState } from "react";
import Link from "next/link";

export default function AppointmentsPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    country: "Spain",
    service: "Wig installation",
    date: "",
    time: "",
    notes: "",
  });
  const [submitted, setSubmitted] = useState(false);

  function update(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const bookings = JSON.parse(
      localStorage.getItem("beulahairs_appointments") || "[]"
    );
    bookings.push({ ...form, id: Date.now(), status: "Pending" });
    localStorage.setItem("beulahairs_appointments", JSON.stringify(bookings));
    setSubmitted(true);
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-5 py-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm text-[#542536]">← Beulahairs home</Link>
        <p className="mt-8 text-sm uppercase tracking-widest text-[#C6A15B]">Luxury hair experience</p>
        <h1 className="mt-3 text-4xl font-semibold">Book an Appointment</h1>
        <p className="mt-3 text-gray-600">Tell us about the service you need. Our team will contact you to confirm your booking.</p>

        {submitted ? (
          <div className="mt-8 rounded-xl border border-[#E8D8C3] bg-white p-8">
            <h2 className="text-2xl font-semibold">Thank you!</h2>
            <p className="mt-3 text-gray-600">Your appointment request has been recorded on this device. Beulahairs will need to contact you to confirm it.</p>
            <Link href="/" className="mt-6 inline-block text-[#542536] underline">Return home</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4 rounded-xl border border-[#E8D8C3] bg-white p-6">
            <input required placeholder="Full name" value={form.name} onChange={e => update("name", e.target.value)} className="w-full rounded-lg border p-3" />
            <input required type="email" placeholder="Email address" value={form.email} onChange={e => update("email", e.target.value)} className="w-full rounded-lg border p-3" />
            <input required type="tel" placeholder="Phone / WhatsApp number" value={form.phone} onChange={e => update("phone", e.target.value)} className="w-full rounded-lg border p-3" />
            <select value={form.country} onChange={e => update("country", e.target.value)} className="w-full rounded-lg border bg-white p-3">
              <option>Spain</option><option>Nigeria</option>
            </select>
            <select value={form.service} onChange={e => update("service", e.target.value)} className="w-full rounded-lg border bg-white p-3">
              <option>Wig installation</option><option>Hair styling</option><option>Hair treatment</option><option>Hair consultation</option><option>Hair extensions</option><option>Other</option>
            </select>
            <label className="block text-sm">Preferred date</label>
            <input required type="date" min={new Date().toISOString().split("T")[0]} value={form.date} onChange={e => update("date", e.target.value)} className="w-full rounded-lg border p-3" />
            <label className="block text-sm">Preferred time</label>
            <input required type="time" value={form.time} onChange={e => update("time", e.target.value)} className="w-full rounded-lg border p-3" />
            <textarea placeholder="Additional information" value={form.notes} onChange={e => update("notes", e.target.value)} className="w-full rounded-lg border p-3" rows={4} />
            <button className="w-full rounded-lg bg-[#542536] p-4 font-medium text-white">Request appointment</button>
          </form>
        )}
      </div>
    </main>
  );
}
