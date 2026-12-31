"use client";

import { useState } from "react";
import type { SiteLocale } from "@/components/use-site-language";

const copy:Record<SiteLocale,{placeholder:string;subscribe:string;thanks:string;privacy:string}> = {
 en:{placeholder:"Your email address",subscribe:"SUBSCRIBE",thanks:"Thank you — you're on the list.",privacy:"Unsubscribe at any time."},
 es:{placeholder:"Tu correo electrónico",subscribe:"SUSCRIBIRME",thanks:"¡Gracias! Ya formas parte de nuestra lista.",privacy:"Puedes darte de baja cuando quieras."},
 fr:{placeholder:"Votre adresse e-mail",subscribe:"S'INSCRIRE",thanks:"Merci, votre inscription est confirmée.",privacy:"Désinscription possible à tout moment."},
 de:{placeholder:"Ihre E-Mail-Adresse",subscribe:"ANMELDEN",thanks:"Vielen Dank — Sie sind angemeldet.",privacy:"Sie können sich jederzeit abmelden."},
 it:{placeholder:"Il tuo indirizzo email",subscribe:"ISCRIVITI",thanks:"Grazie — sei nella nostra lista.",privacy:"Puoi annullare l'iscrizione in qualsiasi momento."},
 pt:{placeholder:"O seu endereço de e-mail",subscribe:"SUBSCREVER",thanks:"Obrigado — já faz parte da nossa lista.",privacy:"Pode cancelar a inscrição quando quiser."},
 nl:{placeholder:"Je e-mailadres",subscribe:"INSCHRIJVEN",thanks:"Bedankt — je staat op onze lijst.",privacy:"Je kunt je op elk moment uitschrijven."}
};
export default function NewsletterSignup({language}:{language:SiteLocale}) {
 const [email,setEmail]=useState("");const [status,setStatus]=useState("");const [busy,setBusy]=useState(false);const t=copy[language];
 async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setStatus("");try{const response=await fetch("/api/newsletter",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,language})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Please try again.");setStatus(t.thanks);setEmail("");}catch(error){setStatus(error instanceof Error?error.message:"Please try again.");}finally{setBusy(false);}}
 return <form className="newsletter-form" onSubmit={submit}><input type="email" required maxLength={254} autoComplete="email" placeholder={t.placeholder} value={email} onChange={e=>setEmail(e.target.value)} aria-label={t.placeholder}/><button type="submit" disabled={busy}>{busy?"…":t.subscribe} ↗</button><small>{t.privacy}</small>{status&&<p role="status">{status}</p>}</form>;
}
