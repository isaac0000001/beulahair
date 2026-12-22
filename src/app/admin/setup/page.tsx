"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function AdminSetupPage() {
  const [fullName,setFullName]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [secret,setSecret]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);

  async function submit(event:FormEvent) {
    event.preventDefault();
    setBusy(true); setMessage("");
    try {
      const response=await fetch("/api/admin/bootstrap",{
        method:"POST",
        headers:{"Content-Type":"application/json","x-admin-bootstrap-secret":secret},
        body:JSON.stringify({fullName,email,password})
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error || "Setup failed.");
      setMessage("Owner account created. You can now sign in.");
      setPassword(""); setSecret("");
    } catch(error) {
      setMessage(error instanceof Error ? error.message : "Setup failed.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#FAF7F2] px-5 py-16"><div className="mx-auto max-w-md rounded-2xl border border-[#E8D8C3] bg-white p-8">
    <Link href="/" className="text-sm text-[#542536]">← Website</Link>
    <p className="mt-8 text-xs uppercase tracking-[4px] text-[#C6A15B]">One-time setup</p>
    <h1 className="mt-3 font-serif text-3xl text-[#542536]">Create the owner account</h1>
    <p className="mt-3 text-sm text-gray-600">This setup works only while no administrator exists. First add ADMIN_BOOTSTRAP_SECRET in Vercel Environment Variables. Do not share that secret with anyone.</p>
    <form onSubmit={submit} className="mt-7 space-y-3">
      <input required minLength={2} maxLength={160} placeholder="Full name" value={fullName} onChange={e=>setFullName(e.target.value)} className="w-full rounded-lg border p-3"/>
      <input required type="email" placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)} className="w-full rounded-lg border p-3"/>
      <input required type="password" minLength={14} maxLength={128} placeholder="Password (at least 14 characters)" value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-lg border p-3"/>
      <input required type="password" minLength={32} placeholder="ADMIN_BOOTSTRAP_SECRET from Vercel" value={secret} onChange={e=>setSecret(e.target.value)} className="w-full rounded-lg border p-3"/>
      {message && <p role="status" className="rounded-lg bg-[#FAF7F2] p-3 text-sm">{message}</p>}
      <button disabled={busy} className="w-full rounded-lg bg-[#542536] p-4 text-white disabled:opacity-60">{busy?"CREATING…":"CREATE OWNER ACCOUNT"}</button>
    </form>
    <Link href="/admin/login" className="mt-5 block text-center text-sm text-[#542536] underline">Go to administrator sign in</Link>
  </div></main>;
}
