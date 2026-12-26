"use client";

import { useSiteLanguage } from "@/components/use-site-language";

type Product = {
  id: string;
  slug: string;
  nameEn: string;
  nameEs: string;
  nameFR: string;
  nameDE: string;
  nameIT: string;
  namePT: string;
  nameNL: string;
  priceEUR: number;
  imageUrl: string | null;
  stock: number;
};

export default function ProductDetailActions({ product }: { product: Product }) {
  const [language] = useSiteLanguage("es");
  const labels = ({
    en:{add:"ADD TO CART",sold:"SOLD OUT",error:"Your cart could not be updated. Please try again."},
    es:{add:"AÑADIR A LA CESTA",sold:"AGOTADO",error:"No se ha podido actualizar la cesta. Inténtalo de nuevo."},
    fr:{add:"AJOUTER AU PANIER",sold:"ÉPUISÉ",error:"Impossible de mettre à jour le panier. Veuillez réessayer."},
    de:{add:"IN DEN WARENKORB",sold:"AUSVERKAUFT",error:"Warenkorb konnte nicht aktualisiert werden. Bitte versuchen Sie es erneut."},
    it:{add:"AGGIUNGI AL CARRELLO",sold:"ESAURITO",error:"Impossibile aggiornare il carrello. Riprova."},
    pt:{add:"ADICIONAR AO CARRINHO",sold:"ESGOTADO",error:"Não foi possível atualizar o carrinho. Tente novamente."},
    nl:{add:"IN WINKELWAGEN",sold:"UITVERKOCHT",error:"Je winkelwagen kon niet worden bijgewerkt. Probeer het opnieuw."}
  } as const)[language];
  function addToCart() {
    try {
      const amount = Math.min(20, Math.max(1, Number(product.stock) || 0));
      if (!amount) return;
      const raw = window.localStorage.getItem("beulahairs_cart");
      const parsed = raw ? JSON.parse(raw) : [];
      const cart = Array.isArray(parsed) ? parsed.filter((item) => item && typeof item === "object") : [];
      const existing = cart.find((item: { productId?: string }) => item.productId === product.id);
      if (existing) {
        existing.quantity = Math.min(Number(product.stock), 20, Math.max(1, Number(existing.quantity) || 1) + 1);
      } else {
        cart.push({
          id: product.id,
          productId: product.id,
          name: product.nameEn,
          spanish: product.nameEs,
          french: product.nameFR,
          german: product.nameDE,
          italian: product.nameIT,
          portuguese: product.namePT,
          dutch: product.nameNL,
          price: Number(product.priceEUR),
          currency: "EUR",
          market: "Spain",
          priceEUR: Number(product.priceEUR),
          image: product.imageUrl || "",
          quantity: 1,
        });
      }
      window.localStorage.setItem("beulahairs_cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("beulahairs-cart-change"));
      window.location.assign("/cart");
    } catch {
      window.alert(labels.error);
    }
  }

  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={product.stock < 1}
      className="mt-8 w-full border border-[#512333] bg-[#512333] px-6 py-4 text-xs font-semibold tracking-[.18em] text-white transition hover:bg-[#351722] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {product.stock > 0 ? labels.add : labels.sold}
    </button>
  );
}
