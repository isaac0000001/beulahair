"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function ContactPage() {
  const [language,setLanguage]=useState<"en"|"es">("en");
  const [sent,setSent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const t=language==="en"
    ? {title:"Contact Beulahairs",intro:"Send us a question about our products, salon services or orders.",name:"Your name",email:"Email address",phone:"Phone / WhatsApp number",topic:"Enquiry type",message:"How can we help?",send:"Send message",success:"Thank you. Your message has been received.",failure:"We could not send your message. Please try again."}
    : {title:"Contactar con Beulahairs",intro:"Envíanos una pregunta sobre nuestros productos, servicios de salón o pedidos.",name:"Tu nombre",email:"Correo electrónico",phone:"Teléfono / WhatsApp",topic:"Tipo de consulta",message:"¿Cómo podemos ayudarte?",send:"Enviar mensaje",success:"Gracias. Hemos recibido tu mensaje.",failure:"No se pudo enviar tu mensaje. Inténtalo de nuevo."};
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError("");
    const data=new FormData(event.currentTarget);
    const payload=Object.fromEntries(data.entries());
    try {
      const response=await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error||t.failure);
      setSent(true);
    } catch(e) {setError(e instanceof Error?e.message:t.failure);}
    finally {setBusy(false);}
  }
  return <main className="min-h-screen bg-[#FAF7F2] px-5 py-12">
    <div className="mx-auto max-w-2xl">
      <div className="flex justify-between"><Link href="/" className="text-sm text-[#542536]">← Beulahairs home</Link><button onClick={()=>setLanguage(language==="en"?"es":"en")} className="text-sm text-[#542536]">{language==="en"?"ESPAÑOL":"ENGLISH"}</button></div>
      <p className="mt-8 text-sm uppercase tracking-widest text-[#C6A15B]">We are here to help</p>
      <h1 className="mt-3 font-serif text-4xl text-[#542536]">{t.title}</h1>
      <p className="mt-3 text-gray-600">{t.intro}</p>
      {sent?<div className="mt-8 rounded-xl bg-white p-8">{t.success}</div>:
      <form onSubmit={submit} className="mt-8 space-y-4 rounded-xl border border-[#E8D8C3] bg-white p-6">
        <input required name="name" maxLength={160} placeholder={t.name} className="w-full rounded-lg border p-3"/>
        <input required type="email" name="email" placeholder={t.email} className="w-full rounded-lg border p-3"/>
        <input name="phone" maxLength={40} placeholder={t.phone} className="w-full rounded-lg border p-3"/>
        <select name="topic" className="w-full rounded-lg border bg-white p-3"><option>Product enquiry</option><option>Order enquiry</option><option>Appointment</option><option>Other</option></select>
        <textarea required name="message" minLength={5} maxLength={5000} placeholder={t.message} rows={5} className="w-full rounded-lg border p-3"/>
        {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-[#542536] p-4 text-white disabled:opacity-60">{busy?"SENDING…":t.send}</button>
      </form>}
    </div>
  </main>;
}
