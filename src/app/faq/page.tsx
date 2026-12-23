"use client";

import Link from "next/link";
import SiteHeader from "@/components/site-header";
import { useSiteLanguage } from "@/components/use-site-language";

const questions=[
 {q:"¿Dónde opera Beulahairs?",qe:"Where does Beulahairs operate?",a:"Beulahairs está desarrollando su tienda y sus servicios para clientes en España.",ae:"Beulahairs is developing its store and services for customers in Spain."},
 {q:"¿Qué productos puedo encontrar?",qe:"What products can I find?",a:"La colección incluye pelucas, cabello humano, extensiones, productos de cuidado capilar y accesorios.",ae:"The collection includes wigs, human hair, extensions, hair care products and accessories."},
 {q:"¿Puedo reservar una cita?",qe:"Can I book an appointment?",a:"Sí. Puedes enviar tu servicio, fecha y hora preferidos desde la página de reservas. El equipo confirmará la disponibilidad.",ae:"Yes. You can submit your preferred service, date and time on the appointments page. Our team will confirm availability."},
 {q:"¿Puedo pagar online?",qe:"Can I pay online?",a:"Los pagos online estarán disponibles cuando se activen y verifiquen los proveedores de pago.",ae:"Online payments will be available once the payment providers have been activated and verified."},
 {q:"¿Cómo puedo consultar mi pedido?",qe:"How can I track my order?",a:"Utiliza la página de seguimiento e introduce el correo electrónico utilizado al realizar el pedido.",ae:"Use the order tracking page and enter the email address used at checkout."},
 {q:"¿En qué moneda están los precios?",qe:"Which currency are prices shown in?",a:"Los precios de la tienda se muestran en euros (€).",ae:"Store prices are displayed in euros (€)."}
];
export default function FAQPage(){const [language]=useSiteLanguage("es");const en=language==="en";return <main className="min-h-screen bg-[#faf7f2] px-5 py-12"><div className="mx-auto max-w-3xl"><SiteHeader /><p className="mt-12 text-[9px] tracking-[.25em] text-[#b99a6a]">{en?"HELP CENTRE":"CENTRO DE AYUDA"}</p><h1 className="mt-4 font-serif text-5xl text-[#512333]">{en?"Frequently asked questions":"Preguntas frecuentes"}</h1><div className="mt-10 space-y-4">{questions.map(item=><details key={item.q} className="border border-[#e9dfd5] bg-white p-6"><summary className="cursor-pointer font-serif text-xl text-[#512333]">{en?item.qe:item.q}</summary><p className="mt-4 text-sm leading-7 text-[#756963]">{en?item.ae:item.a}</p></details>)}</div><p className="mt-8 text-center text-sm text-[#756963]">{en?"Already placed an order? ":"¿Ya realizaste un pedido? "}<Link href="/orders" className="text-[#512333] underline">{en?"Track your order.":"Consulta el estado de tu pedido."}</Link></p></div></main>}
