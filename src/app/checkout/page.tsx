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
  address: string;
  notes: string;
};

export default function CheckoutPage() {
  const [language] = useSiteLanguage("es");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [form, setForm] = useState<FormValues>({
    name: "", email: "", phone: "", city: "", address: "", notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");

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
    en: { title:"Complete your order", name:"Full name", email:"Email address", phone:"Phone number", city:"City", address:"Delivery address in Spain", notes:"Additional information", submit:"CONTINUE TO PAYMENT", success:"Your order has been received!", message:"Your order has been saved. If payment did not start, no charge has been taken; you can try again.", back:"Return to shop", empty:"Your shopping bag is empty.", payment:"Secure payment with Stripe. Choose an available payment method on the payment page.", paymentTitle:"Stripe secure checkout", paymentNote:"Payment is processed securely by Stripe. Available methods are shown at checkout.", retry:"RETRY PAYMENT", sending:"SUBMITTING…", connecting:"CONNECTING…", total:"Order total", secure:"{copy.secure}", paymentPausedButton:"ONLINE ORDERING PAUSED", paymentPaused:"Online ordering is temporarily unavailable while payment setup is completed. Your cart remains saved; no payment will be taken.", stripeError:"Stripe could not start the payment.", retryError:"Unable to restart payment. Please contact Beulahairs." },
    es: { title:"Finalizar pedido", name:"Nombre completo", email:"Correo electrónico", phone:"Teléfono", city:"Ciudad", address:"Dirección de entrega en España", notes:"Información adicional", submit:"CONTINUAR AL PAGO", success:"¡Hemos recibido tu pedido!", message:"Tu pedido se ha guardado. Si el pago no se ha iniciado, no se ha realizado ningún cargo; puedes volver a intentarlo.", back:"Volver a la tienda", empty:"Tu cesta está vacía.", payment:"Pago seguro con Stripe. Elige un método de pago disponible en la página de pago.", paymentTitle:"Pago seguro con Stripe", paymentNote:"Stripe procesa el pago de forma segura. Los métodos disponibles aparecen en el pago.", retry:"REINTENTAR PAGO", sending:"ENVIANDO…", connecting:"CONECTANDO…", total:"Total del pedido", secure:"SOLICITUD DE PEDIDO SEGURA · ESPAÑA", paymentPausedButton:"PEDIDOS EN LÍNEA PAUSADOS", paymentPaused:"Los pedidos en línea no están disponibles temporalmente mientras completamos la configuración del pago. Tu cesta se conserva; no se realizará ningún cargo.", stripeError:"Stripe no pudo iniciar el pago.", retryError:"No se pudo reiniciar el pago. Contacta con Beulahairs." },
    fr: { title:"Finaliser votre commande", name:"Nom complet", email:"Adresse e-mail", phone:"Téléphone", city:"Ville", address:"Adresse de livraison en Espagne", notes:"Informations complémentaires", submit:"CONTINUER VERS LE PAIEMENT", success:"Votre commande a été reçue !", message:"Votre commande a été enregistrée. Si le paiement n'a pas commencé, aucun montant n'a été prélevé ; vous pouvez réessayer.", back:"Retour à la boutique", empty:"Votre panier est vide.", payment:"Paiement sécurisé avec Stripe. Les moyens disponibles seront affichés sur la page de paiement.", paymentTitle:"Paiement sécurisé Stripe", paymentNote:"Le paiement est traité en toute sécurité par Stripe. Les moyens disponibles s'affichent au paiement.", retry:"RÉESSAYER LE PAIEMENT", sending:"ENVOI…", connecting:"CONNEXION…", total:"Total de la commande", secure:"DEMANDE DE COMMANDE SÉCURISÉE · ESPAGNE", paymentPausedButton:"COMMANDES EN LIGNE SUSPENDUES", paymentPaused:"Les commandes en ligne sont temporairement indisponibles pendant la configuration du paiement. Votre panier reste enregistré ; aucun paiement ne sera effectué.", stripeError:"Stripe n'a pas pu démarrer le paiement.", retryError:"Impossible de relancer le paiement. Contactez Beulahairs." },
    de: { title:"Bestellung abschließen", name:"Vollständiger Name", email:"E-Mail-Adresse", phone:"Telefonnummer", city:"Stadt", address:"Lieferadresse in Spanien", notes:"Zusätzliche Informationen", submit:"WEITER ZUR ZAHLUNG", success:"Ihre Bestellung ist eingegangen!", message:"Ihre Bestellung wurde gespeichert. Wenn die Zahlung nicht gestartet wurde, wurde nichts abgebucht. Sie können es erneut versuchen.", back:"Zurück zum Shop", empty:"Ihr Warenkorb ist leer.", payment:"Sichere Zahlung mit Stripe. Verfügbare Zahlungsmethoden werden auf der Zahlungsseite angezeigt.", paymentTitle:"Sicherer Stripe-Checkout", paymentNote:"Die Zahlung wird sicher über Stripe abgewickelt. Verfügbare Methoden werden beim Bezahlen angezeigt.", retry:"ZAHLUNG ERNEUT VERSUCHEN", sending:"WIRD GESENDET…", connecting:"VERBINDUNG…", total:"Bestellsumme", secure:"SICHERE BESTELLANFRAGE · SPANIEN", paymentPausedButton:"ONLINE-BESTELLUNGEN PAUSIERT", paymentPaused:"Online-Bestellungen sind während der Einrichtung der Zahlung vorübergehend nicht verfügbar. Ihr Warenkorb bleibt gespeichert; es wird nichts abgebucht.", stripeError:"Stripe konnte die Zahlung nicht starten.", retryError:"Zahlung konnte nicht erneut gestartet werden. Bitte kontaktieren Sie Beulahairs." },
    it: { title:"Completa l'ordine", name:"Nome completo", email:"Indirizzo email", phone:"Telefono", city:"Città", address:"Indirizzo di consegna in Spagna", notes:"Informazioni aggiuntive", submit:"CONTINUA AL PAGAMENTO", success:"Il tuo ordine è stato ricevuto!", message:"Il tuo ordine è stato salvato. Se il pagamento non è iniziato, non è stato effettuato alcun addebito; puoi riprovare.", back:"Torna al negozio", empty:"Il carrello è vuoto.", payment:"Pagamento sicuro con Stripe. I metodi disponibili saranno mostrati nella pagina di pagamento.", paymentTitle:"Checkout sicuro Stripe", paymentNote:"Il pagamento viene elaborato in sicurezza da Stripe. I metodi disponibili sono mostrati al checkout.", retry:"RIPROVA IL PAGAMENTO", sending:"INVIO…", connecting:"CONNESSIONE…", total:"Totale ordine", secure:"RICHIESTA ORDINE SICURA · SPAGNA", paymentPausedButton:"ORDINI ONLINE SOSPESI", paymentPaused:"Gli ordini online non sono temporaneamente disponibili mentre completiamo la configurazione dei pagamenti. Il carrello resta salvato; non verrà effettuato alcun addebito.", stripeError:"Stripe non è riuscito ad avviare il pagamento.", retryError:"Impossibile riavviare il pagamento. Contatta Beulahairs." },
    pt: { title:"Concluir encomenda", name:"Nome completo", email:"Endereço de e-mail", phone:"Telefone", city:"Cidade", address:"Morada de entrega em Espanha", notes:"Informações adicionais", submit:"CONTINUAR PARA PAGAMENTO", success:"A sua encomenda foi recebida!", message:"A sua encomenda foi guardada. Se o pagamento não foi iniciado, não foi efetuada qualquer cobrança; pode tentar novamente.", back:"Voltar à loja", empty:"O seu carrinho está vazio.", payment:"Pagamento seguro com Stripe. Os métodos disponíveis serão apresentados na página de pagamento.", paymentTitle:"Checkout seguro Stripe", paymentNote:"O pagamento é processado em segurança pela Stripe. Os métodos disponíveis aparecem no checkout.", retry:"TENTAR PAGAMENTO NOVAMENTE", sending:"A ENVIAR…", connecting:"A LIGAR…", total:"Total da encomenda", secure:"PEDIDO SEGURO · ESPANHA", paymentPausedButton:"ENCOMENDAS ONLINE SUSPENSAS", paymentPaused:"As encomendas online estão temporariamente indisponíveis enquanto concluímos a configuração dos pagamentos. O carrinho permanece guardado; não será efetuada qualquer cobrança.", stripeError:"A Stripe não conseguiu iniciar o pagamento.", retryError:"Não foi possível reiniciar o pagamento. Contacte a Beulahairs." },
    nl: { title:"Bestelling afronden", name:"Volledige naam", email:"E-mailadres", phone:"Telefoonnummer", city:"Stad", address:"Bezorgadres in Spanje", notes:"Aanvullende informatie", submit:"DOORGAAN NAAR BETALING", success:"Je bestelling is ontvangen!", message:"Je bestelling is opgeslagen. Als de betaling niet is gestart, is er niets afgeschreven. Je kunt het opnieuw proberen.", back:"Terug naar de winkel", empty:"Je winkelwagen is leeg.", payment:"Veilig betalen met Stripe. Beschikbare betaalmethoden worden op de betaalpagina getoond.", paymentTitle:"Veilig afrekenen via Stripe", paymentNote:"De betaling wordt veilig verwerkt door Stripe. Beschikbare methoden worden bij het afrekenen getoond.", retry:"BETALING OPNIEUW PROBEREN", sending:"BEZIG MET VERZENDEN…", connecting:"VERBINDING MAKEN…", total:"Besteltotaal", secure:"VEILIGE BESTELAANVRAAG · SPANJE", paymentPausedButton:"ONLINE BESTELLEN GEPAUZEERD", paymentPaused:"Online bestellingen zijn tijdelijk niet beschikbaar terwijl we de betalingen instellen. Je winkelwagen blijft bewaard; er wordt niets afgeschreven.", stripeError:"Stripe kon de betaling niet starten.", retryError:"De betaling kon niet opnieuw worden gestart. Neem contact op met Beulahairs." }
  }[locale];
  const t = copy;
  const currencyLocale = ({ en:"en-IE", es:"es-ES", fr:"fr-FR", de:"de-DE", it:"it-IT", pt:"pt-PT", nl:"nl-NL" } as const)[locale];


  async function startStripePayment(targetOrderNumber: string) {
    const response = await fetch("/api/payments/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber: targetOrderNumber, email: form.email }),
    });
    const data = await response.json();
    if (!response.ok || typeof data.redirectUrl !== "string") {
      throw new Error(data.error || copy.stripeError);
    }
    localStorage.removeItem("beulahairs_cart");
    window.location.assign(data.redirectUrl);
  }

  async function retryPayment() {
    if (!orderNumber || !form.email) return;
    setBusy(true);
    setPaymentMessage("");
    try {
      await startStripePayment(orderNumber);
    } catch (cause) {
      setPaymentMessage(cause instanceof Error ? cause.message : "Unable to restart payment. Please contact Beulahairs.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!cart.length) {
      setError(t.empty);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          country: "Spain",
          items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.order?.order_number) {
        throw new Error(data.error || "Unable to place order.");
      }

      const newOrderNumber = String(data.order.order_number);
      setOrderNumber(newOrderNumber);
      try {
        await startStripePayment(newOrderNumber);
      } catch (cause) {
        setPaymentMessage(cause instanceof Error
          ? cause.message
          : "Your order is saved, but online payment could not be started. No payment has been taken.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to place order.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "w-full border border-[#dce8d6] bg-[#fbfef9] p-4 text-[#34483a] outline-none transition focus:border-[#a9d96b] focus:ring-2 focus:ring-[#d8efb8]";

  return (
    <main className="min-h-screen bg-[#f5faf1]">
      <SiteHeader />
      <section className="mx-auto max-w-3xl px-5 py-16">
        {orderNumber ? (
          <div className="bg-white p-8 text-center shadow-sm md:p-10">
            <p className="text-[9px] tracking-[.25em] text-[#78a95b]">BEULAHAIRS · SPAIN</p>
            <h1 className="mt-5 font-serif text-3xl text-[#34483a]">{t.success}</h1>
            <p className="mt-5 text-lg font-semibold text-[#34483a]">{orderNumber}</p>
            <p className="mt-5 text-sm leading-7 text-[#647267]">{paymentMessage || t.message}</p>
            {paymentMessage && (
              <button type="button" onClick={retryPayment} disabled={busy}
                className="mt-6 w-full bg-[#a9d96b] px-8 py-4 text-xs font-semibold tracking-widest text-[#26372a] disabled:opacity-60">
                {busy ? t.connecting : t.retry}
              </button>
            )}
            <Link href="/shop" className="mt-8 inline-block bg-[#eaf5e5] px-8 py-4 text-xs tracking-widest text-[#34483a]">{t.back}</Link>
          </div>
        ) : (
          <div className="bg-white p-7 shadow-sm md:p-12">
            <p className="text-[9px] tracking-[.25em] text-[#78a95b]">{copy.secure}</p>
            <h1 className="mb-8 mt-4 font-serif text-4xl text-[#34483a]">{t.title}</h1>
            {!cart.length ? (
              <p className="text-[#647267]">{t.empty} <Link href="/shop" className="underline">{t.back}</Link></p>
            ) : (
              <form onSubmit={submit} className="space-y-5">
                <div><label className="mb-2 block text-xs text-[#34483a]">{t.name}</label>
                  <input required minLength={2} maxLength={160} autoComplete="name" value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{t.email}</label>
                  <input required type="email" maxLength={254} autoComplete="email" value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{t.phone}</label>
                  <input required type="tel" maxLength={40} autoComplete="tel" value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{t.city}</label>
                  <input required maxLength={120} autoComplete="address-level2" value={form.city}
                    onChange={(event) => setForm({ ...form, city: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{t.address}</label>
                  <textarea required minLength={5} maxLength={500} autoComplete="street-address" rows={3} value={form.address}
                    onChange={(event) => setForm({ ...form, address: event.target.value })} className={inputClass} /></div>
                <div><label className="mb-2 block text-xs text-[#34483a]">{t.notes}</label>
                  <textarea maxLength={2000} rows={3} value={form.notes}
                    onChange={(event) => setForm({ ...form, notes: event.target.value })} className={inputClass} /></div>
                <div className="bg-[#edf7e9] p-5">
                  <p className="font-serif text-xl text-[#34483a]">{copy.total}:{" "}
                    {new Intl.NumberFormat(currencyLocale, { style: "currency", currency: "EUR" }).format(total)}</p>
                  <div role="status" className="mt-3 border border-[#e4d5b6] bg-[#fffaf0] p-4 text-sm leading-6 text-[#6b5735]">{t.paymentPaused}</div>
                </div>
                {error && <p role="alert" className="bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                <button type="button" disabled className="w-full cursor-not-allowed bg-[#dce8d6] py-5 text-[10px] font-semibold tracking-[.12em] text-[#52624f] opacity-80">
                  {t.paymentPausedButton}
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
