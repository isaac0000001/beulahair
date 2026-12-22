import Link from "next/link";
import SiteHeader from "@/components/site-header";

const services=[
 {no:"01",title:"Consulta capilar personal",en:"Personal hair consultation",text:"Hablamos de tu estilo, tus preferencias y lo que buscas para orientarte hacia la opción adecuada."},
 {no:"02",title:"Instalación y colocación de pelucas",en:"Wig fitting and installation",text:"Atención enfocada en un acabado cuidado, cómodo y adaptado a tu estilo."},
 {no:"03",title:"Extensiones y styling",en:"Extensions and styling",text:"Explora opciones para aportar longitud, volumen y una nueva expresión a tu cabello."},
 {no:"04",title:"Cuidado capilar",en:"Hair care",text:"Orientación sobre productos y rutinas para acompañar el cuidado de tu cabello."}
];
export default function ServicesPage(){
 return <main className="min-h-screen bg-[#faf7f2] text-[#302522]">
  <SiteHeader />
  <section className="bg-[#351722] px-6 py-24 text-center text-white md:py-32"><p className="text-[9px] tracking-[.3em] text-[#e8d3bd]">BEULAHAIRS · EXPERIENCIA DE SALÓN</p><h1 className="mt-6 font-serif text-5xl md:text-7xl">Un momento para ti.</h1><p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-white/80">Servicios de belleza y cabello con atención personal, cuidado y elegancia.</p><Link href="/appointments" className="mt-9 inline-block bg-[#faf7f2] px-8 py-4 text-[9px] tracking-[.18em] text-[#512333]">RESERVAR UNA CITA</Link></section>
  <section className="mx-auto max-w-6xl px-6 py-20"><div className="mb-12 max-w-2xl"><p className="text-[9px] tracking-[.25em] text-[#b99a6a]">NUESTROS SERVICIOS</p><h2 className="mt-4 font-serif text-4xl text-[#512333] md:text-5xl">Cuidado pensado para ti.</h2><p className="mt-5 text-sm leading-7 text-[#756963]">Cuéntanos qué necesitas. Enviaremos tu solicitud y nuestro equipo se pondrá en contacto para confirmar disponibilidad y detalles.</p></div><div className="grid gap-5 md:grid-cols-2">{services.map(s=><article key={s.no} className="border border-[#e9dfd5] bg-white p-8 md:p-10"><p className="text-[9px] tracking-[.2em] text-[#b99a6a]">{s.no} / SERVICIO</p><h3 className="mt-5 font-serif text-2xl text-[#512333]">{s.title}</h3><p className="mt-2 text-[9px] uppercase tracking-widest text-[#9b806d]">{s.en}</p><p className="mt-5 text-sm leading-7 text-[#756963]">{s.text}</p></article>)}</div><div className="mt-12 bg-[#eee6df] p-8 text-center md:p-12"><h3 className="font-serif text-3xl text-[#512333]">¿Te gustaría hablar con nuestro equipo?</h3><p className="mt-3 text-sm text-[#756963]">Solicita una cita y nos pondremos en contacto contigo para confirmarla.</p><Link href="/appointments" className="mt-7 inline-block bg-[#512333] px-8 py-4 text-[9px] tracking-[.18em] text-white">SOLICITAR CITA</Link></div></section>
  <footer className="bg-[#351722] px-6 py-9 text-center text-xs tracking-widest text-white">BEULAHAIRS · ESPAÑA © {new Date().getFullYear()}</footer>
 </main>;
}
