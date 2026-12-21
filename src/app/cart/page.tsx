"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface CartProduct {
  id: number;
  name: string;
  spanish: string;
  price: number;
  image: string;
}

export default function CartPage() {
  const [cart, setCart] = useState<CartProduct[]>([]);
  const [language, setLanguage] = useState<"en" | "es">("en");

  useEffect(() => {
    const savedCart = localStorage.getItem("beulahairs_cart");

    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, []);

  function removeProduct(index: number) {
    const updatedCart = cart.filter((_, i) => i !== index);

    setCart(updatedCart);

    localStorage.setItem(
      "beulahairs_cart",
      JSON.stringify(updatedCart)
    );
  }

  const total = cart.reduce(
    (sum, product) => sum + product.price,
    0
  );

  return (
    <main className="min-h-screen bg-[#FAF7F2]">

      <header className="bg-[#542536] text-white p-6 flex justify-between">
        <Link href="/" className="text-2xl tracking-widest">
          BEULAHAIRS
        </Link>

        <button
          onClick={() =>
            setLanguage(language === "en" ? "es" : "en")
          }
        >
          {language === "en" ? "ESPAÑOL" : "ENGLISH"}
        </button>
      </header>

      <section className="max-w-5xl mx-auto px-6 py-16">

        <h1 className="text-4xl font-serif text-[#542536] mb-10">
          {language === "en" ? "Your Shopping Cart" : "Tu carrito"}
        </h1>

        {cart.length === 0 ? (

          <div className="bg-white p-12 text-center">

            <p className="text-gray-500 mb-8">
              {language === "en"
                ? "Your shopping cart is empty."
                : "Tu carrito está vacío."}
            </p>

            <Link
              href="/shop"
              className="inline-block bg-[#542536] text-white px-8 py-4"
            >
              {language === "en" ? "EXPLORE SHOP" : "EXPLORAR TIENDA"}
            </Link>

          </div>

        ) : (

          <div className="bg-white p-6">

            {cart.map((product, index) => (

              <div
                key={`${product.id}-${index}`}
                className="flex flex-wrap items-center gap-5 border-b py-6"
              >

                <img
                  src={product.image}
                  alt={product.name}
                  className="w-24 h-28 object-cover"
                />

                <div className="flex-1">

                  <h2 className="font-serif text-xl text-[#542536]">
                    {language === "en"
                      ? product.name
                      : product.spanish}
                  </h2>

                  <p className="mt-3">
                    €{product.price.toFixed(2)}
                  </p>

                </div>

                <button
                  onClick={() => removeProduct(index)}
                  className="text-red-600 text-sm"
                >
                  {language === "en" ? "Remove" : "Eliminar"}
                </button>

              </div>

            ))}

            <div className="mt-10 text-right">

              <p className="text-xl font-serif text-[#542536]">
                {language === "en" ? "Total" : "Total"}:
                {" "}€{total.toFixed(2)}
              </p>

              <Link
                href="/checkout"
                className="inline-block bg-[#542536] text-white px-10 py-4 mt-7"
              >
                {language === "en"
                  ? "PROCEED TO ORDER"
                  : "CONTINUAR CON EL PEDIDO"}
              </Link>

            </div>

          </div>

        )}

      </section>

      <footer className="bg-[#542536] text-white text-center p-8">
        BEULAHAIRS © 2026
      </footer>

    </main>
  );
}
