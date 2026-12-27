"use client";

import { useCallback, useEffect, useState } from "react";

type MfaStatus = {
  available: boolean;
  enabled: boolean;
  pending: boolean;
  message?: string;
};

export default function AdminMfaManagement() {
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [secret, setSecret] = useState("");
  const [otpauthUri, setOtpauthUri] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/mfa/enrol", { cache: "no-store" });
      const data = await response.json();
      setStatus(data);
    } catch {
      setStatus({ available: false, enabled: false, pending: false, message: "Could not check MFA availability." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function request(action: "start" | "confirm") {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/mfa/enrol", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, password, code }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "MFA request failed.");
      if (action === "start") {
        setSecret(data.secret);
        setOtpauthUri(data.otpauthUri);
        setNotice("Authenticator secret created. Add it to your authenticator app, then confirm with a current code.");
      } else {
        setRecoveryCodes(Array.isArray(data.recoveryCodes) ? data.recoveryCodes : []);
        setSecret("");
        setOtpauthUri("");
        setCode("");
        setPassword("");
        setNotice(data.message || "MFA enabled.");
        await refresh();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "MFA request failed.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Copied to clipboard. Keep it somewhere private.");
    } catch {
      setError("Clipboard access is unavailable. Select and copy the text manually.");
    }
  }

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-[#D8E9B6] bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[3px] text-[#789B45]">Stronger sign-in</p>
        <h2 className="mt-1 font-serif text-2xl text-[#30451F]">Authenticator app</h2>
        {loading ? <p className="mt-3 text-sm text-gray-600">Checking MFA status…</p> : !status?.available ? (
          <p className="mt-3 text-sm leading-6 text-gray-600">{status?.message || "MFA setup is not available on this deployment yet."}</p>
        ) : status.enabled ? (
          <div className="mt-3 space-y-2">
            <p className="font-semibold text-[#526F31]">Authenticator MFA is enabled for this account.</p>
            <p className="text-sm leading-6 text-gray-600">Keep your authenticator app available. Recovery codes are only shown immediately after setup and cannot be retrieved here.</p>
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            <p className="text-sm leading-6 text-gray-600">MFA is optional and is not active until you complete setup. You will need an authenticator app that supports standard six-digit time-based codes. Your current password is required to begin and confirm enrolment.</p>
            <label className="block text-sm font-medium text-gray-700">Current administrator password
              <input type="password" autoComplete="current-password" maxLength={128} value={password} onChange={event => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border p-3" />
            </label>
            {!secret ? (
              <button type="button" disabled={busy || !password} onClick={() => void request("start")} className="rounded-lg bg-[#526F31] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Preparing…" : "Start MFA setup"}</button>
            ) : (
              <div className="space-y-4 rounded-lg bg-[#F7FAF1] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#30451F]">1. Add this account to your authenticator app</p>
                  <p className="mt-1 break-all rounded border bg-white p-3 font-mono text-sm">{secret}</p>
                  <button type="button" onClick={() => void copy(secret)} className="mt-2 text-sm font-semibold text-[#526F31] underline">Copy setup key</button>
                  <p className="mt-2 text-xs leading-5 text-gray-600">This key is sensitive. Do not send it to anyone or store it in an ordinary message.</p>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-medium text-[#526F31]">Show authenticator setup URI</summary>
                    <p className="mt-2 break-all rounded border bg-white p-3 text-xs">{otpauthUri}</p>
                    <button type="button" onClick={() => void copy(otpauthUri)} className="mt-2 text-sm font-semibold text-[#526F31] underline">Copy setup URI</button>
                  </details>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#30451F]">2. Confirm the authenticator</p>
                  <label className="mt-2 block text-sm font-medium">Current six-digit code
                    <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} className="mt-1 w-full rounded-lg border bg-white p-3 font-mono tracking-[0.3em]" />
                  </label>
                  <button type="button" disabled={busy || code.length !== 6 || !password} onClick={() => void request("confirm")} className="mt-3 rounded-lg bg-[#526F31] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Verifying…" : "Confirm and enable MFA"}</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {recoveryCodes.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5">
          <h3 className="font-semibold text-amber-950">Save your one-time recovery codes now</h3>
          <p className="mt-2 text-sm leading-6 text-amber-900">Each code can be used once if you cannot access your authenticator. This is the only time these codes will be displayed. Store them offline in a secure place.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-white p-3 font-mono text-sm">
            {recoveryCodes.map(item => <span key={item}>{item}</span>)}
          </div>
          <button type="button" onClick={() => void copy(recoveryCodes.join("\n"))} className="mt-3 rounded-lg border border-amber-500 px-4 py-2 text-sm font-semibold text-amber-950">Copy recovery codes</button>
          <button type="button" onClick={() => setRecoveryCodes([])} className="ml-2 mt-3 rounded-lg bg-amber-900 px-4 py-2 text-sm font-semibold text-white">I have saved them</button>
        </div>
      )}
    </section>
  );
}
