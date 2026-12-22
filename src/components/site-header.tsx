import Link from "next/link";

const links=[
  {href:"/",label:"Inicio"},
  {href:"/shop",label:"Colecciones"},
  {href:"/about",label:"Nosotros"},
  {href:"/services",label:"Servicios"},
  {href:"/appointments",label:"Citas"},
  {href:"/orders",label:"Pedidos"},
  {href:"/contact",label:"Contacto"},
  {href:"/faq",label:"Ayuda"}
];

export default function SiteHeader(){
  return <header className="site-header" aria-label="Beulahairs site header">
    <Link href="/" className="brand-mark" aria-label="Beulahairs, inicio">BEULAHAIRS<span>BEAUTY, REFINED</span></Link>
    <nav className="main-nav" aria-label="Navegación principal">
      {links.map(link=><Link key={link.href} href={link.href}>{link.label}</Link>)}
    </nav>
    <div className="header-actions">
      <Link href="/account" className="header-link">Cuenta</Link>
      <Link href="/cart" className="bag-link" aria-label="Cesta de compra">♡ <span>Cesta</span></Link>
    </div>
  </header>;
}
