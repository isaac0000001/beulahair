"use client";

import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { useSiteLanguage } from "@/components/use-site-language";

const questions = {
 en:[
  ["Where does Beulahairs operate?","Beulahairs is a European-focused hair and beauty retailer. Checkout currently accepts delivery addresses in Spain only; wider European delivery will be enabled only after destination, carrier, tax and shipping arrangements are verified."],
  ["What products can I find?","The collection includes wigs, human hair, extensions, hair care products and accessories."],
  ["Can I book an appointment?","Yes. Submit your preferred service, date and time on the appointments page. Our team will confirm availability."],
  ["Can I pay online?","Online checkout is processed securely by Stripe. Available payment methods are displayed during checkout."],
  ["How can I track my order?","Use the order tracking page and enter the order number and email address used at checkout."],
  ["Which currency are prices shown in?","Store prices are displayed in euros (€)."]
 ],
 es:[
  ["¿Dónde opera Beulahairs?","Beulahairs es una marca de belleza y cuidado capilar orientada al mercado europeo. Actualmente, el pago solo admite direcciones de entrega en España; ampliaremos los envíos europeos cuando se verifiquen los destinos, transportistas, impuestos y tarifas."],
  ["¿Qué productos puedo encontrar?","La colección incluye pelucas, cabello humano, extensiones, productos de cuidado capilar y accesorios."],
  ["¿Puedo reservar una cita?","Sí. Envía el servicio, la fecha y la hora que prefieras desde la página de reservas. Nuestro equipo confirmará la disponibilidad."],
  ["¿Puedo pagar online?","El pago online se procesa de forma segura a través de Stripe. Los métodos disponibles se muestran durante el pago."],
  ["¿Cómo puedo consultar mi pedido?","Utiliza la página de seguimiento e introduce el número de pedido y el correo electrónico utilizado al realizarlo."],
  ["¿En qué moneda están los precios?","Los precios de la tienda se muestran en euros (€)."]
 ],
 fr:[
  ["Où Beulahairs exerce-t-elle ses activités ?","Beulahairs est une marque de beauté et de soins capillaires tournée vers le marché européen. Pour le moment, le paiement accepte uniquement les adresses de livraison en Espagne ; les autres destinations européennes ne seront activées qu’après vérification des transporteurs, taxes et tarifs."],
  ["Quels produits puis-je trouver ?","La collection comprend des perruques, des cheveux humains, des extensions, des soins capillaires et des accessoires."],
  ["Puis-je prendre rendez-vous ?","Oui. Indiquez le service, la date et l'heure souhaités sur la page de réservation. Notre équipe confirmera la disponibilité."],
  ["Puis-je payer en ligne ?","Le paiement en ligne est traité de manière sécurisée par Stripe. Les moyens disponibles sont affichés au moment du paiement."],
  ["Comment suivre ma commande ?","Utilisez la page de suivi et saisissez le numéro de commande ainsi que l'adresse e-mail utilisée lors de l'achat."],
  ["Dans quelle devise les prix sont-ils affichés ?","Les prix de la boutique sont affichés en euros (€)."]
 ],
 de:[
  ["Wo ist Beulahairs tätig?","Beulahairs ist eine auf den europäischen Markt ausgerichtete Haar- und Beauty-Marke. Der Checkout akzeptiert derzeit nur Lieferadressen in Spanien; weitere europäische Lieferziele werden erst nach Prüfung von Versandpartnern, Steuern und Versandkosten freigeschaltet."],
  ["Welche Produkte finde ich?","Das Sortiment umfasst Perücken, Echthaar, Haarverlängerungen, Haarpflegeprodukte und Accessoires."],
  ["Kann ich einen Termin buchen?","Ja. Geben Sie auf der Terminseite Ihren gewünschten Service sowie Datum und Uhrzeit an. Unser Team bestätigt die Verfügbarkeit."],
  ["Kann ich online bezahlen?","Online-Zahlungen werden sicher über Stripe abgewickelt. Verfügbare Zahlungsmethoden werden beim Bezahlen angezeigt."],
  ["Wie kann ich meine Bestellung verfolgen?","Nutzen Sie die Bestellverfolgung und geben Sie Bestellnummer und E-Mail-Adresse aus dem Bestellvorgang ein."],
  ["In welcher Währung werden die Preise angezeigt?","Die Shop-Preise werden in Euro (€) angezeigt."]
 ],
 it:[
  ["Dove opera Beulahairs?","Beulahairs è un marchio di bellezza e cura dei capelli orientato al mercato europeo. Al momento il checkout accetta solo indirizzi di consegna in Spagna; le altre destinazioni europee saranno attivate solo dopo la verifica di corrieri, imposte e tariffe."],
  ["Quali prodotti posso trovare?","La collezione comprende parrucche, capelli umani, extension, prodotti per la cura dei capelli e accessori."],
  ["Posso prenotare un appuntamento?","Sì. Indica il servizio, la data e l'orario preferiti nella pagina degli appuntamenti. Il nostro team confermerà la disponibilità."],
  ["Posso pagare online?","I pagamenti online vengono elaborati in modo sicuro tramite Stripe. I metodi disponibili sono mostrati al checkout."],
  ["Come posso tracciare il mio ordine?","Usa la pagina di tracciamento e inserisci il numero dell'ordine e l'indirizzo email utilizzato al momento dell'acquisto."],
  ["In quale valuta sono indicati i prezzi?","I prezzi del negozio sono indicati in euro (€)."]
 ],
 pt:[
  ["Onde opera a Beulahairs?","A Beulahairs é uma marca de beleza e cuidados capilares orientada para o mercado europeu. Atualmente, o checkout aceita apenas moradas de entrega em Espanha; outros destinos europeus só serão ativados após a verificação de transportadoras, impostos e custos de envio."],
  ["Que produtos posso encontrar?","A coleção inclui perucas, cabelo humano, extensões, produtos de cuidado capilar e acessórios."],
  ["Posso marcar um agendamento?","Sim. Indique o serviço, a data e a hora pretendidos na página de agendamentos. A nossa equipa confirmará a disponibilidade."],
  ["Posso pagar online?","Os pagamentos online são processados de forma segura pela Stripe. Os métodos disponíveis são apresentados no checkout."],
  ["Como posso acompanhar a minha encomenda?","Utilize a página de acompanhamento e introduza o número da encomenda e o endereço de e-mail utilizado na compra."],
  ["Em que moeda são apresentados os preços?","Os preços da loja são apresentados em euros (€)."]
 ],
 nl:[
  ["Waar is Beulahairs actief?","Beulahairs is een op de Europese markt gericht haar- en beautymerk. Afrekenen accepteert momenteel alleen bezorgadressen in Spanje; andere Europese bestemmingen worden pas ingeschakeld nadat vervoerders, belastingen en verzendtarieven zijn gecontroleerd."],
  ["Welke producten kan ik vinden?","De collectie omvat pruiken, echt haar, hairextensions, haarverzorgingsproducten en accessoires."],
  ["Kan ik een afspraak maken?","Ja. Geef je gewenste behandeling, datum en tijd door op de afsprakenpagina. Ons team bevestigt de beschikbaarheid."],
  ["Kan ik online betalen?","Online betalingen worden veilig verwerkt via Stripe. Beschikbare betaalmethoden worden tijdens het afrekenen getoond."],
  ["Hoe kan ik mijn bestelling volgen?","Gebruik de bestelstatuspagina en vul het bestelnummer en het e-mailadres in dat je bij het afrekenen hebt gebruikt."],
  ["In welke valuta worden de prijzen getoond?","De winkelprijzen worden weergegeven in euro's (€)."]
 ]
} as const;
export default function FAQPage(){
 const [language]=useSiteLanguage("es");
 const rows=questions[language];
 const labels=({
  en:{eyebrow:"HELP CENTRE",title:"Frequently asked questions",already:"Already placed an order? ",track:"Track your order."},
  es:{eyebrow:"CENTRO DE AYUDA",title:"Preguntas frecuentes",already:"¿Ya realizaste un pedido? ",track:"Consulta el estado de tu pedido."},
  fr:{eyebrow:"CENTRE D'AIDE",title:"Questions fréquentes",already:"Vous avez déjà passé commande ? ",track:"Suivre votre commande."},
  de:{eyebrow:"HILFEBEREICH",title:"Häufig gestellte Fragen",already:"Haben Sie bereits bestellt? ",track:"Bestellung verfolgen."},
  it:{eyebrow:"CENTRO ASSISTENZA",title:"Domande frequenti",already:"Hai già effettuato un ordine? ",track:"Traccia il tuo ordine."},
  pt:{eyebrow:"CENTRO DE AJUDA",title:"Perguntas frequentes",already:"Já fez uma encomenda? ",track:"Acompanhe a sua encomenda."},
  nl:{eyebrow:"HELPDESK",title:"Veelgestelde vragen",already:"Heb je al een bestelling geplaatst? ",track:"Volg je bestelling."}
 } as const)[language];
 return <main className="min-h-screen bg-[#faf7f2] px-5 py-12"><div className="mx-auto max-w-3xl"><SiteHeader /><p className="mt-12 text-[9px] tracking-[.25em] text-[#b99a6a]">{labels.eyebrow}</p><h1 className="mt-4 font-serif text-5xl text-[#512333]">{labels.title}</h1><div className="mt-10 space-y-4">{rows.map(([q,a])=><details key={q} className="border border-[#e9dfd5] bg-white p-6"><summary className="cursor-pointer font-serif text-xl text-[#512333]">{q}</summary><p className="mt-4 text-sm leading-7 text-[#756963]">{a}</p></details>)}</div><p className="mt-8 text-center text-sm text-[#756963]">{labels.already}<Link href="/orders" className="text-[#512333] underline">{labels.track}</Link></p></div></main>
}