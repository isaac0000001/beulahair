"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export default function AdminResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") || "");
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!token) { setError("The reset link is missing its security token. Please request a new link."); return; }
    if (password !== confirm) { setError("The passwords do not match."); return; }
    if (password.length < 14) { setError("Use at least 14 characters for your new password."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not reset password.");
      router.replace("/admin/login?password=changed");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not reset password.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#F7F9EF] px-5 py-16"><div className="mx-auto max-w-md rounded-2xl border border-[#D8E9B6] bg-white p-8 shadow-xl">
    <Link href="/admin/login" className="text-sm text-[#526F31] underline">← Administrator sign in</Link>
    <p className="mt-8 text-xs uppercase tracking-[4px] text-[#8AAE4D]">Secure account recovery</p>
    <h1 className="mt-3 font-serif text-3xl text-[#30451F]">Create a new password</h1>
    <p className="mt-3 text-sm leading-6 text-gray-600">Choose a strong password with at least 14 characters. Reset links expire after 30 minutes and can only be used once.</p>
    <form onSubmit={submit} className="mt-8 space-y-4">
      <label className="block text-sm font-medium">New password<div className="relative mt-1"><input required minLength={14} maxLength={128} type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="w-full rounded-lg border p-3 pr-12" /><button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">{showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div></label>
      <label className="block text-sm font-medium">Confirm new password<div className="relative mt-1"><input required minLength={14} maxLength={128} type={showConfirm ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} className="w-full rounded-lg border p-3 pr-12" /><button type="button" onClick={() => setShowConfirm(v => !v)} aria-label={showConfirm ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">{showConfirm ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div></label>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy || !token} className="w-full rounded-lg bg-[#526F31] p-4 font-semibold tracking-widest text-white disabled:opacity-60">{busy ? "UPDATING…" : "UPDATE PASSWORD"}</button>
    </form>
  </div></main>;
}
