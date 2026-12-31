"use client";

import { useState } from "react";
import type { SiteLanguage } from "@/components/use-site-language";

export default function NewsletterSignup({language}:{language:SiteLanguage}) {
  const [email,setEmail]=useState("");
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setStatus("");
    try{
      const response=await fetch("/api/newsletter",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,language})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Please try again.");
      setStatus(language==="es"?"¡Gracias! Ya formas parte de nuestra lista.":"Thank you — you're on the list.");setEmail("");
    }catch(error){setStatus(error instanceof Error?error.message:"Please try again.");}
    finally{setBusy(false);}
  }
  return <form className="newsletter-form" onSubmit={submit}>
    <input type="email" required maxLength={254} autoComplete="email" placeholder={language==="es"?"Tu correo electrónico":"Your email address"} value={email} onChange={e=>setEmail(e.target.value)} aria-label={language==="es"?"Tu correo electrónico":"Your email address"}/>
    <button type="submit" disabled={busy}>{busy?"…":language==="es"?"SUSCRIBIRME":"SUBSCRIBE"} ↗</button>
    <small>{language==="es"?"Puedes darte de baja cuando quieras.":"Unsubscribe at any time."}</small>
    {status&&<p role="status">{status}</p>}
  </form>;
}
