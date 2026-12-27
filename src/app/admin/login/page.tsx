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
  const [mfaRequired, setMfaRequired] = useState(false);
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [code, setCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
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
      if (data.mfaRequired) {
        setMfaRequired(true);
        setPassword("");
        setError("");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyMfa(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(useRecoveryCode ? { recoveryCode } : { code }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Multi-factor verification failed.");
      router.replace("/admin");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Multi-factor verification failed.");
    } finally {
      setBusy(false);
    }
  }

  function restartSignIn() {
    setMfaRequired(false);
    setUseRecoveryCode(false);
    setCode("");
    setRecoveryCode("");
    setPassword("");
    setError("");
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2] px-5 py-16">
      <div className="mx-auto max-w-md rounded-2xl border border-[#E8D8C3] bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm text-[#542536]">← Beulahairs website</Link>
        <p className="mt-8 text-xs uppercase tracking-[4px] text-[#C6A15B]">Secure access</p>
        <h1 className="mt-3 font-serif text-3xl text-[#542536]">Administrator sign in</h1>
        <p className="mt-3 text-sm text-gray-600">This area is restricted to authorised Beulahairs staff.</p>

        {!mfaRequired ? (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="block text-sm">Email address
              <input required type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border p-3" />
            </label>
            <label className="block text-sm">Password
              <div className="relative mt-1">
                <input required type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} className="w-full rounded-lg border p-3 pr-12" />
                <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500 hover:text-[#526F31]">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>
              </div>
            </label>
            <div className="text-right"><Link href="/admin/forgot-password" className="text-sm font-medium text-[#526F31] underline underline-offset-4">Forgot password?</Link></div>
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="w-full rounded-lg bg-[#542536] p-4 text-sm font-semibold tracking-widest text-white disabled:opacity-60">{busy ? "SIGNING IN..." : "SIGN IN"}</button>
          </form>
        ) : (
          <form onSubmit={verifyMfa} className="mt-8 space-y-4">
            <div className="rounded-lg bg-[#F7FAF1] p-4">
              <h2 className="font-semibold text-[#30451F]">Verify your identity</h2>
              <p className="mt-1 text-sm leading-6 text-gray-600">Your password was accepted. Enter a current authenticator code to finish signing in.</p>
            </div>
            {!useRecoveryCode ? (
              <label className="block text-sm">Six-digit authenticator code
                <input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} className="mt-1 w-full rounded-lg border p-3 font-mono tracking-[0.4em]" />
              </label>
            ) : (
              <label className="block text-sm">One-time recovery code
                <input required autoComplete="off" maxLength={24} value={recoveryCode} onChange={event => setRecoveryCode(event.target.value.toUpperCase())} className="mt-1 w-full rounded-lg border p-3 font-mono" />
              </label>
            )}
            <button disabled={busy || (useRecoveryCode ? !recoveryCode.trim() : code.length !== 6)} className="w-full rounded-lg bg-[#542536] p-4 text-sm font-semibold tracking-widest text-white disabled:opacity-60">{busy ? "VERIFYING..." : "VERIFY AND SIGN IN"}</button>
            <button type="button" onClick={() => { setUseRecoveryCode(value => !value); setCode(""); setRecoveryCode(""); setError(""); }} className="w-full text-sm font-medium text-[#526F31] underline underline-offset-4">{useRecoveryCode ? "Use authenticator app instead" : "Use a recovery code instead"}</button>
            <button type="button" onClick={restartSignIn} className="w-full text-sm text-gray-500 underline underline-offset-4">Start sign-in again</button>
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          </form>
        )}
      </div>
    </main>
  );
}
