
"use client";

import { useState } from "react";

const content = {
  en: {
    home: "Home",
    shop: "Shop",
    about: "About",
    services: "Services",
    contact: "Contact",
    tagline: "Luxury Hair. Timeless Beauty.",
    intro: "Discover the beauty of exceptional hair.",
    description:
      "Explore our exclusive collection of wigs, extensions and premium hair care products.",
    shopNow: "Explore Collection",
    book: "Book an Appointment",
    collection: "Our Collections",
    wigs: "Luxury Wigs",
    extensions: "Hair Extensions",
    care: "Hair Care",
    accessories: "Accessories",
    welcome: "Welcome to Beulahairs",
    aboutText:
      "We believe every woman deserves to feel beautiful, confident and exceptional.",
    appointment: "Your Beauty Appointment",
    contactText: "Experience luxury beauty with Beulahairs.",
    order: "Shop Without Online Payment",
    footer: "Beauty in every detail."
  },
  es: {
    home: "Inicio",
    shop: "Comprar",
    about: "Nosotros",
    services: "Servicios",
    contact: "Contacto",
    tagline: "Cabello de lujo. Belleza eterna.",
    intro: "Descubre la belleza de un cabello excepcional.",
    description:
      "Explora nuestra colección exclusiva de pelucas, extensiones y productos premium para el cuidado del cabello.",
    shopNow: "Explorar colección",
    book: "Reservar una cita",
    collection: "Nuestras colecciones",
    wigs: "Pelucas de lujo",
    extensions: "Extensiones de cabello",
    care: "Cuidado del cabello",
    accessories: "Accesorios",
    welcome: "Bienvenida a Beulahairs",
    aboutText:
      "Creemos que cada mujer merece sentirse bella, segura y especial.",
    appointment: "Tu cita de belleza",
    contactText: "Disfruta de la belleza de lujo con Beulahairs.",
    order: "Compra sin pago en línea",
    footer: "Belleza en cada detalle."
  }
};

const products = [
  {
    name: "Luxury Human Hair Wigs",
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900",
    category: "WIGS"
  },
  {
    name: "Premium Hair Extensions",
    image:
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=900",
    category: "EXTENSIONS"
  },
  {
    name: "Professional Hair Care",
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=900",
    category: "HAIR CARE"
  },
  {
    name: "Beauty Accessories",
    image:
      "https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=900",
    category: "ACCESSORIES"
  }
];

export default function Home() {
  const [language, setLanguage] = useState<"en" | "es">("en");
  const t = content[language];

  return (
    <main>
      <div className="bg-[#542536] text-white text-center pt-20 pb-2 text-xs tracking-widest">
        {t.order}
      </div>

      <header className="fixed top-3 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[1200px] -translate-x-1/2 rounded-full border border-[#eadfd8] bg-[#FAF7F2]/95 px-4 md:px-7 py-3 shadow-lg backdrop-blur-md flex flex-wrap justify-between items-center gap-3">
        <a href="#home" className="hidden sm:block text-xl md:text-2xl font-serif tracking-[4px] text-[#542536]">
          BEULAHAIRS
        </a>

        <nav className="flex min-w-0 flex-1 items-center justify-start sm:justify-end gap-4 md:gap-5 overflow-x-auto whitespace-nowrap text-[10px] md:text-xs tracking-widest uppercase">
          <a href="#home">{t.home}</a>
          <a href="#shop">{t.shop}</a>
          <a href="#about">{t.about}</a>
          <a href="#services">{t.services}</a>
          <a href="#contact">{t.contact}</a>
          <a href="/account">{language === "en" ? "Account" : "Cuenta"}</a>
          <a href="/cart">{language === "en" ? "Bag" : "Cesta"}</a>
          <a href="/orders">{language === "en" ? "Track Order" : "Seguimiento"}</a>

          <button
            onClick={() =>
              setLanguage(language === "en" ? "es" : "en")
            }
            className="border border-[#542536] px-3 py-2 text-[#542536]"
          >
            {language === "en" ? "ESPAÑOL" : "ENGLISH"}
          </button>
        </nav>
      </header>

      <section
        id="home"
        className="min-h-[650px] flex items-center bg-cover bg-center px-8 md:px-20"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(40,20,25,.75), rgba(40,20,25,.08)), url('https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1800')"
        }}
      >
        <div className="max-w-xl text-white py-24">
          <p className="tracking-[5px] text-sm mb-6">
            BEULAHAIRS LUXURY COLLECTION
          </p>

          <h1 className="text-5xl md:text-7xl font-serif leading-tight">
            {t.tagline}
          </h1>

          <p className="mt-7 text-lg leading-8">
            {t.intro}
          </p>

          <p className="mt-3 text-sm leading-7">
            {t.description}
          </p>

          <a
            href="#shop"
            className="inline-block mt-9 bg-[#D9A6A7] text-white px-9 py-4 tracking-widest text-xs"
          >
            {t.shopNow}
          </a>
        </div>
      </section>

      <section id="shop" className="py-24 px-6 md:px-16">
        <div className="text-center mb-14">
          <p className="text-[#B18A70] tracking-[4px] text-xs">
            BEULAHAIRS
          </p>
          <h2 className="text-4xl font-serif mt-4 text-[#542536]">
            {t.collection}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {products.map((product, index) => (
            <a
              href="/shop"
              key={index}
              className="group"
            >
              <div className="overflow-hidden bg-white">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-[350px] object-cover group-hover:scale-105 transition duration-500"
                />
              </div>

              <p className="text-xs tracking-widest text-[#B18A70] mt-5">
                {product.category}
              </p>

              <h3 className="font-serif text-xl mt-2">
                {index === 0 ? t.wigs :
                 index === 1 ? t.extensions :
                 index === 2 ? t.care : t.accessories}
              </h3>
            </a>
          ))}
        </div>
      </section>

      <section
        id="about"
        className="bg-[#F0E7DE] py-24 px-8 text-center"
      >
        <h2 className="text-4xl font-serif text-[#542536]">
          {t.welcome}
        </h2>
        <p className="max-w-2xl mx-auto mt-7 leading-8">
          {t.aboutText}
        </p>
      </section>

      <section
        id="services"
        className="py-24 text-center px-6"
      >
        <h2 className="text-4xl font-serif text-[#542536]">
          {t.appointment}
        </h2>
        <p className="mt-5 text-gray-600">
          {t.contactText}
        </p>
        <a
          href="/appointments"
          className="inline-block mt-8 bg-[#542536] text-white px-10 py-4 text-xs tracking-widest"
        >
          {t.book}
        </a>
      </section>

      <footer
        id="contact"
        className="bg-[#542536] text-white py-14 text-center"
      >
        <h2 className="text-3xl font-serif tracking-[5px]">
          BEULAHAIRS
        </h2>
        <p className="mt-5 text-sm">
          {t.footer}
        </p>
        <p className="mt-5 text-xs text-[#E8D8C3]">
          © 2026 Beulahairs. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
