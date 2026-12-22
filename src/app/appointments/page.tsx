"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

export default function AppointmentsPage() {
  const [language,setLanguage]=useState<"en"|"es">("en");
  const [form,setForm]=useState({name:"",email:"",phone:"",country:"Spain",service:"Wig installation",date:"",time:"",notes:""});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState(false);
  const t=language==="en"
    ? {title:"Book an Appointment",intro:"Tell us about the service you need. Our team will contact you to confirm your booking.",name:"Full name",email:"Email address",phone:"Phone / WhatsApp number",country:"Country",service:"Service",date:"Preferred date",time:"Preferred time",notes:"Additional information",submit:"REQUEST APPOINTMENT",success:"Your appointment request has been received.",message:"Our team will contact you to confirm availability.",back:"Return home"}
    : {title:"Reservar una Cita",intro:"Cuéntanos qué servicio necesitas. Nuestro equipo se pondrá en contacto para confirmar tu reserva.",name:"Nombre completo",email:"Correo electrónico",phone:"Teléfono / WhatsApp",country:"País",service:"Servicio",date:"Fecha preferida",time:"Hora preferida",notes:"Información adicional",submit:"SOLICITAR CITA",success:"Hemos recibido tu solicitud de cita.",message:"Nuestro equipo se pondrá en contacto para confirmar disponibilidad.",back:"Volver al inicio"};
  async function submit(event:FormEvent) {
    event.preventDefault();setBusy(true);setError("");
    try {
      const localDate=new Date(form.date+"T"+form.time+":00");
      const response=await fetch("/api/appointments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,appointmentAt:localDate.toISOString()})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Unable to request appointment.");
      setSuccess(true);
    } catch(e) {setError(e instanceof Error?e.message:"Unable to request appointment.");}
    finally {setBusy(false);}
  }
  const today=new Date().toLocaleDateString("en-CA");
  return <main className="min-h-screen bg-[#FAF7F2] px-5 py-12">
    <div className="mx-auto max-w-2xl">
      <div className="flex justify-between"><Link href="/" className="text-sm text-[#542536]">← Beulahairs</Link><button onClick={()=>setLanguage(language==="en"?"es":"en")} className="text-sm text-[#542536]">{language==="en"?"ESPAÑOL":"ENGLISH"}</button></div>
      <p className="mt-8 text-sm uppercase tracking-widest text-[#C6A15B]">Luxury hair experience</p>
      <h1 className="mt-3 font-serif text-4xl text-[#542536]">{t.title}</h1>
      <p className="mt-3 text-gray-600">{t.intro}</p>
      {success?<div className="mt-8 rounded-xl border border-[#E8D8C3] bg-white p-8"><h2 className="text-2xl font-semibold">{t.success}</h2><p className="mt-3 text-gray-600">{t.message}</p><Link href="/" className="mt-6 inline-block text-[#542536] underline">{t.back}</Link></div>:
      <form onSubmit={submit} className="mt-8 space-y-4 rounded-xl border border-[#E8D8C3] bg-white p-6">
        <input required maxLength={160} placeholder={t.name} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="w-full rounded-lg border p-3"/>
        <input required type="email" placeholder={t.email} value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="w-full rounded-lg border p-3"/>
        <input required type="tel" placeholder={t.phone} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="w-full rounded-lg border p-3"/>
        <label className="block text-sm">{t.country}</label><select value={form.country} onChange={e=>setForm({...form,country:e.target.value})} className="w-full rounded-lg border bg-white p-3"><option>Spain</option><option>Nigeria</option></select>
        <label className="block text-sm">{t.service}</label><select value={form.service} onChange={e=>setForm({...form,service:e.target.value})} className="w-full rounded-lg border bg-white p-3"><option>Wig installation</option><option>Hair styling</option><option>Hair treatment</option><option>Hair consultation</option><option>Hair extensions</option><option>Other</option></select>
        <label className="block text-sm">{t.date}</label><input required type="date" min={today} value={form.date} onChange={e=>setForm({...form,date:e.target.value})} className="w-full rounded-lg border p-3"/>
        <label className="block text-sm">{t.time}</label><input required type="time" value={form.time} onChange={e=>setForm({...form,time:e.target.value})} className="w-full rounded-lg border p-3"/>
        <textarea placeholder={t.notes} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} className="w-full rounded-lg border p-3" rows={4}/>
        {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-[#542536] p-4 font-medium text-white disabled:opacity-60">{busy?"SENDING…":t.submit}</button>
      </form>}
    </div>
  </main>;
}
