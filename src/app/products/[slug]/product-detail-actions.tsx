"use client";

type Product = {
  id: string;
  slug: string;
  nameEn: string;
  nameEs: string;
  priceEUR: number;
  imageUrl: string | null;
  stock: number;
};

export default function ProductDetailActions({ product }: { product: Product }) {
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
      window.alert("No se ha podido actualizar la cesta. Please try again.");
    }
  }

  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={product.stock < 1}
      className="mt-8 w-full border border-[#512333] bg-[#512333] px-6 py-4 text-xs font-semibold tracking-[.18em] text-white transition hover:bg-[#351722] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {product.stock > 0 ? "AÑADIR A LA CESTA · ADD TO CART" : "AGOTADO · SOLD OUT"}
    </button>
  );
}
