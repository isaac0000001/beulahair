"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export default function AdminSetupPage() {
  const router=useRouter();
  const [fullName,setFullName]=useState("Beulahairs Owner");
  const [email,setEmail]=useState("Isaaciwayemi@gmail.com");
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [showPassword,setShowPassword]=useState(false);
  const [showConfirm,setShowConfirm]=useState(false);
  const [secret,setSecret]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);

  async function submit(event:FormEvent) {
    event.preventDefault();
    if(password.length<14) { setMessage("Use a password with at least 14 characters."); return; }
    if(password!==confirm) { setMessage("The passwords do not match."); return; }
    setBusy(true); setMessage("");
    try {
      const response=await fetch("/api/admin/bootstrap",{
        method:"POST",
        headers:{"Content-Type":"application/json","x-admin-bootstrap-secret":secret},
        body:JSON.stringify({fullName,email,password})
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error || "Setup failed.");
      router.replace("/admin/login?setup=complete");
    } catch(error) {
      setMessage(error instanceof Error ? error.message : "Setup failed.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#F7F9EF] px-5 py-14"><div className="mx-auto max-w-lg rounded-2xl border border-[#D8E9B6] bg-white p-8 shadow-xl">
    <Link href="/" className="text-sm text-[#47652D]">← Beulahairs</Link>
    <p className="mt-8 text-xs uppercase tracking-[4px] text-[#8AAE4D]">One-time secure setup</p>
    <h1 className="mt-3 font-serif text-3xl text-[#30451F]">Create owner account</h1>
    <p className="mt-3 text-sm text-gray-600">Create the first administrator account. Choose a unique password and keep it private. This setup closes after the first account is created.</p>
    <form onSubmit={submit} className="mt-8 space-y-4">
      <label className="block text-sm font-medium">Full name</label>
      <input required maxLength={160} value={fullName} onChange={e=>setFullName(e.target.value)} className="w-full rounded-lg border p-3"/>
      <label className="block text-sm font-medium">Owner email</label>
      <input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="w-full rounded-lg border p-3"/>
      <label className="block text-sm font-medium">One-time setup key</label>
      <input required type="password" autoComplete="off" value={secret} onChange={e=>setSecret(e.target.value)} className="w-full rounded-lg border p-3"/>
      <label className="block text-sm font-medium">Create password (minimum 14 characters)</label>
      <div className="relative"><input required minLength={14} maxLength={128} type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-lg border p-3 pr-12"/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">{showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>
      <label className="block text-sm font-medium">Confirm password</label>
      <div className="relative"><input required minLength={14} maxLength={128} type={showConfirm ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} className="w-full rounded-lg border p-3 pr-12"/><button type="button" onClick={()=>setShowConfirm(v=>!v)} aria-label={showConfirm ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">{showConfirm ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>
      {message && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{message}</p>}
      <button disabled={busy} className="w-full rounded-lg bg-[#526F31] p-4 font-semibold tracking-widest text-white disabled:opacity-60">{busy?"CREATING ACCOUNT…":"CREATE OWNER ACCOUNT"}</button>
    </form>
    <Link href="/admin/login" className="mt-5 block text-center text-sm text-[#47652D] underline">Go to administrator sign in</Link>
  </div></main>;
}
