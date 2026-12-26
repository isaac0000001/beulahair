"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import { FormEvent, useState } from "react";
import SiteHeader from "@/components/site-header";

export default function ContactPage() {
  const [language,setLanguage]=useSiteLanguage("en");
  const [sent,setSent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const t = ({
    en:{title:"Contact Beulahairs",intro:"Send us a question about our products, salon services or orders.",name:"Your name",email:"Email address",phone:"Phone / WhatsApp number",topic:"Enquiry type",message:"How can we help?",send:"Send message",success:"Thank you. Your message has been received.",failure:"We could not send your message. Please try again.",eyebrow:"WE ARE HERE TO HELP",sending:"SENDING…",topics:["Product enquiry","Order enquiry","Appointment","Other"]},
    es:{title:"Contactar con Beulahairs",intro:"Envíanos una pregunta sobre nuestros productos, servicios de salón o pedidos.",name:"Tu nombre",email:"Correo electrónico",phone:"Teléfono / WhatsApp",topic:"Tipo de consulta",message:"¿Cómo podemos ayudarte?",send:"Enviar mensaje",success:"Gracias. Hemos recibido tu mensaje.",failure:"No se pudo enviar tu mensaje. Inténtalo de nuevo.",eyebrow:"ESTAMOS AQUÍ PARA AYUDARTE",sending:"ENVIANDO…",topics:["Consulta sobre productos","Consulta sobre pedidos","Cita","Otro"]},
    fr:{title:"Contacter Beulahairs",intro:"Posez-nous vos questions sur nos produits, nos services de salon ou vos commandes.",name:"Votre nom",email:"Adresse e-mail",phone:"Téléphone / WhatsApp",topic:"Type de demande",message:"Comment pouvons-nous vous aider ?",send:"Envoyer le message",success:"Merci. Votre message a bien été reçu.",failure:"Nous n'avons pas pu envoyer votre message. Veuillez réessayer.",eyebrow:"NOUS SOMMES À VOTRE ÉCOUTE",sending:"ENVOI…",topics:["Question sur un produit","Question sur une commande","Rendez-vous","Autre"]},
    de:{title:"Beulahairs kontaktieren",intro:"Senden Sie uns eine Frage zu unseren Produkten, Salonleistungen oder Bestellungen.",name:"Ihr Name",email:"E-Mail-Adresse",phone:"Telefon / WhatsApp",topic:"Art der Anfrage",message:"Wie können wir helfen?",send:"Nachricht senden",success:"Vielen Dank. Ihre Nachricht ist eingegangen.",failure:"Ihre Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut.",eyebrow:"WIR HELFEN IHNEN GERNE",sending:"WIRD GESENDET…",topics:["Produktanfrage","Bestellanfrage","Termin","Sonstiges"]},
    it:{title:"Contatta Beulahairs",intro:"Inviaci una domanda sui prodotti, sui servizi del salone o sui tuoi ordini.",name:"Il tuo nome",email:"Indirizzo email",phone:"Telefono / WhatsApp",topic:"Tipo di richiesta",message:"Come possiamo aiutarti?",send:"Invia messaggio",success:"Grazie. Abbiamo ricevuto il tuo messaggio.",failure:"Non è stato possibile inviare il messaggio. Riprova.",eyebrow:"SIAMO QUI PER AIUTARTI",sending:"INVIO…",topics:["Richiesta su un prodotto","Richiesta su un ordine","Appuntamento","Altro"]},
    pt:{title:"Contactar a Beulahairs",intro:"Envie-nos uma pergunta sobre os nossos produtos, serviços de salão ou encomendas.",name:"O seu nome",email:"Endereço de e-mail",phone:"Telefone / WhatsApp",topic:"Tipo de pedido",message:"Como podemos ajudar?",send:"Enviar mensagem",success:"Obrigado. Recebemos a sua mensagem.",failure:"Não foi possível enviar a mensagem. Tente novamente.",eyebrow:"ESTAMOS AQUI PARA AJUDAR",sending:"A ENVIAR…",topics:["Questão sobre produto","Questão sobre encomenda","Agendamento","Outro"]},
    nl:{title:"Contact opnemen met Beulahairs",intro:"Stuur ons een vraag over onze producten, salondiensten of bestellingen.",name:"Je naam",email:"E-mailadres",phone:"Telefoon / WhatsApp",topic:"Soort vraag",message:"Hoe kunnen we je helpen?",send:"Bericht verzenden",success:"Bedankt. We hebben je bericht ontvangen.",failure:"Je bericht kon niet worden verzonden. Probeer het opnieuw.",eyebrow:"WE HELPEN JE GRAAG",sending:"VERZENDEN…",topics:["Vraag over product","Vraag over bestelling","Afspraak","Overig"]}
  } as const)[language];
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
      <SiteHeader />
      <p className="mt-8 text-sm uppercase tracking-widest text-[#C6A15B]">{t.eyebrow}</p>
      <h1 className="mt-3 font-serif text-4xl text-[#542536]">{t.title}</h1>
      <p className="mt-3 text-gray-600">{t.intro}</p>
      {sent?<div className="mt-8 rounded-xl bg-white p-8">{t.success}</div>:
      <form onSubmit={submit} className="mt-8 space-y-4 rounded-xl border border-[#E8D8C3] bg-white p-6">
        <input required name="name" maxLength={160} placeholder={t.name} className="w-full rounded-lg border p-3"/>
        <input required type="email" name="email" placeholder={t.email} className="w-full rounded-lg border p-3"/>
        <input name="phone" maxLength={40} placeholder={t.phone} className="w-full rounded-lg border p-3"/>
        <select name="topic" className="w-full rounded-lg border bg-white p-3">{t.topics.map((topic) => <option key={topic}>{topic}</option>)}</select>
        <textarea required name="message" minLength={5} maxLength={5000} placeholder={t.message} rows={5} className="w-full rounded-lg border p-3"/>
        {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-[#542536] p-4 text-white disabled:opacity-60">{busy?t.sending:t.send}</button>
      </form>}
    </div>
  </main>;
}
