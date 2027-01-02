"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";

type CartItem = {
  productId: string;
  name: string;
  spanish: string;
  price: number;
  priceEUR?: number;
  quantity: number;
};

type FormValues = {
  name: string;
  email: string;
  phone: string;
  city: string;
  postalCode: string;
  address: string;
  notes: string;
};

const WHATSAPP_NUMBER = "34688259800";

export default function CheckoutPage() {
  const [language] = useSiteLanguage("es");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [form, setForm] = useState<FormValues>({
    name: "", email: "", phone: "", city: "", postalCode: "", address: "", notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("beulahairs_cart");
      const items = raw ? JSON.parse(raw) : [];
      setCart(Array.isArray(items)
        ? items.filter((item) => item && typeof item.productId === "string").map((item) => ({
            ...item,
            price: Number(item.priceEUR ?? item.price) || 0,
            quantity: Math.max(1, Math.min(20, Number(item.quantity) || 1)),
          }))
        : []);
    } catch {
      setCart([]);
    }
  }, []);

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const locale = language;
  const copy = {
    en: {
      title:"Complete your order", name:"Full name", email:"Email address", phone:"Phone number", city:"City",
      postal:"Postal code", address:"Delivery address in Spain", notes:"Additional information",
      submit:"PLACE ORDER VIA WHATSAPP", success:"Your order has been received!",
      message:"Your order has been saved. No online payment has been taken. Continue on WhatsApp to receive the payment instructions and confirm delivery.",
      continue:"CONTINUE TO WHATSAPP", back:"Return to shop", empty:"Your shopping bag is empty.",
      paymentTitle:"Manual payment through WhatsApp",
      payment:"After submitting your order, WhatsApp will open with your order details. Our team will confirm the order and delivery, then send you the payment instructions. Your order remains pending until payment is confirmed.",
      sending:"SUBMITTING…", total:"Order total", secure:"ORDER REQUEST · SPAIN",
      error:"Unable to place your order. Please try again.",
    },
    es: {
      title:"Finalizar pedido", name:"Nombre completo", email:"Correo electrónico", phone:"Teléfono", city:"Ciudad",
      postal:"Código postal", address:"Dirección de entrega en España", notes:"Información adicional",
      submit:"REALIZAR PEDIDO POR WHATSAPP", success:"¡Hemos recibido tu pedido!",
      message:"Tu pedido se ha guardado. No se ha realizado ningún pago en línea. Continúa por WhatsApp para recibir las instrucciones de pago y confirmar la entrega.",
      continue:"CONTINUAR POR WHATSAPP", back:"Volver a la tienda", empty:"Tu cesta está vacía.",
      paymentTitle:"Pago manual por WhatsApp",
      payment:"Después de enviar tu pedido, WhatsApp se abrirá con los detalles. Nuestro equipo confirmará el pedido y la entrega y te enviará las instrucciones de pago. El pedido quedará pendiente hasta confirmar el pago.",
      sending:"ENVIANDO…", total:"Total del pedido", secure:"SOLICITUD DE PEDIDO · ESPAÑA",
      error:"No se pudo realizar el pedido. Inténtalo de nuevo.",
    },
    fr: {
      title:"Finaliser votre commande", name:"Nom complet", email:"Adresse e-mail", phone:"Téléphone", city:"Ville",
      postal:"Code postal", address:"Adresse de livraison en Espagne", notes:"Informations complémentaires",
      submit:"COMMANDER PAR WHATSAPP", success:"Votre commande a été reçue !",
      message:"Votre commande a été enregistrée. Aucun paiement en ligne n'a été effectué. Continuez sur WhatsApp pour recevoir les instructions de paiement et confirmer la livraison.",
      continue:"CONTINUER SUR WHATSAPP", back:"Retour à la boutique", empty:"Votre panier est vide.",
      paymentTitle:"Paiement manuel par WhatsApp",
      payment:"Après l'envoi de votre commande, WhatsApp s'ouvrira avec les détails. Notre équipe confirmera la commande et la livraison, puis vous transmettra les instructions de paiement. La commande restera en attente jusqu'à confirmation du paiement.",
      sending:"ENVOI…", total:"Total de la commande", secure:"DEMANDE DE COMMANDE · ESPAGNE",
      error:"Impossible de passer la commande. Veuillez réessayer.",
    },
    de: {
      title:"Bestellung abschließen", name:"Vollständiger Name", email:"E-Mail-Adresse", phone:"Telefonnummer", city:"Stadt",
      postal:"Postleitzahl", address:"Lieferadresse in Spanien", notes:"Zusätzliche Informationen",
      submit:"ÜBER WHATSAPP BESTELLEN", success:"Ihre Bestellung ist eingegangen!",
      message:"Ihre Bestellung wurde gespeichert. Es wurde keine Online-Zahlung vorgenommen. Fahren Sie über WhatsApp fort, um Zahlungsanweisungen zu erhalten und die Lieferung zu bestätigen.",
      continue:"WEITER ZU WHATSAPP", back:"Zurück zum Shop", empty:"Ihr Warenkorb ist leer.",
      paymentTitle:"Manuelle Zahlung über WhatsApp",
      payment:"Nach dem Absenden Ihrer Bestellung öffnet sich WhatsApp mit den Bestelldetails. Unser Team bestätigt Bestellung und Lieferung und sendet Ihnen anschließend die Zahlungsanweisungen. Die Bestellung bleibt bis zur Zahlungsbestätigung offen.",
      sending:"WIRD GESENDET…", total:"Bestellsumme", secure:"BESTELLANFRAGE · SPANIEN",
      error:"Die Bestellung konnte nicht aufgegeben werden. Bitte versuchen Sie es erneut.",
    },
    it: {
      title:"Completa l'ordine", name:"Nome completo", email:"Indirizzo email", phone:"Telefono", city:"Città",
      postal:"Codice postale", address:"Indirizzo di consegna in Spagna", notes:"Informazioni aggiuntive",
      submit:"ORDINA TRAMITE WHATSAPP", success:"Il tuo ordine è stato ricevuto!",
      message:"Il tuo ordine è stato salvato. Non è stato effettuato alcun pagamento online. Continua su WhatsApp per ricevere le istruzioni di pagamento e confermare la consegna.",
      continue:"CONTINUA SU WHATSAPP", back:"Torna al negozio", empty:"Il carrello è vuoto.",
      paymentTitle:"Pagamento manuale tramite WhatsApp",
      payment:"Dopo l'invio dell'ordine, WhatsApp si aprirà con i dettagli. Il nostro team confermerà l'ordine e la consegna, quindi invierà le istruzioni di pagamento. L'ordine resterà in sospeso fino alla conferma del pagamento.",
      sending:"INVIO…", total:"Totale ordine", secure:"RICHIESTA ORDINE · SPAGNA",
      error:"Impossibile effettuare l'ordine. Riprova.",
    },
    pt: {
      title:"Concluir encomenda", name:"Nome completo", email:"Endereço de e-mail", phone:"Telefone", city:"Cidade",
      postal:"Código postal", address:"Morada de entrega em Espanha", notes:"Informações adicionais",
      submit:"ENCOMENDAR PELO WHATSAPP", success:"A sua encomenda foi recebida!",
      message:"A sua encomenda foi guardada. Não foi efetuado qualquer pagamento online. Continue no WhatsApp para receber as instruções de pagamento e confirmar a entrega.",
      continue:"CONTINUAR NO WHATSAPP", back:"Voltar à loja", empty:"O seu carrinho está vazio.",
      paymentTitle:"Pagamento manual pelo WhatsApp",
      payment:"Depois de enviar a encomenda, o WhatsApp abrirá com os detalhes. A nossa equipa confirmará a encomenda e a entrega e enviará as instruções de pagamento. A encomenda ficará pendente até à confirmação do pagamento.",
      sending:"A ENVIAR…", total:"Total da encomenda", secure:"PEDIDO · ESPANHA",
      error:"Não foi possível efetuar a encomenda. Tente novamente.",
    },
    nl: {
      title:"Bestelling afronden", name:"Volledige naam", email:"E-mailadres", phone:"Telefoonnummer", city:"Stad",
      postal:"Postcode", address:"Bezorgadres in Spanje", notes:"Aanvullende informatie",
      submit:"BESTELLEN VIA WHATSAPP", success:"Je bestelling is ontvangen!",
      message:"Je bestelling is opgeslagen. Er is geen online betaling uitgevoerd. Ga verder via WhatsApp om de betaalinstructies te ontvangen en de levering te bevestigen.",
      continue:"DOORGAAN NAAR WHATSAPP", back:"Terug naar de winkel", empty:"Je winkelwagen is leeg.",
      paymentTitle:"Handmatige betaling via WhatsApp",
      payment:"Na het versturen van je bestelling opent WhatsApp met de bestelgegevens. Ons team bevestigt de bestelling en levering en stuurt daarna de betaalinstructies. De bestelling blijft open totdat de betaling is bevestigd.",
      sending:"BEZIG MET VERZENDEN…", total:"Besteltotaal", secure:"BESTELAANVRAAG · SPANJE",
      error:"De bestelling kon niet worden geplaatst. Probeer het opnieuw.",
    },
  }[locale];

  const currencyLocale = ({ en:"en-IE", es:"es-ES", fr:"fr-FR", de:"de-DE", it:"it-IT", pt:"pt-PT", nl:"nl-NL" } as const)[locale];
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat(currencyLocale, { style: "currency", currency: "EUR" }).format(amount);
  const inputClass = "w-full border border-[#dce8d6] bg-[#fbfef9] p-4 text-[#34483a] outline-none transition focus:border-[#a9d96b] focus:ring-2 focus:ring-[#d8efb8]";
  const fallbackCopy = ({
    en: { intro: "Hello Beulahairs, I could not complete the checkout form. Could you help me place the order manually? No order number has been created.", action: "GET HELP ON WHATSAPP", note: "This fallback does not create an order. Our team will need to help register it." },
    es: { intro: "Hola Beulahairs, no pude completar el formulario de pedido. ¿Podrían ayudarme a realizar el pedido manualmente? Aún no se ha creado ningún número de pedido.", action: "PEDIR AYUDA POR WHATSAPP", note: "Esta alternativa no crea un pedido. Nuestro equipo deberá ayudarte a registrarlo." },
    fr: { intro: "Bonjour Beulahairs, je n'ai pas pu terminer le formulaire. Pourriez-vous m'aider à passer commande manuellement ? Aucun numéro de commande n'a été créé.", action: "OBTENIR DE L'AIDE SUR WHATSAPP", note: "Cette solution ne crée pas de commande. Votre équipe devra m'aider à l'enregistrer." },
    de: { intro: "Hallo Beulahairs, ich konnte das Bestellformular nicht abschließen. Können Sie mir helfen, die Bestellung manuell aufzugeben? Es wurde noch keine Bestellnummer erstellt.", action: "HILFE ÜBER WHATSAPP", note: "Diese Alternative erstellt keine Bestellung. Ihr Team muss mir bei der Registrierung helfen." },
    it: { intro: "Ciao Beulahairs, non sono riuscito a completare il modulo. Potreste aiutarmi a effettuare l'ordine manualmente? Non è stato creato alcun numero d'ordine.", action: "RICHIEDI AIUTO SU WHATSAPP", note: "Questa alternativa non crea un ordine. Il vostro team dovrà aiutarmi a registrarlo." },
    pt: { intro: "Olá Beulahairs, não consegui concluir o formulário. Podem ajudar-me a fazer o pedido manualmente? Ainda não foi criado qualquer número de encomenda.", action: "PEDIR AJUDA PELO WHATSAPP", note: "Esta alternativa não cria uma encomenda. A vossa equipa terá de me ajudar a registá-la." },
    nl: { intro: "Hallo Beulahairs, het bestelformulier kon niet worden voltooid. Kunt u mij helpen de bestelling handmatig te plaatsen? Er is nog geen bestelnummer aangemaakt.", action: "HULP VIA WHATSAPP", note: "Deze optie maakt geen bestelling aan. Uw team moet mij helpen de bestelling te registreren." },
  } as const)[locale];
  const fallbackWhatsAppMessage = [
    fallbackCopy.intro,
    `Name: ${form.name}`,
    `Email: ${form.email}`,
    `Phone: ${form.phone}`,
    `Delivery address: ${[form.address, form.postalCode, form.city, "Spain"].filter(Boolean).join(", ")}`,
    `Items:\n${cart.map((item) => `• ${item.name} × ${item.quantity}`).join("\n")}`,
    `Estimated products subtotal: ${formatCurrency(total)}`,
    form.notes ? `Notes: ${form.notes}` : "",
  ].filter(Boolean).join("\n");
  const fallbackWhatsAppUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(fallbackWhatsAppMessage)}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!cart.length) {
      setError(copy.empty);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          city: form.city,
          postalCode: form.postalCode,
          countryCode: "ES",
          address: form.address,
          notes: form.notes,
          items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.order?.order_number) {
        throw new Error(data.error || copy.error);
      }

      const order = data.order;
      const number = String(order.order_number);
      const savedItems = Array.isArray(data.items) ? data.items : [];
      const itemLines = savedItems.map((item: { product_name: string; quantity: number; line_total: number | string }) =>
        `• ${item.product_name} × ${item.quantity} — ${formatCurrency(Number(item.line_total))}`
      ).join("\n");
      const delivery = [
        form.address,
        form.postalCode,
        form.city,
        "Spain",
      ].filter(Boolean).join(", ");
      const shippingLine = order.shipping_status === "quoted"
        ? `Delivery (${order.shipping_provider || "Carrier"} · ${order.shipping_service || "Standard"}): ${formatCurrency(Number(order.shipping_amount || 0))}`
        : "Delivery charge: please confirm the shipping cost before payment.";
      const message = [
        locale === "es"
          ? "Hola Beulahairs, he realizado un pedido y necesito las instrucciones para completar el pago."
          : "Hello Beulahairs, I have placed an order and need the payment instructions.",
        `Order: ${number}`,
        `Name: ${form.name}`,
        `Email: ${form.email}`,
        `Phone: ${form.phone}`,
        `Delivery address: ${delivery}`,
        `Items:\n${itemLines}`,
        `Products subtotal: ${formatCurrency(Number(order.subtotal || 0))}`,
        shippingLine,
        `Order total: ${formatCurrency(Number(order.total || 0))}`,
        form.notes ? `Notes: ${form.notes}` : "",
        "Please confirm my order and send the payment instructions.",
      ].filter(Boolean).join("\n");
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

      setOrderNumber(number);
      setWhatsappUrl(url);
      localStorage.removeItem("beulahairs_cart");
      setCart([]);
      window.location.assign(url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5faf1]">
      <SiteHeader />
      <section className="mx-auto max-w-3xl px-5 py-16">
        {orderNumber ? (
          <div className="bg-white p-8 text-center shadow-sm md:p-10">
            <p className="text-[9px] tracking-[.25em] text-[#78a95b]">BEULAHAIRS · SPAIN</p>
            <h1 className="mt-5 font-serif text-3xl text-[#34483a]">{copy.success}</h1>
            <p className="mt-5 text-lg font-semibold text-[#34483a]">{orderNumber}</p>
            <p className="mt-5 text-sm leading-7 text-[#647267]">{copy.message}</p>
            <a href={whatsappUrl} className="mt-6 inline-block w-full bg-[#527b35] px-8 py-4 text-xs font-semibold tracking-widest text-white">
              {copy.continue} · +34 688 25 98 00
            </a>
            <Link href="/shop" className="mt-8 inline-block bg-[#eaf5e5] px-8 py-4 text-xs tracking-widest text-[#34483a]">{copy.back}</Link>
          </div>
        ) : (
          <div className="bg-white p-7 shadow-sm md:p-12">
            <p className="text-[9px] tracking-[.25em] text-[#78a95b]">{copy.secure}</p>
            <h1 className="mb-8 mt-4 font-serif text-4xl text-[#34483a]">{copy.title}</h1>
            {!cart.length ? (
              <p className="text-[#647267]">{copy.empty} <Link href="/shop" className="underline">{copy.back}</Link></p>
            ) : (
              <form onSubmit={submit} className="space-y-5">
                <div><label className="mb-2 block text-xs text-[#34483a]">{copy.name}</label>
                  <input required minLength={2} maxLength={160} autoComplete="name" value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{copy.email}</label>
                  <input required type="email" maxLength={254} autoComplete="email" value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{copy.phone}</label>
                  <input required type="tel" maxLength={40} autoComplete="tel" value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{copy.city}</label>
                  <input required maxLength={120} autoComplete="address-level2" value={form.city}
                    onChange={(event) => setForm({ ...form, city: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{copy.postal}</label>
                  <input required minLength={2} maxLength={24} autoComplete="postal-code" value={form.postalCode}
                    onChange={(event) => setForm({ ...form, postalCode: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{copy.address}</label>
                  <textarea required minLength={5} maxLength={500} autoComplete="street-address" rows={3} value={form.address}
                    onChange={(event) => setForm({ ...form, address: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{copy.notes}</label>
                  <textarea maxLength={2000} rows={3} value={form.notes}
                    onChange={(event) => setForm({ ...form, notes: event.target.value })} className={inputClass} /></div>
                <div className="bg-[#edf7e9] p-5">
                  <p className="font-serif text-xl text-[#34483a]">{copy.total}: {formatCurrency(total)}</p>
                  <p className="mt-4 text-sm font-semibold text-[#34483a]">{copy.paymentTitle}</p>
                  <p className="mt-2 text-xs leading-6 text-[#647267]">{copy.payment}</p>
                  <p className="mt-3 text-xs font-semibold text-[#527b35]">WhatsApp: +34 688 25 98 00</p>
                </div>
                {error && <div role="alert" className="space-y-3 bg-red-50 p-4 text-sm text-red-700">
                  <p>{error}</p>
                  <a href={fallbackWhatsAppUrl} target="_blank" rel="noopener noreferrer"
                    className="inline-flex bg-[#527b35] px-5 py-3 text-xs font-semibold tracking-wider text-white">
                    {fallbackCopy.action} · +34 688 25 98 00
                  </a>
                  <p className="text-xs leading-5 text-red-800">
                    {fallbackCopy.note}
                  </p>
                </div>}
                <button type="submit" disabled={busy}
                  className="w-full bg-[#8CC63E] py-5 text-[10px] font-semibold tracking-[.12em] text-[#26372a] disabled:opacity-60">
                  {busy ? copy.sending : copy.submit}
                </button>
              </form>
            )}
          </div>
        )}
      </section>
      <footer className="bg-[#eaf5e5] p-8 text-center text-xs tracking-widest text-[#34483a]">
        BEULAHAIRS · SPAIN © {new Date().getFullYear()}
      </footer>
    </main>
  );
}
