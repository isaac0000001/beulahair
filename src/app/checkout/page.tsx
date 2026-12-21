"use client";

import { useState } from "react";
import Link from "next/link";

export default function CheckoutPage() {
  const [language, setLanguage] = useState<"en" | "es">("en");
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    country: "",
    city: "",
    address: "",
    notes: ""
  });

  const cart = typeof window !== "undefined"
    ? JSON.parse(localStorage.getItem("beulahairs_cart") || "[]")
    : [];

  const total = cart.reduce(
    (sum: number, item: { price: number }) => sum + item.price,
    0
  );

  function submitOrder(e: React.FormEvent) {
    e.preventDefault();

    if (cart.length === 0) {
      alert("Your cart is empty.");
      return;
    }

    const order = {
      id: "BEU-" + Date.now(),
      customer: form,
      products: cart,
      total,
      status: "Pending",
      date: new Date().toISOString()
    };

    const orders = JSON.parse(
      localStorage.getItem("beulahairs_orders") || "[]"
    );

    orders.push(order);

    localStorage.setItem(
      "beulahairs_orders",
      JSON.stringify(orders)
    );

    localStorage.removeItem("beulahairs_cart");

    setSubmitted(true);
  }

  const t = language === "en"
    ? {
        title: "Complete Your Order",
        name: "Full Name",
        email: "Email Address",
        phone: "Phone Number",
        country: "Country",
        city: "City",
        address: "Delivery Address",
        notes: "Additional Information",
        submit: "SUBMIT ORDER",
        success: "Your order has been submitted!",
        message: "Beulahairs will contact you to arrange payment and delivery.",
        back: "Return to Shop"
      }
    : {
        title: "Completa tu Pedido",
        name: "Nombre Completo",
        email: "Correo Electrónico",
        phone: "Número de Teléfono",
        country: "País",
        city: "Ciudad",
        address: "Dirección de Entrega",
        notes: "Información Adicional",
        submit: "ENVIAR PEDIDO",
        success: "¡Tu pedido ha sido enviado!",
        message: "Beulahairs se pondrá en contacto contigo para organizar el pago y la entrega.",
        back: "Volver a la Tienda"
      };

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

      <section className="max-w-3xl mx-auto px-6 py-16">

        {submitted ? (

          <div className="bg-white p-12 text-center shadow-sm">

            <h1 className="text-3xl font-serif text-[#542536]">
              {t.success}
            </h1>

            <p className="mt-6 text-gray-600">
              {t.message}
            </p>

            <Link
              href="/shop"
              className="inline-block bg-[#542536] text-white px-8 py-4 mt-8"
            >
              {t.back}
            </Link>

          </div>

        ) : (

          <div className="bg-white p-8 md:p-12 shadow-sm">

            <h1 className="text-4xl font-serif text-[#542536] mb-8">
              {t.title}
            </h1>

            <form onSubmit={submitOrder} className="space-y-5">

              {Object.entries({
                name: t.name,
                email: t.email,
                phone: t.phone,
                country: t.country,
                city: t.city,
                address: t.address
              }).map(([key, label]) => (

                <div key={key}>
                  <label className="block text-sm mb-2">
                    {label}
                  </label>

                  <input
                    required
                    type={key === "email" ? "email" : "text"}
                    value={form[key as keyof typeof form]}
                    onChange={e =>
                      setForm({
                        ...form,
                        [key]: e.target.value
                      })
                    }
                    className="w-full border border-gray-300 p-4 outline-none focus:border-[#C6A15B]"
                  />
                </div>

              ))}

              <div>
                <label className="block text-sm mb-2">
                  {t.notes}
                </label>

                <textarea
                  value={form.notes}
                  onChange={e =>
                    setForm({
                      ...form,
                      notes: e.target.value
                    })
                  }
                  className="w-full border border-gray-300 p-4"
                  rows={4}
                />
              </div>

              <div className="bg-[#FAF7F2] p-5">
                <p className="text-lg text-[#542536]">
                  Order total: €{total.toFixed(2)}
                </p>

                <p className="text-sm text-gray-600 mt-2">
                  No online payment is required.
                </p>
              </div>

              <button
                type="submit"
                className="w-full bg-[#542536] text-white py-5 tracking-widest"
              >
                {t.submit}
              </button>

            </form>

          </div>

        )}

      </section>

      <footer className="bg-[#542536] text-white text-center p-8">
        BEULAHAIRS © 2026
      </footer>

    </main>
  );
}
