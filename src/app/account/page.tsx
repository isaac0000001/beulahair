"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import type { SiteLanguage } from "@/components/use-site-language";

const COUNTRY_CODES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");

function getCountryOptions(language: SiteLanguage) {
  const locale: Record<SiteLanguage, string> = { en: "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-PT", nl: "nl-NL" };
  const names = new Intl.DisplayNames([locale[language]], { type: "region" });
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

  const translations = {
    en: { title:"My Account",login:"Login",register:"Create Account",name:"Full Name",country:"Country",email:"Email Address",password:"Password",submit:"CONTINUE",welcome:"Welcome to Beulahairs",message:"Your beauty journey starts here.",signedIn:"You are signed in as",signOut:"Sign out",passwordHint:"Use at least 12 characters.",continueShopping:"Continue shopping",verifySuccess:"Your email address has been verified.",verifyInvalid:"This verification link is invalid or has expired.",verifyUnavailable:"Email verification is temporarily unavailable.",resend:"Resend verification email",resending:"Sending…",verificationSent:"Verification email sent. Please check your inbox.",accountReady:"Your account is ready. Please check your email to verify your address.",emailNotConfigured:"Your account is ready, but email delivery is not configured yet.",welcomeBack:"Welcome back.",signedOut:"You have signed out.",connectError:"Unable to connect. Please try again.",genericError:"Something went wrong. Please try again.",logoutError:"Unable to sign out. Please try again.",resendError:"Unable to send verification email.",resendSuccess:"Verification email sent. Please check your inbox." },
    es: { title:"Mi Cuenta",login:"Iniciar sesión",register:"Crear cuenta",name:"Nombre completo",country:"País",email:"Correo electrónico",password:"Contraseña",submit:"CONTINUAR",welcome:"Bienvenida a Beulahairs",message:"Tu viaje de belleza comienza aquí.",signedIn:"Has iniciado sesión como",signOut:"Cerrar sesión",passwordHint:"Usa al menos 12 caracteres.",continueShopping:"Seguir comprando",verifySuccess:"Tu dirección de correo ha sido verificada.",verifyInvalid:"Este enlace de verificación no es válido o ha caducado.",verifyUnavailable:"La verificación del correo no está disponible temporalmente.",resend:"Reenviar correo de verificación",resending:"Enviando…",verificationSent:"Correo de verificación enviado. Revisa tu bandeja de entrada.",accountReady:"Tu cuenta está lista. Revisa tu correo para verificar la dirección.",emailNotConfigured:"Tu cuenta está lista, pero el envío de correos aún no está configurado.",welcomeBack:"Te damos la bienvenida.",signedOut:"Has cerrado sesión.",connectError:"No se pudo conectar. Inténtalo de nuevo.",genericError:"Algo salió mal. Inténtalo de nuevo.",logoutError:"No se pudo cerrar sesión. Inténtalo de nuevo.",resendError:"No se pudo enviar el correo de verificación.",resendSuccess:"Correo de verificación enviado. Revisa tu bandeja de entrada." },
    fr: { title:"Mon compte",login:"Connexion",register:"Créer un compte",name:"Nom complet",country:"Pays",email:"Adresse e-mail",password:"Mot de passe",submit:"CONTINUER",welcome:"Bienvenue chez Beulahairs",message:"Votre parcours beauté commence ici.",signedIn:"Vous êtes connecté(e) en tant que",signOut:"Se déconnecter",passwordHint:"Utilisez au moins 12 caractères.",continueShopping:"Continuer vos achats",verifySuccess:"Votre adresse e-mail a été vérifiée.",verifyInvalid:"Ce lien de vérification est invalide ou a expiré.",verifyUnavailable:"La vérification de l’e-mail est temporairement indisponible.",resend:"Renvoyer l’e-mail de vérification",resending:"Envoi…",verificationSent:"E-mail de vérification envoyé. Consultez votre boîte de réception.",accountReady:"Votre compte est prêt. Vérifiez votre adresse e-mail.",emailNotConfigured:"Votre compte est prêt, mais l’envoi d’e-mails n’est pas encore configuré.",welcomeBack:"Heureux de vous revoir.",signedOut:"Vous êtes déconnecté(e).",connectError:"Connexion impossible. Veuillez réessayer.",genericError:"Une erreur s’est produite. Veuillez réessayer.",logoutError:"Déconnexion impossible. Veuillez réessayer.",resendError:"Impossible d’envoyer l’e-mail de vérification.",resendSuccess:"E-mail de vérification envoyé. Consultez votre boîte de réception." },
    de: { title:"Mein Konto",login:"Anmelden",register:"Konto erstellen",name:"Vollständiger Name",country:"Land",email:"E-Mail-Adresse",password:"Passwort",submit:"WEITER",welcome:"Willkommen bei Beulahairs",message:"Ihre Beauty-Reise beginnt hier.",signedIn:"Sie sind angemeldet als",signOut:"Abmelden",passwordHint:"Mindestens 12 Zeichen verwenden.",continueShopping:"Weiter einkaufen",verifySuccess:"Ihre E-Mail-Adresse wurde bestätigt.",verifyInvalid:"Dieser Bestätigungslink ist ungültig oder abgelaufen.",verifyUnavailable:"Die E-Mail-Bestätigung ist vorübergehend nicht verfügbar.",resend:"Bestätigungs-E-Mail erneut senden",resending:"Wird gesendet…",verificationSent:"Bestätigungs-E-Mail gesendet. Bitte prüfen Sie Ihren Posteingang.",accountReady:"Ihr Konto ist bereit. Bitte bestätigen Sie Ihre E-Mail-Adresse.",emailNotConfigured:"Ihr Konto ist bereit, aber der E-Mail-Versand ist noch nicht eingerichtet.",welcomeBack:"Willkommen zurück.",signedOut:"Sie wurden abgemeldet.",connectError:"Verbindung nicht möglich. Bitte versuchen Sie es erneut.",genericError:"Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.",logoutError:"Abmeldung nicht möglich. Bitte versuchen Sie es erneut.",resendError:"Bestätigungs-E-Mail konnte nicht gesendet werden.",resendSuccess:"Bestätigungs-E-Mail gesendet. Bitte prüfen Sie Ihren Posteingang." },
    it: { title:"Il mio account",login:"Accedi",register:"Crea account",name:"Nome completo",country:"Paese",email:"Indirizzo e-mail",password:"Password",submit:"CONTINUA",welcome:"Benvenuta su Beulahairs",message:"Il tuo percorso di bellezza inizia qui.",signedIn:"Hai effettuato l’accesso come",signOut:"Esci",passwordHint:"Usa almeno 12 caratteri.",continueShopping:"Continua gli acquisti",verifySuccess:"Il tuo indirizzo e-mail è stato verificato.",verifyInvalid:"Questo link di verifica non è valido o è scaduto.",verifyUnavailable:"La verifica dell’e-mail non è temporaneamente disponibile.",resend:"Invia di nuovo l’e-mail di verifica",resending:"Invio…",verificationSent:"E-mail di verifica inviata. Controlla la posta in arrivo.",accountReady:"Il tuo account è pronto. Verifica il tuo indirizzo e-mail.",emailNotConfigured:"Il tuo account è pronto, ma l’invio delle e-mail non è ancora configurato.",welcomeBack:"Bentornata.",signedOut:"Hai effettuato la disconnessione.",connectError:"Impossibile connettersi. Riprova.",genericError:"Si è verificato un errore. Riprova.",logoutError:"Impossibile uscire. Riprova.",resendError:"Impossibile inviare l’e-mail di verifica.",resendSuccess:"E-mail di verifica inviata. Controlla la posta in arrivo." },
    pt: { title:"Minha conta",login:"Entrar",register:"Criar conta",name:"Nome completo",country:"País",email:"Endereço de e-mail",password:"Palavra-passe",submit:"CONTINUAR",welcome:"Bem-vinda à Beulahairs",message:"A sua jornada de beleza começa aqui.",signedIn:"Sessão iniciada como",signOut:"Terminar sessão",passwordHint:"Use pelo menos 12 caracteres.",continueShopping:"Continuar a comprar",verifySuccess:"O seu endereço de e-mail foi verificado.",verifyInvalid:"Este link de verificação é inválido ou expirou.",verifyUnavailable:"A verificação de e-mail está temporariamente indisponível.",resend:"Reenviar e-mail de verificação",resending:"A enviar…",verificationSent:"E-mail de verificação enviado. Consulte a sua caixa de entrada.",accountReady:"A sua conta está pronta. Verifique o seu endereço de e-mail.",emailNotConfigured:"A sua conta está pronta, mas o envio de e-mails ainda não está configurado.",welcomeBack:"Bem-vinda de volta.",signedOut:"A sessão foi terminada.",connectError:"Não foi possível ligar. Tente novamente.",genericError:"Ocorreu um erro. Tente novamente.",logoutError:"Não foi possível terminar a sessão. Tente novamente.",resendError:"Não foi possível enviar o e-mail de verificação.",resendSuccess:"E-mail de verificação enviado. Consulte a sua caixa de entrada." },
    nl: { title:"Mijn account",login:"Inloggen",register:"Account aanmaken",name:"Volledige naam",country:"Land",email:"E-mailadres",password:"Wachtwoord",submit:"DOORGAAN",welcome:"Welkom bij Beulahairs",message:"Jouw beautyreis begint hier.",signedIn:"Je bent ingelogd als",signOut:"Uitloggen",passwordHint:"Gebruik minimaal 12 tekens.",continueShopping:"Verder winkelen",verifySuccess:"Je e-mailadres is bevestigd.",verifyInvalid:"Deze verificatielink is ongeldig of verlopen.",verifyUnavailable:"E-mailverificatie is tijdelijk niet beschikbaar.",resend:"Verificatie-e-mail opnieuw versturen",resending:"Verzenden…",verificationSent:"Verificatie-e-mail verzonden. Controleer je inbox.",accountReady:"Je account is klaar. Bevestig je e-mailadres.",emailNotConfigured:"Je account is klaar, maar e-mailbezorging is nog niet ingesteld.",welcomeBack:"Welkom terug.",signedOut:"Je bent uitgelogd.",connectError:"Verbinding mislukt. Probeer het opnieuw.",genericError:"Er is iets misgegaan. Probeer het opnieuw.",logoutError:"Uitloggen is niet gelukt. Probeer het opnieuw.",resendError:"Verificatie-e-mail kon niet worden verzonden.",resendSuccess:"Verificatie-e-mail verzonden. Controleer je inbox." },
  } as const;
  const t = translations[language];

  useEffect(() => {
    const verification = new URLSearchParams(window.location.search).get("verification");
    if (verification === "success") setNotice(t.verifySuccess);
    else if (verification === "invalid") setError(t.verifyInvalid);
    else if (verification === "unavailable") setError(t.verifyUnavailable);
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (active && data.authenticated && data.customer) {
          setCustomer(data.customer as Customer);
          if (!window.localStorage.getItem("beulahairs_language") && ["en", "es", "fr", "de", "it", "pt", "nl"].includes(data.customer.preferredLanguage)) setLanguage(data.customer.preferredLanguage);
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
        setError(data.error || t.genericError);
        return;
      }

      setCustomer(data.customer as Customer);
      setForm({ name: "", email: "", password: "", country: "ES" });
      setNotice(mode === "register"
        ? (data.verificationEmailSent
            ? t.accountReady
            : t.emailNotConfigured)
        : t.welcomeBack);
    } catch {
      setError(t.connectError);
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
      if (!response.ok) throw new Error(data.error || t.resendError);
      setNotice(t.resendSuccess);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.resendError);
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
      setNotice(t.signedOut);
    } catch {
      setError(t.logoutError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2]">
      <SiteHeader />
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
                  {resending ? t.resending : t.resend}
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
