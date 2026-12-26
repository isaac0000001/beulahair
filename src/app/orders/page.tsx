"use client";

import { FormEvent, useState } from "react";
import SiteHeader from "@/components/site-header";
import { useSiteLanguage } from "@/components/use-site-language";

type Order = Record<string, any>;

const messages = {
  en:{title:"Track your order",intro:"Enter the order number from your confirmation and the email address used at checkout.",number:"Order number (e.g. BEU-0123456789AB)",email:"Email address",find:"FIND ORDER",searching:"SEARCHING…",notFound:"Order not found.",failed:"Order lookup failed.",placed:"Placed",status:"Order status:",payment:"Payment status:",quantity:"Quantity"},
  es:{title:"Seguimiento de pedido",intro:"Introduce el número de pedido de tu confirmación y el correo electrónico utilizado al realizar la compra.",number:"Número de pedido (p. ej. BEU-0123456789AB)",email:"Correo electrónico",find:"BUSCAR PEDIDO",searching:"BUSCANDO…",notFound:"No se ha encontrado el pedido.",failed:"No se pudo consultar el pedido.",placed:"Realizado",status:"Estado del pedido:",payment:"Estado del pago:",quantity:"Cantidad"},
  fr:{title:"Suivre votre commande",intro:"Saisissez le numéro de commande figurant sur votre confirmation et l'adresse e-mail utilisée lors de l'achat.",number:"Numéro de commande (ex. BEU-0123456789AB)",email:"Adresse e-mail",find:"RECHERCHER LA COMMANDE",searching:"RECHERCHE…",notFound:"Commande introuvable.",failed:"Échec de la recherche de commande.",placed:"Passée le",status:"État de la commande :",payment:"État du paiement :",quantity:"Quantité"},
  de:{title:"Bestellung verfolgen",intro:"Geben Sie die Bestellnummer aus Ihrer Bestätigung und die beim Kauf verwendete E-Mail-Adresse ein.",number:"Bestellnummer (z. B. BEU-0123456789AB)",email:"E-Mail-Adresse",find:"BESTELLUNG SUCHEN",searching:"SUCHEN…",notFound:"Bestellung nicht gefunden.",failed:"Bestellabfrage fehlgeschlagen.",placed:"Bestellt am",status:"Bestellstatus:",payment:"Zahlungsstatus:",quantity:"Menge"},
  it:{title:"Traccia il tuo ordine",intro:"Inserisci il numero d'ordine riportato nella conferma e l'indirizzo email utilizzato al checkout.",number:"Numero ordine (es. BEU-0123456789AB)",email:"Indirizzo email",find:"CERCA ORDINE",searching:"RICERCA…",notFound:"Ordine non trovato.",failed:"Ricerca dell'ordine non riuscita.",placed:"Effettuato il",status:"Stato dell'ordine:",payment:"Stato del pagamento:",quantity:"Quantità"},
  pt:{title:"Acompanhar encomenda",intro:"Introduza o número da encomenda indicado na confirmação e o endereço de e-mail utilizado na compra.",number:"Número da encomenda (ex. BEU-0123456789AB)",email:"Endereço de e-mail",find:"PROCURAR ENCOMENDA",searching:"A PROCURAR…",notFound:"Encomenda não encontrada.",failed:"Não foi possível consultar a encomenda.",placed:"Efetuada em",status:"Estado da encomenda:",payment:"Estado do pagamento:",quantity:"Quantidade"},
  nl:{title:"Bestelling volgen",intro:"Vul het bestelnummer uit je bevestiging en het e-mailadres in dat je bij het afrekenen hebt gebruikt.",number:"Bestelnummer (bijv. BEU-0123456789AB)",email:"E-mailadres",find:"BESTELLING ZOEKEN",searching:"ZOEKEN…",notFound:"Bestelling niet gevonden.",failed:"Bestelling opzoeken is mislukt.",placed:"Geplaatst op",status:"Bestelstatus:",payment:"Betaalstatus:",quantity:"Aantal"}
} as const;

const localeMap = {en:"en-IE",es:"es-ES",fr:"fr-FR",de:"de-DE",it:"it-IT",pt:"pt-PT",nl:"nl-NL"} as const;

export default function OrdersPage() {
  const [language] = useSiteLanguage("en");
  const t = messages[language];
  const [email,setEmail]=useState("");
  const [orderNumber,setOrderNumber]=useState("");
  const [order,setOrder]=useState<Order|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);

  async function searchOrders(event:FormEvent) {
    event.preventDefault();setError("");setOrder(null);setBusy(true);
    try {
      const response=await fetch("/api/orders/lookup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,orderNumber})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||t.notFound);
      setOrder(data.order);
    } catch(e) {setError(e instanceof Error?e.message:t.failed);}
    finally {setBusy(false);}
  }

  return <main className="min-h-screen bg-[#FAF7F2] px-5 py-12">
    <div className="mx-auto max-w-2xl">
      <SiteHeader />
      <h1 className="mt-8 font-serif text-4xl text-[#542536]">{t.title}</h1>
      <p className="mt-3 text-gray-600">{t.intro}</p>
      <form onSubmit={searchOrders} className="mt-8 space-y-3 rounded-xl border border-[#E8D8C3] bg-white p-6">
        <input required value={orderNumber} onChange={e=>setOrderNumber(e.target.value)} placeholder={t.number} aria-label={t.number} className="w-full rounded-lg border p-3"/>
        <input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder={t.email} aria-label={t.email} className="w-full rounded-lg border p-3"/>
        <button disabled={busy} className="w-full rounded-lg bg-[#542536] p-3 text-white disabled:opacity-60">{busy?t.searching:t.find}</button>
      </form>
      {error&&<p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {order&&<article className="mt-6 rounded-xl border border-[#E8D8C3] bg-white p-6">
        <h2 className="text-xl font-semibold">{order.order_number}</h2>
        <p className="mt-2 text-sm text-gray-600">{t.placed} {new Date(order.created_at).toLocaleString(localeMap[language])}</p>
        <p className="mt-4">{t.status} <strong>{order.status}</strong></p>
        <p>{t.payment} <strong>{order.payment_status}</strong></p>
        <p className="mt-3 text-lg font-semibold">{new Intl.NumberFormat(localeMap[language],{style:"currency",currency:order.currency||"EUR"}).format(Number(order.total)||0)}</p>
        <div className="mt-4 border-t pt-4">{(order.items||[]).map((item:Order,index:number)=><p key={index} className="text-sm">{item.productName} × {item.quantity}</p>)}</div>
      </article>}
    </div>
  </main>;
}
