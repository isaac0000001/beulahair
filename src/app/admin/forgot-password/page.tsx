"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/admin/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to request a password reset.");
      setMessage(data.message || "If the account exists, a reset link will be sent shortly.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to request a password reset.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#F7F9EF] px-5 py-16"><div className="mx-auto max-w-md rounded-2xl border border-[#D8E9B6] bg-white p-8 shadow-xl">
    <Link href="/admin/login" className="text-sm text-[#526F31] underline">← Back to administrator sign in</Link>
    <p className="mt-8 text-xs uppercase tracking-[4px] text-[#8AAE4D]">Account recovery</p>
    <h1 className="mt-3 font-serif text-3xl text-[#30451F]">Forgot your password?</h1>
    <p className="mt-3 text-sm leading-6 text-gray-600">Enter the email address connected to your administrator account. If it is registered, we will email you a secure reset link.</p>
    <form onSubmit={submit} className="mt-8 space-y-4">
      <label className="block text-sm font-medium">Administrator email<input required type="email" autoComplete="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border p-3" /></label>
      {message && <p role="status" className="rounded-lg bg-[#F0F7E7] p-3 text-sm text-[#405D2A]">{message}</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-lg bg-[#526F31] p-4 font-semibold tracking-widest text-white disabled:opacity-60">{busy ? "SENDING…" : "SEND RESET LINK"}</button>
    </form>
  </div></main>;
}
