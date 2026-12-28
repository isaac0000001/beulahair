"use client";

import type { SiteLanguage } from "@/components/use-site-language";

const unavailableMessage: Record<SiteLanguage, string> = {
  en: "Newsletter sign-up is temporarily unavailable while email confirmation and unsubscribe controls are being completed.",
  es: "La suscripción al boletín no está disponible temporalmente mientras completamos la confirmación por correo y la opción para darse de baja.",
  fr: "L’inscription à la newsletter est temporairement indisponible pendant la mise en place de la confirmation par e-mail et du désabonnement.",
  de: "Die Newsletter-Anmeldung ist vorübergehend nicht verfügbar, bis E-Mail-Bestätigung und Abmeldung eingerichtet sind.",
  it: "L’iscrizione alla newsletter non è temporaneamente disponibile mentre completiamo la conferma via e-mail e la cancellazione.",
  pt: "A inscrição na newsletter está temporariamente indisponível enquanto concluímos a confirmação por e-mail e o cancelamento da subscrição.",
  nl: "Aanmelden voor de nieuwsbrief is tijdelijk niet beschikbaar terwijl we e-mailbevestiging en afmelden afronden.",
};

export default function NewsletterSignup({ language }: { language: SiteLanguage }) {
  return <p className="newsletter-unavailable" role="status">{unavailableMessage[language] || unavailableMessage.en}</p>;
}
