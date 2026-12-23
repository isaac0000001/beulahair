"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";

const COUNTRY_CODES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");

function getCountryOptions(language: "en" | "es") {
  const names = new Intl.DisplayNames([language === "es" ? "es" : "en"], { type: "region" });
  return COUNTRY_CODES.map((code) => ({ code, name: names.of(code) || code })).sort((a, b) => a.name.localeCompare(b.name, language));
}

type Customer = {
  id: string;
  fullName: string;
  email: string;
  preferredLanguage: "en" | "es";
  emailVerified?: boolean;
};

export default function AccountPage() {
  const [language, setLanguage] = useSiteLanguage("en");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", country: "ES" });
  const countries = getCountryOptions(language);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resending, setResending] = useState(false);

  const t = language === "en" ? {
    title: "My Account",
    login: "Login",
    register: "Create Account",
    name: "Full Name",
    country: "Country",
    email: "Email Address",
    password: "Password",
    submit: "CONTINUE",
    welcome: "Welcome to Beulahairs",
    message: "Your beauty journey starts here.",
    signedIn: "You are signed in as",
    signOut: "Sign out",
    passwordHint: "Use at least 12 characters.",
    continueShopping: "Continue shopping",
  } : {
    title: "Mi Cuenta",
    login: "Iniciar Sesión",
    register: "Crear Cuenta",
    name: "Nombre Completo",
    country: "País",
    email: "Correo Electrónico",
    password: "Contraseña",
    submit: "CONTINUAR",
    welcome: "Bienvenida a Beulahairs",
    message: "Tu viaje de belleza comienza aquí.",
    signedIn: "Has iniciado sesión como",
    signOut: "Cerrar sesión",
    passwordHint: "Usa al menos 12 caracteres.",
    continueShopping: "Seguir comprando",
  };

  useEffect(() => {
    const verification = new URLSearchParams(window.location.search).get("verification");
    if (verification === "success") setNotice("Your email address has been verified.");
    else if (verification === "invalid") setError("This verification link is invalid or has expired.");
    else if (verification === "unavailable") setError("Email verification is temporarily unavailable.");
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (active && data.authenticated && data.customer) {
          setCustomer(data.customer as Customer);
          setLanguage(data.customer.preferredLanguage === "es" ? "es" : "en");
        }
      })
      .catch(() => {
        // The account form remains available if the session check is temporarily unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload = mode === "register"
        ? {
            fullName: form.name,
            email: form.email,
            password: form.password,
            preferredLanguage: language,
            country: form.country,
          }
        : { email: form.email, password: form.password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || (language === "en" ? "Something went wrong. Please try again." : "Algo salió mal. Inténtalo de nuevo."));
        return;
      }

      setCustomer(data.customer as Customer);
      setForm({ name: "", email: "", password: "", country: "ES" });
      setNotice(mode === "register"
        ? (data.verificationEmailSent
            ? (language === "en" ? "Your account is ready. Please check your email to verify your address." : "Tu cuenta está lista. Revisa tu correo para verificar la dirección.")
            : (language === "en" ? "Your account is ready, but email delivery is not configured yet." : "Tu cuenta está lista, pero el envío de correos aún no está configurado."))
        : (language === "en" ? "Welcome back." : "Te damos la bienvenida."));
    } catch {
      setError(language === "en" ? "Unable to connect. Please try again." : "No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }


  async function resendVerification() {
    setResending(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/auth/resend-verification", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send verification email.");
      setNotice(language === "en" ? "Verification email sent. Please check your inbox." : "Correo de verificación enviado. Revisa tu bandeja de entrada.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send verification email.");
    } finally {
      setResending(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      setCustomer(null);
      setNotice(language === "en" ? "You have signed out." : "Has cerrado sesión.");
    } catch {
      setError(language === "en" ? "Unable to sign out. Please try again." : "No se pudo cerrar sesión. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2]">
      <SiteHeader />
      <div className="flex justify-end px-6 pt-4">
        <button type="button" onClick={() => setLanguage(language === "en" ? "es" : "en")} className="border border-[#cdbdb2] px-3 py-2 text-xs text-[#512333]">
          {language === "en" ? "ESPAÑOL" : "ENGLISH"}
        </button>
      </div>

      <section className="max-w-lg mx-auto px-6 py-20">
        <div className="bg-white p-8 md:p-12 shadow-sm">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-serif text-[#542536]">{t.title}</h1>
            <p className="mt-4 text-gray-500">{t.welcome}</p>
            <p className="text-sm text-gray-400 mt-2">{t.message}</p>
          </div>

          {error && (
            <p role="alert" className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-800">
              {notice}
            </p>
          )}

          {customer ? (
            <div className="text-center">
              <p className="text-gray-600">{t.signedIn}</p>
              <p className="mt-2 font-medium text-[#542536]">{customer.fullName}</p>
              <p className="text-sm text-gray-500">{customer.email}</p>
              {!customer.emailVerified && (
                <button type="button" onClick={resendVerification} disabled={resending} className="mt-5 w-full border border-[#542536] py-3 text-sm text-[#542536] disabled:opacity-60">
                  {resending ? "..." : (language === "en" ? "Resend verification email" : "Reenviar correo de verificación")}
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                disabled={busy}
                className="mt-8 w-full bg-[#542536] text-white py-5 tracking-widest disabled:opacity-60"
              >
                {busy ? "..." : t.signOut}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 mb-8 border-b">
                <button
                  type="button"
                  onClick={() => { setMode("login"); setError(""); setNotice(""); }}
                  className={`py-4 ${mode === "login" ? "border-b-2 border-[#542536] text-[#542536]" : "text-gray-400"}`}
                >
                  {t.login}
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("register"); setError(""); setNotice(""); }}
                  className={`py-4 ${mode === "register" ? "border-b-2 border-[#542536] text-[#542536]" : "text-gray-400"}`}
                >
                  {t.register}
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {mode === "register" && (
                  <div>
                    <label htmlFor="account-name" className="block text-sm mb-2">{t.name}</label>
                    <input
                      id="account-name"
                      required
                      maxLength={160}
                      autoComplete="name"
                      value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })}
                      className="w-full border p-4"
                    />
                  </div>
                )}

                {mode === "register" && (
                  <div>
                    <label htmlFor="account-country" className="block text-sm mb-2">{t.country}</label>
                    <select
                      id="account-country"
                      required
                      autoComplete="country-name"
                      value={form.country}
                      onChange={(event) => setForm({ ...form, country: event.target.value })}
                      className="w-full border bg-white p-4"
                    >
                      {countries.map((country) => (
                        <option key={country.code} value={country.code}>{country.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label htmlFor="account-email" className="block text-sm mb-2">{t.email}</label>
                  <input
                    id="account-email"
                    required
                    type="email"
                    maxLength={254}
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                    className="w-full border p-4"
                  />
                </div>

                <div>
                  <label htmlFor="account-password" className="block text-sm mb-2">{t.password}</label>
                  <input
                    id="account-password"
                    required
                    type="password"
                    minLength={12}
                    maxLength={128}
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                    className="w-full border p-4"
                  />
                  {mode === "register" && <p className="mt-2 text-xs text-gray-500">{t.passwordHint}</p>}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-[#542536] text-white py-5 tracking-widest disabled:opacity-60"
                >
                  {busy ? "..." : t.submit}
                </button>
              </form>
            </>
          )}

          <div className="text-center mt-8">
            <Link href="/shop" className="text-sm text-[#542536]">{t.continueShopping}</Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#542536] text-white text-center p-8">
        BEULAHAIRS © 2026
      </footer>
    </main>
  );
}
