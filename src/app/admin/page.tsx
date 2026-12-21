
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  CalendarDays,
  Users,
  Settings,
  Plus,
  Trash2,
  Pencil,
  Search,
  Menu,
  X,
  Globe,
} from "lucide-react";

type Product = {
  id: number;
  name: string;
  category: string;
  priceEUR: number;
  priceNGN: number;
  stock: number;
};

const initialProducts: Product[] = [
  {
    id: 1,
    name: "Luxury Body Wave Wig",
    category: "Wigs",
    priceEUR: 250,
    priceNGN: 450000,
    stock: 12,
  },
  {
    id: 2,
    name: "Brazilian Straight Hair",
    category: "Human Hair",
    priceEUR: 180,
    priceNGN: 325000,
    stock: 8,
  },
];

export default function AdminPage() {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Wigs");
  const [priceEUR, setPriceEUR] = useState("");
  const [priceNGN, setPriceNGN] = useState("");
  const [stock, setStock] = useState("");

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  function resetForm() {
    setName("");
    setCategory("Wigs");
    setPriceEUR("");
    setPriceNGN("");
    setStock("");
    setEditing(null);
  }

  function saveProduct() {
    if (
      !name.trim() ||
      !priceEUR ||
      !priceNGN ||
      stock === "" ||
      Number(priceEUR) < 0 ||
      Number(priceNGN) < 0 ||
      Number(stock) < 0
    ) {
      alert("Please enter valid information in every field.");
      return;
    }

    const product: Product = {
      id: editing ?? Date.now(),
      name: name.trim(),
      category,
      priceEUR: Number(priceEUR),
      priceNGN: Number(priceNGN),
      stock: Number(stock),
    };

    if (editing !== null) {
      setProducts((current) =>
        current.map((item) => (item.id === editing ? product : item))
      );
    } else {
      setProducts((current) => [...current, product]);
    }

    resetForm();
  }

  function editProduct(product: Product) {
    setEditing(product.id);
    setName(product.name);
    setCategory(product.category);
    setPriceEUR(String(product.priceEUR));
    setPriceNGN(String(product.priceNGN));
    setStock(String(product.stock));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteProduct(id: number) {
    if (confirm("Are you sure you want to delete this product?")) {
      setProducts((current) =>
        current.filter((product) => product.id !== id)
      );
    }
  }

  const navigation = [
    { label: "Dashboard", icon: LayoutDashboard, href: "/admin" },
    { label: "Products", icon: Package, href: "/admin" },
    { label: "Orders", icon: ShoppingBag, href: "/orders" },
    { label: "Appointments", icon: CalendarDays, href: "/appointments" },
    { label: "Customers", icon: Users, href: "/account" },
    { label: "Settings", icon: Settings, href: "/admin" },
  ];

  return (
    <main className="min-h-screen bg-[#FAF7F2] text-[#24191B]">
      <header className="flex items-center justify-between border-b border-[#E8D8C3] bg-white px-5 py-4">
        <Link href="/" className="text-2xl font-bold tracking-wide">
          BEULA<span className="text-[#C6A15B]">HAIRS</span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-gray-500 sm:block">
            Administration
          </span>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg border p-2 md:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <div className="flex min-h-screen">
        <aside
          className={`${
            menuOpen ? "block" : "hidden"
          } w-64 shrink-0 border-r border-[#E8D8C3] bg-white p-5 md:block`}
        >
          <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-gray-400">
            Management
          </p>

          <nav className="space-y-2">
            {navigation.map((item, index) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
                    index === 0
                      ? "bg-[#542536] text-white"
                      : "text-gray-700 hover:bg-[#FAF7F2]"
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/"
            className="mt-10 block text-sm text-[#542536] underline"
          >
            Visit website
          </Link>
        </aside>

        <section className="w-full min-w-0 p-5 md:p-8">
          <div className="mb-8">
            <p className="text-sm text-gray-500">
              Beulahairs business management
            </p>
            <h1 className="mt-1 text-3xl font-semibold">
              Admin Dashboard
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Manage your products and monitor your business.
            </p>
          </div>

          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Products", value: products.length },
              { title: "Orders", value: "Pending integration" },
              { title: "Appointments", value: "Pending integration" },
              { title: "Customers", value: "Pending integration" },
            ].map((stat) => (
              <div
                key={stat.title}
                className="rounded-xl border border-[#E8D8C3] bg-white p-5"
              >
                <p className="text-sm text-gray-500">{stat.title}</p>
                <p className="mt-3 text-xl font-semibold">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-8 lg:grid-cols-[1fr_1.5fr]">
            <div className="rounded-xl border border-[#E8D8C3] bg-white p-5">
              <h2 className="mb-5 text-xl font-semibold">
                {editing !== null ? "Edit product" : "Add a product"}
              </h2>

              <label className="mb-2 block text-sm">Product name</label>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Product name"
                className="mb-4 w-full rounded-lg border p-3 outline-none focus:border-[#C6A15B]"
              />

              <label className="mb-2 block text-sm">Category</label>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="mb-4 w-full rounded-lg border bg-white p-3"
              >
                <option>Wigs</option>
                <option>Human Hair</option>
                <option>Hair Extensions</option>
                <option>Hair Care</option>
                <option>Accessories</option>
              </select>

              <label className="mb-2 block text-sm">Price in EUR (€)</label>
              <input
                type="number"
                min="0"
                value={priceEUR}
                onChange={(event) => setPriceEUR(event.target.value)}
                placeholder="0"
                className="mb-4 w-full rounded-lg border p-3"
              />

              <label className="mb-2 block text-sm">Price in NGN (₦)</label>
              <input
                type="number"
                min="0"
                value={priceNGN}
                onChange={(event) => setPriceNGN(event.target.value)}
                placeholder="0"
                className="mb-4 w-full rounded-lg border p-3"
              />

              <label className="mb-2 block text-sm">Stock quantity</label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(event) => setStock(event.target.value)}
                placeholder="0"
                className="mb-5 w-full rounded-lg border p-3"
              />

              <button
                onClick={saveProduct}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#542536] p-3 font-medium text-white hover:bg-[#3e1b29]"
              >
                {editing !== null ? <Pencil size={18} /> : <Plus size={18} />}
                {editing !== null ? "Save changes" : "Add product"}
              </button>

              {editing !== null && (
                <button
                  onClick={resetForm}
                  className="mt-3 w-full rounded-lg border p-3"
                >
                  Cancel editing
                </button>
              )}
            </div>

            <div className="rounded-xl border border-[#E8D8C3] bg-white p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Product inventory</h2>
                <span className="text-sm text-gray-500">
                  {products.length} products
                </span>
              </div>

              <div className="mb-5 flex items-center gap-2 rounded-lg border px-3">
                <Search size={18} className="text-gray-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search products"
                  className="w-full py-3 outline-none"
                />
              </div>

              {filteredProducts.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No matching products found.
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3 rounded-lg border p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {product.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {product.category} · €{product.priceEUR} · ₦
                          {product.priceNGN.toLocaleString()}
                        </p>
                        <p className="text-xs text-gray-500">
                          Stock: {product.stock}
                        </p>
                      </div>

                      <div className="flex shrink-0 gap-1">
                        <button
                          onClick={() => editProduct(product)}
                          className="rounded-lg p-2 text-[#542536] hover:bg-[#FAF7F2]"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          onClick={() => deleteProduct(product.id)}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-[#E8D8C3] bg-white p-5">
            <div className="flex items-center gap-2">
              <Globe size={20} className="text-[#C6A15B]" />
              <h2 className="font-semibold">Business markets</h2>
            </div>
            <p className="mt-2 text-sm text-gray-600">
              Spain — EUR (€) · Nigeria — NGN (₦)
            </p>
            <p className="mt-3 text-xs text-gray-500">
              Beulahairs Administration · Development preview
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
