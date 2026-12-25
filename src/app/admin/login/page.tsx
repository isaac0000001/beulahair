"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Sign in failed.");
      router.replace("/admin");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-5 py-16">
      <div className="mx-auto max-w-md rounded-2xl border border-[#E8D8C3] bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm text-[#542536]">← Beulahairs website</Link>
        <p className="mt-8 text-xs uppercase tracking-[4px] text-[#C6A15B]">Secure access</p>
        <h1 className="mt-3 font-serif text-3xl text-[#542536]">Administrator sign in</h1>
        <p className="mt-3 text-sm text-gray-600">This area is restricted to authorised Beulahairs staff.</p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          <label className="block text-sm">Email address</label>
          <input required type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} className="w-full rounded-lg border p-3" />
          <label className="block text-sm">Password</label>
          <div className="relative"><input required type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="w-full rounded-lg border p-3 pr-12" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500 hover:text-[#526F31]">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
          <div className="text-right"><Link href="/admin/forgot-password" className="text-sm font-medium text-[#526F31] underline underline-offset-4">Forgot password?</Link></div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-[#542536] p-4 text-sm font-semibold tracking-widest text-white disabled:opacity-60">
            {busy ? "SIGNING IN..." : "SIGN IN"}
          </button>
        </form>
      </div>
    </main>
  );
}
