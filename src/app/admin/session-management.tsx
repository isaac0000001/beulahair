"use client";

import { useCallback, useEffect, useState } from "react";

type AdminSession = {
  id: string;
  created_at: string;
  expires_at: string;
  is_current: boolean;
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
}

export default function AdminSessionManagement() {
  const [sessions, setSessions] = useState<AdminSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/sessions", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load sessions.");
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load sessions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadSessions(); }, [loadSessions]);

  async function revokeOthers() {
    if (!window.confirm("Sign out all other administrator sessions? This device will remain signed in.")) return;
    setRevoking(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/sessions", { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not revoke other sessions.");
      setNotice(`${Number(data.revokedCount) || 0} other session(s) revoked. This session remains active.`);
      await loadSessions();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not revoke other sessions.");
    } finally {
      setRevoking(false);
    }
  }

  return (
    <section className="space-y-5">
      <div className="rounded-xl border border-[#D8E9B6] bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[3px] text-[#789B45]">Account protection</p>
        <h2 className="mt-1 font-serif text-2xl text-[#30451F]">Administrator sessions</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">Review active sign-ins for your administrator account. If you do not recognise another session, revoke all other sessions. Your current session will remain signed in.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => void loadSessions()} disabled={loading || revoking} className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50">Refresh sessions</button>
          <button type="button" onClick={() => void revokeOthers()} disabled={loading || revoking || sessions.filter(session => !session.is_current).length === 0} className="rounded-lg bg-[#526F31] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{revoking ? "Revoking…" : "Sign out other sessions"}</button>
        </div>
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {loading ? <p className="rounded-xl bg-white p-5 text-sm text-gray-600">Loading sessions…</p> : (
        <div className="space-y-3">
          {sessions.map(session => (
            <article key={session.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8D8C3] bg-white p-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-[#30451F]">{session.is_current ? "This device · Current session" : "Other administrator session"}</p>
                  {session.is_current && <span className="rounded-full bg-[#EFF7E3] px-2 py-1 text-xs font-semibold text-[#526F31]">Current</span>}
                </div>
                <p className="mt-1 text-sm text-gray-600">Signed in: {formatDate(session.created_at)}</p>
                <p className="text-sm text-gray-600">Expires: {formatDate(session.expires_at)}</p>
              </div>
            </article>
          ))}
          {!sessions.length && <p className="rounded-xl bg-white p-5 text-sm text-gray-600">No active sessions were found for this administrator account.</p>}
        </div>
      )}
      <p className="text-xs leading-5 text-gray-500">For privacy, this view does not collect or display IP addresses, device fingerprints, or browser details. Session timestamps are the information currently stored by the application.</p>
    </section>
  );
}
