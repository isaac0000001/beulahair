"use client";

import Link from "next/link";
import { useState } from "react";
import { useSiteLanguage } from "@/components/use-site-language";

type Product = {
  id: string; slug: string; nameEn: string; nameEs: string;
  descriptionEn: string; descriptionEs: string; category: string;
  priceEUR: number; stock: number; imageUrl: string | null; imageAlt: string;
};

export default function ProductDetails({ product }: { product: Product }) {
  const [language] = useSiteLanguage("es");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const isSpanish = language === "es";
  const name = isSpanish ? product.nameEs : product.nameEn;
  const description = isSpanish ? product.descriptionEs : product.descriptionEn;
  const maxQuantity = Math.max(1, Math.min(20, product.stock || 1));

  function addToCart() {
    if (product.stock < 1) return;
    try {
      const raw = window.localStorage.getItem("beulahairs_cart");
      const parsed = raw ? JSON.parse(raw) : [];
      const cart = Array.isArray(parsed) ? parsed.filter(item => item && typeof item === "object") : [];
      const existing = cart.find((item: any) => item.productId === product.id);
      const amount = Math.max(1, Math.min(maxQuantity, quantity));
      if (existing) existing.quantity = Math.min(maxQuantity, 20, Math.max(1, Number(existing.quantity) || 1) + amount);
      else cart.push({
        id: product.id, productId: product.id, name: product.nameEn, spanish: product.nameEs,
        price: product.priceEUR, currency: "EUR", market: "Spain", priceEUR: product.priceEUR,
        image: product.imageUrl || "", quantity: amount,
      });
      window.localStorage.setItem("beulahairs_cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("beulahairs-cart-change"));
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    } catch {
      setAdded(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#faf7f2] text-[#302522]">
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-2 md:px-12 md:py-20">
        <div className="overflow-hidden rounded-xl bg-[#eee6df]">
          {product.imageUrl ? <img src={product.imageUrl} alt={product.imageAlt || name} className="h-full max-h-[720px] min-h-[360px] w-full object-cover" /> :
            <div className="flex min-h-[360px] items-center justify-center font-serif text-3xl">BEULAHAIRS</div>}
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-xs uppercase tracking-[.24em] text-[#756963]">BEULAHAIRS · {product.category.replaceAll("-", " ")}</p>
          <h1 className="mt-5 font-serif text-4xl text-[#512333] md:text-5xl">{name}</h1>
          <p className="mt-6 whitespace-pre-line text-base leading-8 text-[#756963]">{description}</p>
          <p className="mt-8 font-serif text-3xl text-[#512333]">{new Intl.NumberFormat(isSpanish ? "es-ES" : "en-IE", { style: "currency", currency: "EUR" }).format(product.priceEUR)}</p>
          <p className="mt-2 text-xs uppercase tracking-widest text-[#756963]">{product.stock > 0 ? (isSpanish ? "Disponible" : "In stock") : (isSpanish ? "Agotado" : "Out of stock")}</p>
          {product.stock > 0 && <div className="mt-8 flex items-center gap-4">
            <label className="text-sm">{isSpanish ? "Cantidad" : "Quantity"}
              <input aria-label={isSpanish ? "Cantidad" : "Quantity"} type="number" min="1" max={maxQuantity} value={quantity}
                onChange={event => setQuantity(Math.max(1, Math.min(maxQuantity, Number(event.target.value) || 1)))}
                className="ml-3 w-20 rounded-lg border border-[#d9cec4] bg-white p-3" />
            </label>
          </div>}
          <button type="button" onClick={addToCart} disabled={product.stock < 1}
            className="mt-7 w-full rounded-lg bg-[#8CC63E] px-8 py-4 text-xs font-semibold tracking-[.18em] text-[#3F4938] disabled:cursor-not-allowed disabled:opacity-40">
            {added ? (isSpanish ? "AÑADIDO A LA CESTA" : "ADDED TO CART") : (isSpanish ? "AÑADIR A LA CESTA" : "ADD TO CART")}
          </button>
          <Link href="/shop" className="mt-5 text-center text-sm text-[#58664B] underline underline-offset-4">{isSpanish ? "Volver a la tienda" : "Back to shop"}</Link>
        </div>
      </section>
    </main>
  );
}
