import Link from "next/link";
import SiteHeader from "@/components/site-header";
const questions=[
 {q:"¿Dónde opera Beulahairs?",a:"Beulahairs está desarrollando su tienda y sus servicios para clientes en España."},
 {q:"¿Qué productos puedo encontrar?",a:"La colección incluye pelucas, cabello humano, extensiones, productos de cuidado capilar y accesorios."},
 {q:"¿Puedo reservar una cita?",a:"Sí. Puedes enviar tu servicio, fecha y hora preferidos desde la página de reservas. El equipo confirmará la disponibilidad."},
 {q:"¿Puedo pagar online?",a:"Por el momento no se realizan pagos online. Después de recibir tu pedido, el equipo se pondrá en contacto para acordar el pago y la entrega."},
 {q:"¿Cómo puedo consultar mi pedido?",a:"Utiliza la página de seguimiento e introduce el correo electrónico utilizado al realizar el pedido."},
 {q:"¿En qué moneda están los precios?",a:"Los precios de la tienda se muestran en euros (€)."}
];
export default function FAQPage(){return <main className="min-h-screen bg-[#faf7f2] px-5 py-12"><div className="mx-auto max-w-3xl"><SiteHeader /><p className="mt-12 text-[9px] tracking-[.25em] text-[#b99a6a]">CENTRO DE AYUDA</p><h1 className="mt-4 font-serif text-5xl text-[#512333]">Preguntas frecuentes</h1><div className="mt-10 space-y-4">{questions.map(item=><details key={item.q} className="border border-[#e9dfd5] bg-white p-6"><summary className="cursor-pointer font-serif text-xl text-[#512333]">{item.q}</summary><p className="mt-4 text-sm leading-7 text-[#756963]">{item.a}</p></details>)}</div><p className="mt-8 text-center text-sm text-[#756963]">¿Ya realizaste un pedido? <Link href="/orders" className="text-[#512333] underline">Consulta el estado de tu pedido.</Link></p></div></main>}
