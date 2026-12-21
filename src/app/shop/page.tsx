"use client";

import { useState } from "react";
import Link from "next/link";

const products = [
  {
    id: 1,
    name: "Brazilian Straight Wig",
    spanish: "Peluca brasileña lisa",
    price: 180,
    category: "Wigs",
    image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=700"
  },
  {
    id: 2,
    name: "Luxury Body Wave",
    spanish: "Ondas corporales de lujo",
    price: 150,
    category: "Wigs",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=700"
  },
  {
    id: 3,
    name: "Premium Hair Extensions",
    spanish: "Extensiones premium",
    price: 120,
    category: "Extensions",
    image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=700"
  },
  {
    id: 4,
    name: "Professional Hair Care",
    spanish: "Cuidado profesional del cabello",
    price: 45,
    category: "Hair Care",
    image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=700"
  },
  {
    id: 5,
    name: "Luxury Hair Accessories",
    spanish: "Accesorios de lujo",
    price: 35,
    category: "Accessories",
    image: "https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=700"
  }
];

export default function Shop() {
  const [language, setLanguage] = useState<"en" | "es">("en");

  function addToCart(product: typeof products[number]) {
    const cart = JSON.parse(
      localStorage.getItem("beulahairs_cart") || "[]"
    );

    cart.push(product);

    localStorage.setItem(
      "beulahairs_cart",
      JSON.stringify(cart)
    );

    alert(language === "en" ? "Product added to cart!" : "¡Producto añadido!");
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2]">

      <header className="bg-[#542536] text-white p-6 flex justify-between items-center">
        <Link href="/" className="text-2xl tracking-widest">
          BEULAHAIRS
        </Link>

        <div className="flex gap-5 text-sm">
          <button onClick={() => setLanguage(language === "en" ? "es" : "en")}>
            {language === "en" ? "ESPAÑOL" : "ENGLISH"}
          </button>

          <Link href="/cart">
            {language === "en" ? "Cart" : "Carrito"}
          </Link>
        </div>
      </header>

      <section className="text-center py-16">
        <p className="text-[#C6A15B] tracking-[5px] text-xs">
          BEULAHAIRS COLLECTION
        </p>

        <h1 className="text-5xl font-serif text-[#542536] mt-5">
          {language === "en" ? "Our Luxury Shop" : "Nuestra Tienda"}
        </h1>

        <p className="mt-5 text-gray-600">
          {language === "en"
            ? "Discover beauty, elegance and quality."
            : "Descubre belleza, elegancia y calidad."}
        </p>
      </section>

      <section className="px-6 md:px-16 pb-20">

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">

          {products.map(product => (

            <div key={product.id} className="bg-white shadow-sm">

              <img
                src={product.image}
                alt={product.name}
                className="w-full h-80 object-cover"
              />

              <div className="p-6">

                <p className="text-xs tracking-widest text-[#C6A15B]">
                  {product.category}
                </p>

                <h2 className="text-xl font-serif mt-3">
                  {language === "en" ? product.name : product.spanish}
                </h2>

                <p className="text-[#542536] text-lg mt-4">
                  €{product.price}
                </p>

                <button
                  onClick={() => addToCart(product)}
                  className="w-full bg-[#542536] text-white py-4 mt-5 text-xs tracking-widest"
                >
                  {language === "en" ? "ADD TO CART" : "AÑADIR AL CARRITO"}
                </button>

              </div>
            </div>

          ))}

        </div>

      </section>

      <footer className="bg-[#542536] text-white text-center p-8">
        BEULAHAIRS © 2026
      </footer>

    </main>
  );
}
