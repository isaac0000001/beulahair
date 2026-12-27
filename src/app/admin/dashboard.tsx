"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import AdminSessionManagement from "./session-management";
import AdminMfaManagement from "./mfa-management";

type Product = {
  id: string; slug: string; name_en: string; name_es: string;
  description_en: string; description_es: string; name_fr: string; description_fr: string; name_de: string; description_de: string; name_it: string; description_it: string; name_pt: string; description_pt: string; name_nl: string; description_nl: string; category: string;
  seo_title?: string; seo_description?: string; seo_focus_keyword?: string; seo_keywords?: string; seo_image_alt?: string; seo_title_en?: string; seo_description_en?: string; seo_image_alt_en?: string; seo_title_es?: string; seo_description_es?: string; seo_image_alt_es?: string; seo_title_fr?: string; seo_description_fr?: string; seo_image_alt_fr?: string; seo_title_de?: string; seo_description_de?: string; seo_image_alt_de?: string; seo_title_it?: string; seo_description_it?: string; seo_image_alt_it?: string; seo_title_pt?: string; seo_description_pt?: string; seo_image_alt_pt?: string; seo_title_nl?: string; seo_description_nl?: string; seo_image_alt_nl?: string;
  price_eur: string | number;
  stock_quantity: number; reserved_stock?: number; available_stock?: number; image_url: string | null; is_active: boolean; is_featured: boolean;
};
type Row = Record<string, any>;
const blank = {
  nameEn: "", nameEs: "", descriptionEn: "", descriptionEs: "", name_fr: "", description_fr: "", name_de: "", description_de: "", name_it: "", description_it: "", name_pt: "", description_pt: "", name_nl: "", description_nl: "",
  category: "wigs", priceEUR: "", stock: "0", imageUrl: "",
  isActive: true, isFeatured: false,
  seoTitle: "", seoDescription: "", seoDescriptionEn: "", seoFocusKeyword: "", seoKeywords: "", seoImageAlt: "", seo_title_en: "", seo_description_en: "", seo_image_alt_en: "", seo_title_es: "", seo_description_es: "", seo_image_alt_es: "", seo_title_fr: "", seo_description_fr: "", seo_image_alt_fr: "", seo_title_de: "", seo_description_de: "", seo_image_alt_de: "", seo_title_it: "", seo_description_it: "", seo_image_alt_it: "", seo_title_pt: "", seo_description_pt: "", seo_image_alt_pt: "", seo_title_nl: "", seo_description_nl: "", seo_image_alt_nl: "",
};

export default function AdminDashboard({ admin }: { admin: { full_name: string; email: string; role: string } }) {
  const router = useRouter();
  const [tab, setTab] = useState("Products");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Row[]>([]);
  const [appointments, setAppointments] = useState<Row[]>([]);
  const [customers, setCustomers] = useState<Row[]>([]);
  const [discounts, setDiscounts] = useState<Row[]>([]);
  const [messages, setMessages] = useState<Row[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [discountForm, setDiscountForm] = useState({ code: "", type: "percentage", value: "", currency: "EUR", descriptionEn: "", descriptionEs: "" });
  const [translating, setTranslating] = useState(false);
  const [seoResearching, setSeoResearching] = useState(false);
  const [seoSuggestions, setSeoSuggestions] = useState<any | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [admins, setAdmins] = useState<Row[]>([]);
  const [adminForm, setAdminForm] = useState({ fullName: "", email: "", password: "" });
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  useEffect(() => {
    if (tab !== "Administrators" || admin.role !== "owner") return;
    let active = true;
    fetch("/api/admin/administrators", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load administrators.");
        if (active) setAdmins(data.administrators || []);
      })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : "Could not load administrators."); });
    return () => { active = false; };
  }, [tab, admin.role]);

  async function createAdministrator(event: FormEvent) {
    event.preventDefault();
    setCreatingAdmin(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/administrators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adminForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create administrator.");
      setAdminForm({ fullName: "", email: "", password: "" });
      setAdmins(current => [...current, data.administrator]);
      setNotice("The second administrator account has been created successfully.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not create administrator.");
    } finally {
      setCreatingAdmin(false);
    }
  }


  async function loadAll() {
    setLoading(true);
    try {
      const paths = ["/api/admin/products", "/api/admin/orders", "/api/admin/appointments", "/api/admin/customers", "/api/admin/discounts", "/api/admin/messages"];
      const responses = await Promise.all(paths.map(path => fetch(path, { cache: "no-store" })));
      const data = await Promise.all(responses.map(async response => {
        const value = await response.json();
        if (!response.ok) throw new Error(value.error || "Unable to load administration data.");
        return value;
      }));
      setProducts(data[0].products || []);
      setOrders(data[1].orders || []);
      setAppointments(data[2].appointments || []);
      setCustomers(data[3].customers || []);
      setDiscounts(data[4].discounts || []);
      setMessages(data[5].messages || []);
      setNotice("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadAll(); }, []);

  async function signOut() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  function editProduct(product: Product) {
    setEditing(product.id);
    setForm({
      nameEn: product.name_en, nameEs: product.name_es,
      descriptionEn: product.description_en || "", descriptionEs: product.description_es || "", name_fr: product.name_fr || "", description_fr: product.description_fr || "", name_de: product.name_de || "", description_de: product.description_de || "", name_it: product.name_it || "", description_it: product.description_it || "", name_pt: product.name_pt || "", description_pt: product.description_pt || "", name_nl: product.name_nl || "", description_nl: product.description_nl || "",
      category: product.category, priceEUR: String(product.price_eur),
      stock: String(product.stock_quantity),
      imageUrl: product.image_url || "", isActive: product.is_active, isFeatured: product.is_featured,
      seoTitle: product.seo_title || "", seoDescription: product.seo_description || "", seoDescriptionEn: product.seo_description_en || "",
      seoFocusKeyword: product.seo_focus_keyword || "", seoKeywords: product.seo_keywords || "",
      seoImageAlt: product.seo_image_alt || "", seo_title_en: product.seo_title_en || "", seo_description_en: product.seo_description_en || "", seo_image_alt_en: product.seo_image_alt_en || "", seo_title_es: product.seo_title_es || "", seo_description_es: product.seo_description_es || "", seo_image_alt_es: product.seo_image_alt_es || "", seo_title_fr: product.seo_title_fr || "", seo_description_fr: product.seo_description_fr || "", seo_image_alt_fr: product.seo_image_alt_fr || "", seo_title_de: product.seo_title_de || "", seo_description_de: product.seo_description_de || "", seo_image_alt_de: product.seo_image_alt_de || "", seo_title_it: product.seo_title_it || "", seo_description_it: product.seo_description_it || "", seo_image_alt_it: product.seo_image_alt_it || "", seo_title_pt: product.seo_title_pt || "", seo_description_pt: product.seo_description_pt || "", seo_image_alt_pt: product.seo_image_alt_pt || "", seo_title_nl: product.seo_title_nl || "", seo_description_nl: product.seo_description_nl || "", seo_image_alt_nl: product.seo_image_alt_nl || "",
    });
    setSeoSuggestions(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function translateProductFields() {
    const name = form.nameEn.trim();
    const description = form.descriptionEn.trim();
    if (!name && !description) { setNotice("Enter an English product name or description first."); return; }
    setTranslating(true); setNotice("");
    try {
      const response = await fetch("/api/admin/translate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Translation failed.");
      setForm(current => ({
        ...current,
        nameEs: data.name || current.nameEs,
        descriptionEs: data.description || current.descriptionEs,
      }));
      setNotice("Spanish translation added. Please review it before saving.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Translation failed. Please try again.");
    } finally { setTranslating(false); }
  }

  async function translateOnBlur(field: "name" | "description") {
    const english = field === "name" ? form.nameEn.trim() : form.descriptionEn.trim();
    const spanish = field === "name" ? form.nameEs.trim() : form.descriptionEs.trim();
    if (!english || spanish) return;
    try {
      const response = await fetch("/api/admin/translate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(field === "name" ? { name: english } : { description: english }),
      });
      const data = await response.json();
      if (!response.ok) return;
      setForm(current => field === "name"
        ? { ...current, nameEs: current.nameEs || data.name || "" }
        : { ...current, descriptionEs: current.descriptionEs || data.description || "" });
    } catch { /* Manual translation button remains available if the service is offline. */ }
  }

  async function generateProductSeo() {
    if (!form.nameEn.trim() && !form.nameEs.trim()) { setNotice("Enter a product name before researching SEO."); return; }
    setSeoResearching(true); setSeoSuggestions(null); setNotice("Researching European search results and preparing SEO suggestions…");
    try {
      const response = await fetch("/api/admin/seo", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameEn: form.nameEn, nameEs: form.nameEs, descriptionEn: form.descriptionEn,
          descriptionEs: form.descriptionEs, category: form.category,
          name_fr: form.name_fr, description_fr: form.description_fr,
          name_de: form.name_de, description_de: form.description_de,
          name_it: form.name_it, description_it: form.description_it,
          name_pt: form.name_pt, description_pt: form.description_pt,
          name_nl: form.name_nl, description_nl: form.description_nl,
          seo_title_en: form.seo_title_en,
          seo_description_en: form.seo_description_en,
          seo_image_alt_en: form.seo_image_alt_en,
          seo_title_es: form.seo_title_es,
          seo_description_es: form.seo_description_es,
          seo_image_alt_es: form.seo_image_alt_es,
          seo_title_fr: form.seo_title_fr,
          seo_description_fr: form.seo_description_fr,
          seo_image_alt_fr: form.seo_image_alt_fr,
          seo_title_de: form.seo_title_de,
          seo_description_de: form.seo_description_de,
          seo_image_alt_de: form.seo_image_alt_de,
          seo_title_it: form.seo_title_it,
          seo_description_it: form.seo_description_it,
          seo_image_alt_it: form.seo_image_alt_it,
          seo_title_pt: form.seo_title_pt,
          seo_description_pt: form.seo_description_pt,
          seo_image_alt_pt: form.seo_image_alt_pt,
          seo_title_nl: form.seo_title_nl,
          seo_description_nl: form.seo_description_nl,
          seo_image_alt_nl: form.seo_image_alt_nl,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "SEO research could not be completed.");
      setSeoSuggestions({ ...data.suggestions, sources: data.sources || [] });
      setNotice("SEO research is ready. Review the suggestions below and choose which to apply.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "SEO research failed. Please try again.");
    } finally { setSeoResearching(false); }
  }

  function applySeoSuggestions() {
    if (!seoSuggestions) return;
    setForm(current => ({
      ...current,
      descriptionEn: seoSuggestions.descriptionEn || current.descriptionEn,
      descriptionEs: seoSuggestions.descriptionEs || current.descriptionEs,
      seoTitle: seoSuggestions.seoTitle || current.seoTitle,
      seoDescription: seoSuggestions.metaDescriptionEs || current.seoDescription,
      seoDescriptionEn: seoSuggestions.seo_description_en || seoSuggestions.metaDescriptionEn || current.seoDescriptionEn,
      seoFocusKeyword: seoSuggestions.primaryKeyword || current.seoFocusKeyword,
      seoKeywords: [...(seoSuggestions.secondaryKeywords || []), ...(seoSuggestions.longTailKeywords || [])].join(", ") || current.seoKeywords,
      seoImageAlt: seoSuggestions.imageAltEs || current.seoImageAlt,
      seo_title_en: seoSuggestions.seo_title_en || current.seo_title_en,
      seo_description_en: seoSuggestions.seo_description_en || seoSuggestions.metaDescriptionEn || current.seo_description_en,
      seo_image_alt_en: seoSuggestions.seo_image_alt_en || current.seo_image_alt_en,
      seo_title_es: seoSuggestions.seo_title_es || current.seo_title_es,
      seo_description_es: seoSuggestions.seo_description_es || current.seo_description_es,
      seo_image_alt_es: seoSuggestions.seo_image_alt_es || current.seo_image_alt_es,
      seo_title_fr: seoSuggestions.seo_title_fr || current.seo_title_fr,
      seo_description_fr: seoSuggestions.seo_description_fr || current.seo_description_fr,
      seo_image_alt_fr: seoSuggestions.seo_image_alt_fr || current.seo_image_alt_fr,
      seo_title_de: seoSuggestions.seo_title_de || current.seo_title_de,
      seo_description_de: seoSuggestions.seo_description_de || current.seo_description_de,
      seo_image_alt_de: seoSuggestions.seo_image_alt_de || current.seo_image_alt_de,
      seo_title_it: seoSuggestions.seo_title_it || current.seo_title_it,
      seo_description_it: seoSuggestions.seo_description_it || current.seo_description_it,
      seo_image_alt_it: seoSuggestions.seo_image_alt_it || current.seo_image_alt_it,
      seo_title_pt: seoSuggestions.seo_title_pt || current.seo_title_pt,
      seo_description_pt: seoSuggestions.seo_description_pt || current.seo_description_pt,
      seo_image_alt_pt: seoSuggestions.seo_image_alt_pt || current.seo_image_alt_pt,
      seo_title_nl: seoSuggestions.seo_title_nl || current.seo_title_nl,
      seo_description_nl: seoSuggestions.seo_description_nl || current.seo_description_nl,
      seo_image_alt_nl: seoSuggestions.seo_image_alt_nl || current.seo_image_alt_nl,
    }));
    setNotice("Suggestions copied into the editable product fields. Review them before saving.");
  }

  async function uploadProductPhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setNotice("Please choose an image file."); return; }
    if (file.size > 12 * 1024 * 1024) { setNotice("Choose an image smaller than 12 MB."); return; }
    setUploadingPhoto(true); setNotice("");
    try {
      const image = new Image();
      const objectUrl = URL.createObjectURL(file);
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Could not open this image."));
        image.src = objectUrl;
      });
      const maxSide = 1200;
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Photo processing is not supported on this device.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
      if (dataUrl.length > 900000) throw new Error("This photo is still too large. Choose a smaller image.");
      setForm(current => ({ ...current, imageUrl: dataUrl }));
      setNotice("Photo attached. Save the product to store it.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not attach photo.");
    } finally { setUploadingPhoto(false); }
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    let productToSave = { ...form };
    setTranslating(true);
    try {
      // Complete missing Spanish fields before submitting. This avoids a race
      // when the user taps Save immediately after leaving an English field.
      if (!productToSave.nameEs.trim() || (productToSave.descriptionEn.trim() && !productToSave.descriptionEs.trim())) {
        const translationResponse = await fetch("/api/admin/translate", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: productToSave.nameEs.trim() ? "" : productToSave.nameEn,
            description: productToSave.descriptionEs.trim() ? "" : productToSave.descriptionEn,
          }),
        });
        const translationData = await translationResponse.json();
        if (!translationResponse.ok) throw new Error(translationData.error || "Spanish translation could not be completed. Please enter the Spanish fields manually.");
        productToSave = {
          ...productToSave,
          nameEs: productToSave.nameEs.trim() || translationData.name || "",
          descriptionEs: productToSave.descriptionEs.trim() || translationData.description || "",
        };
        setForm(productToSave);
      }
      if (!productToSave.nameEs.trim()) throw new Error("Please enter the product name in Spanish before saving.");
      setNotice("Saving product…");
      const response = await fetch(editing ? `/api/admin/products/${editing}` : "/api/admin/products", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productToSave),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save product.");
      setForm(blank); setEditing(null); setSeoSuggestions(null); setNotice("Product saved successfully."); await loadAll();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save product. Please try again.");
    } finally {
      setTranslating(false);
    }
  }

  async function archiveProduct(id: string) {
    if (!window.confirm("Hide this product from the shop?")) return;
    const response = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) { setNotice(data.error || "Could not archive product."); return; }
    setNotice("Product hidden from the shop."); await loadAll();
  }

  async function updateStatus(path: string, id: string, body: Row) {
    const response = await fetch(`${path}/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) { setNotice(data.error || "Update failed."); return; }
    setNotice("Changes saved."); await loadAll();
  }

  async function createDiscount(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/admin/discounts", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(discountForm),
    });
    const data = await response.json();
    if (!response.ok) { setNotice(data.error || "Could not create discount."); return; }
    setDiscountForm({ code: "", type: "percentage", value: "", currency: "EUR", descriptionEn: "", descriptionEs: "" });
    setNotice("Discount created."); await loadAll();
  }

  const tabs = ["Products", "Orders", "Appointments", "Customers", "Discounts", "Messages", "Security", ...(admin.role === "owner" ? ["Administrators"] : [])];
  return (
    <main className="min-h-screen bg-[#FAF7F2] text-[#24191B]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8D8C3] bg-white px-5 py-4">
        <a href="/" className="text-2xl font-serif tracking-widest text-[#542536]">BEULAHAIRS</a>
        <div className="flex items-center gap-4 text-sm">
          <span className="hidden text-gray-600 sm:block">{admin.full_name} · {admin.role}</span>
          <button onClick={signOut} className="rounded-lg border px-4 py-2">Sign out</button>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <p className="text-xs uppercase tracking-[4px] text-[#C6A15B]">Business management</p>
        <h1 className="mt-2 font-serif text-4xl text-[#542536]">Admin dashboard</h1>
        <p className="mt-2 max-w-2xl text-base leading-7 text-gray-600">This page is designed for everyday shop staff. Choose Products to add or change items. Fill in the boxes and press Save. You do not need to use GitHub or write code.</p>
        <nav className="mt-7 flex gap-2 overflow-x-auto pb-2">
          {tabs.map(item => <button key={item} onClick={() => setTab(item)} className={`whitespace-nowrap rounded-lg px-4 py-3 text-sm ${tab === item ? "bg-[#542536] text-white" : "border bg-white"}`}>{item}</button>)}
        </nav>
        {notice && <p role="status" className="my-4 rounded-lg bg-white p-3 text-sm">{notice}</p>}
        {loading ? <p className="py-10 text-gray-600">Loading business data…</p> : (
          <>
            <div className="my-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[["Products", products.length], ["Orders", orders.length], ["Appointments", appointments.length], ["Customers", customers.length]].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-[#E8D8C3] bg-white p-5"><p className="text-sm text-gray-500">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>)}
            </div>
            {tab === "Products" && <section className="grid gap-6 lg:grid-cols-[minmax(280px,0.8fr)_1.2fr]">
              <form onSubmit={saveProduct} className="space-y-3 rounded-xl border border-[#E8D8C3] bg-white p-5">
                <h2 className="text-xl font-semibold">{editing ? "Edit product" : "Add a new product"}</h2><p className="rounded-lg bg-[#F3F8E8] p-3 text-sm leading-6 text-gray-700">Simple steps: enter the product names, descriptions, category, price in euros and stock. Then press the large Save button.</p>
                <label className="block text-sm font-semibold">Product name in English<input required aria-label="Product name in English" placeholder="Example: Black Curly Wig" value={form.nameEn} onChange={e => setForm({...form,nameEn:e.target.value})} onBlur={() => void translateOnBlur("name")} className="w-full rounded-lg border p-3" />
                </label><div className="flex flex-wrap items-center justify-between gap-2"><label className="block text-sm font-semibold">Product name in Spanish</label><button type="button" disabled={translating} onClick={translateProductFields} className="rounded-lg border border-[#C6A15B] px-3 py-2 text-xs font-semibold text-[#542536] disabled:opacity-50">{translating ? "Translating…" : "Translate English to Spanish"}</button></div><input required aria-label="Product name in Spanish" placeholder="Nombre del producto en español" value={form.nameEs} onChange={e => setForm({...form,nameEs:e.target.value})} className="w-full rounded-lg border p-3" />
                <label className="block text-sm font-semibold">Description in English<textarea aria-label="Description in English" placeholder="Describe the product in English" value={form.descriptionEn} onChange={e => setForm({...form,descriptionEn:e.target.value})} onBlur={() => void translateOnBlur("description")} className="w-full rounded-lg border p-3" rows={3} />
                </label><div className="flex flex-wrap items-center justify-between gap-2"><label className="block text-sm font-semibold">Description in Spanish</label><button type="button" disabled={translating} onClick={translateProductFields} className="rounded-lg border border-[#C6A15B] px-3 py-2 text-xs font-semibold text-[#542536] disabled:opacity-50">{translating ? "Translating…" : "Fill Spanish translation"}</button></div><textarea aria-label="Description in Spanish" placeholder="Describe el producto en español" value={form.descriptionEs} onChange={e => setForm({...form,descriptionEs:e.target.value})} className="w-full rounded-lg border p-3" rows={3} />
                <details className="rounded-xl border border-[#D8E9B6] bg-[#FBFDF7] p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-[#30451F]">Localized SEO metadata · 7 languages</summary>
                  <p className="mt-2 text-xs text-gray-600">Add a separate search title, meta description and image alternative text for each language. Keep descriptions within 160 characters.</p>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3"><legend className="px-1 text-sm font-semibold">English</legend><label className="block text-xs font-semibold">SEO title<input maxLength={180} value={form.seo_title_en} onChange={e => setForm({...form,seo_title_en:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Meta description<textarea maxLength={160} rows={2} value={form.seo_description_en} onChange={e => setForm({...form,seo_description_en:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Image alt text<input maxLength={180} value={form.seo_image_alt_en} onChange={e => setForm({...form,seo_image_alt_en:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label></fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3"><legend className="px-1 text-sm font-semibold">Spanish</legend><label className="block text-xs font-semibold">SEO title<input maxLength={180} value={form.seo_title_es} onChange={e => setForm({...form,seo_title_es:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Meta description<textarea maxLength={160} rows={2} value={form.seo_description_es} onChange={e => setForm({...form,seo_description_es:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Image alt text<input maxLength={180} value={form.seo_image_alt_es} onChange={e => setForm({...form,seo_image_alt_es:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label></fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3"><legend className="px-1 text-sm font-semibold">French</legend><label className="block text-xs font-semibold">SEO title<input maxLength={180} value={form.seo_title_fr} onChange={e => setForm({...form,seo_title_fr:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Meta description<textarea maxLength={160} rows={2} value={form.seo_description_fr} onChange={e => setForm({...form,seo_description_fr:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Image alt text<input maxLength={180} value={form.seo_image_alt_fr} onChange={e => setForm({...form,seo_image_alt_fr:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label></fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3"><legend className="px-1 text-sm font-semibold">German</legend><label className="block text-xs font-semibold">SEO title<input maxLength={180} value={form.seo_title_de} onChange={e => setForm({...form,seo_title_de:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Meta description<textarea maxLength={160} rows={2} value={form.seo_description_de} onChange={e => setForm({...form,seo_description_de:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Image alt text<input maxLength={180} value={form.seo_image_alt_de} onChange={e => setForm({...form,seo_image_alt_de:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label></fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3"><legend className="px-1 text-sm font-semibold">Italian</legend><label className="block text-xs font-semibold">SEO title<input maxLength={180} value={form.seo_title_it} onChange={e => setForm({...form,seo_title_it:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Meta description<textarea maxLength={160} rows={2} value={form.seo_description_it} onChange={e => setForm({...form,seo_description_it:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Image alt text<input maxLength={180} value={form.seo_image_alt_it} onChange={e => setForm({...form,seo_image_alt_it:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label></fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3"><legend className="px-1 text-sm font-semibold">Portuguese</legend><label className="block text-xs font-semibold">SEO title<input maxLength={180} value={form.seo_title_pt} onChange={e => setForm({...form,seo_title_pt:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Meta description<textarea maxLength={160} rows={2} value={form.seo_description_pt} onChange={e => setForm({...form,seo_description_pt:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Image alt text<input maxLength={180} value={form.seo_image_alt_pt} onChange={e => setForm({...form,seo_image_alt_pt:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label></fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3"><legend className="px-1 text-sm font-semibold">Dutch</legend><label className="block text-xs font-semibold">SEO title<input maxLength={180} value={form.seo_title_nl} onChange={e => setForm({...form,seo_title_nl:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Meta description<textarea maxLength={160} rows={2} value={form.seo_description_nl} onChange={e => setForm({...form,seo_description_nl:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label><label className="block text-xs font-semibold">Image alt text<input maxLength={180} value={form.seo_image_alt_nl} onChange={e => setForm({...form,seo_image_alt_nl:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label></fieldset>
                  </div>
                </details>
                <details className="rounded-xl border border-[#D8E9B6] bg-[#FBFDF7] p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-[#30451F]">Additional product languages (French, German, Italian, Portuguese and Dutch)</summary>
                  <p className="mt-2 text-xs leading-5 text-gray-600">Enter reviewed translations for each language. These fields are optional; when a translation is blank, the storefront displays the English product text rather than inventing a translation.</p>
                  <div className="mt-4 space-y-4">
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3">
                      <legend className="px-1 text-sm font-semibold">French</legend>
                      <label className="block text-xs font-semibold">Product name · French<input maxLength={180} value={form.name_fr} onChange={e => setForm({...form,name_fr:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Nom du produit" /></label>
                      <label className="block text-xs font-semibold">Product description · French<textarea maxLength={5000} rows={3} value={form.description_fr} onChange={e => setForm({...form,description_fr:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Description du produit" /></label>
                    </fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3">
                      <legend className="px-1 text-sm font-semibold">German</legend>
                      <label className="block text-xs font-semibold">Product name · German<input maxLength={180} value={form.name_de} onChange={e => setForm({...form,name_de:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Produktname" /></label>
                      <label className="block text-xs font-semibold">Product description · German<textarea maxLength={5000} rows={3} value={form.description_de} onChange={e => setForm({...form,description_de:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Produktbeschreibung" /></label>
                    </fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3">
                      <legend className="px-1 text-sm font-semibold">Italian</legend>
                      <label className="block text-xs font-semibold">Product name · Italian<input maxLength={180} value={form.name_it} onChange={e => setForm({...form,name_it:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Nome del prodotto" /></label>
                      <label className="block text-xs font-semibold">Product description · Italian<textarea maxLength={5000} rows={3} value={form.description_it} onChange={e => setForm({...form,description_it:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Descrizione del prodotto" /></label>
                    </fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3">
                      <legend className="px-1 text-sm font-semibold">Portuguese</legend>
                      <label className="block text-xs font-semibold">Product name · Portuguese<input maxLength={180} value={form.name_pt} onChange={e => setForm({...form,name_pt:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Nome do produto" /></label>
                      <label className="block text-xs font-semibold">Product description · Portuguese<textarea maxLength={5000} rows={3} value={form.description_pt} onChange={e => setForm({...form,description_pt:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Descrição do produto" /></label>
                    </fieldset>
                    <fieldset className="space-y-2 rounded-lg border bg-white p-3">
                      <legend className="px-1 text-sm font-semibold">Dutch</legend>
                      <label className="block text-xs font-semibold">Product name · Dutch<input maxLength={180} value={form.name_nl} onChange={e => setForm({...form,name_nl:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Productnaam" /></label>
                      <label className="block text-xs font-semibold">Product description · Dutch<textarea maxLength={5000} rows={3} value={form.description_nl} onChange={e => setForm({...form,description_nl:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Productbeschrijving" /></label>
                    </fieldset>
                  </div>
                </details>
                <label className="block text-sm font-semibold">Product category<select aria-label="Product category" value={form.category} onChange={e => setForm({...form,category:e.target.value})} className="w-full rounded-lg border bg-white p-3">
                  <option value="wigs">Wigs</option><option value="human-hair">Human hair</option><option value="extensions">Extensions</option><option value="hair-care">Hair care</option><option value="accessories">Accessories</option>
                </select>
                </label><div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-semibold">Price in euros (€)<input required aria-label="Price in euros" type="number" min="0" step="0.01" placeholder="0.00" value={form.priceEUR} onChange={e => setForm({...form,priceEUR:e.target.value})} className="min-w-0 rounded-lg border p-3" /></label>
</div>
                <label className="block text-sm font-semibold">Physical stock on hand<input required aria-label="Physical stock on hand" type="number" min="0" step="1" placeholder="Enter number available" value={form.stock} onChange={e => setForm({...form,stock:e.target.value})} className="w-full rounded-lg border p-3" />
                </label>
                <section className="space-y-3 rounded-xl border border-[#D8E9B6] bg-[#FBFDF7] p-4">
                  <div><p className="text-xs font-semibold uppercase tracking-[2px] text-[#526F31]">AI-powered search optimisation</p><h3 className="mt-1 text-lg font-semibold">Product SEO</h3><p className="mt-1 text-xs leading-5 text-gray-600">Research English- and Spanish-language search opportunities across Europe. Suggestions are drafts: review and apply them before saving.</p></div>
                  <button type="button" disabled={seoResearching || !form.nameEn.trim() && !form.nameEs.trim()} onClick={() => void generateProductSeo()} className="w-full rounded-lg bg-[#526F31] p-3 font-semibold text-white disabled:opacity-50">{seoResearching ? "RESEARCHING…" : "RESEARCH & GENERATE SEO"}</button>
                  {seoSuggestions && <div className="space-y-2 rounded-lg border bg-white p-3 text-sm">
                    <p className="font-semibold text-[#30451F]">Research suggestions — Europe</p>
                    <p><strong>Primary keyword:</strong> {seoSuggestions.primaryKeyword}</p>
                    <p><strong>Related keywords:</strong> {(seoSuggestions.secondaryKeywords || []).join(", ")}</p>
                    <p><strong>Long-tail phrases:</strong> {(seoSuggestions.longTailKeywords || []).join(" · ")}</p>
                    <p><strong>SEO title:</strong> {seoSuggestions.seoTitle}</p>
                    <p><strong>Spanish meta description:</strong> {seoSuggestions.metaDescriptionEs}</p>
                    <p><strong>English meta description:</strong> {seoSuggestions.metaDescriptionEn}</p>
                    <p><strong>Search intent:</strong> {seoSuggestions.searchIntent}</p>
                    <p><strong>Spanish image alt:</strong> {seoSuggestions.imageAltEs}</p>
                    {seoSuggestions.researchNotes && <p className="text-xs text-gray-600">{seoSuggestions.researchNotes}</p>}
                    {Array.isArray(seoSuggestions.sources) && seoSuggestions.sources.length > 0 && <div className="border-t pt-2"><p className="mb-1 text-xs font-semibold">Research sources</p>{seoSuggestions.sources.slice(0,5).map((source: any, index: number) => <p key={index} className="text-xs"><a className="text-[#526F31] underline" href={source.url} target="_blank" rel="noreferrer">{source.title || source.url}</a></p>)}</div>}
                    <p className="text-xs text-gray-500">Keyword ideas are based on live web research and AI analysis. They are not verified search-volume or ranking metrics.</p>
                    <button type="button" onClick={applySeoSuggestions} className="w-full rounded-lg border border-[#526F31] p-3 font-semibold text-[#30451F]">APPLY SUGGESTIONS TO EDITABLE FIELDS</button>
                  </div>}
                  <label className="block text-sm font-semibold">SEO title<input maxLength={180} value={form.seoTitle} onChange={e => setForm({...form,seoTitle:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Optional — generated from product name if blank" /></label>
                  <label className="block text-sm font-semibold">Spanish meta description<textarea maxLength={160} rows={2} value={form.seoDescription} onChange={e => setForm({...form,seoDescription:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Optional — generated from product description if blank" /></label>
                  <label className="block text-sm font-semibold">English meta description (optional)<textarea maxLength={160} rows={2} value={form.seoDescriptionEn} onChange={e => setForm({...form,seoDescriptionEn:e.target.value,seo_description_en:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label>
                  <label className="block text-sm font-semibold">Primary focus keyword<input maxLength={160} value={form.seoFocusKeyword} onChange={e => setForm({...form,seoFocusKeyword:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label>
                  <label className="block text-sm font-semibold">Related keywords (comma-separated)<textarea maxLength={1200} rows={2} value={form.seoKeywords} onChange={e => setForm({...form,seoKeywords:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label>
                  <label className="block text-sm font-semibold">Spanish product image alt text<input maxLength={180} value={form.seoImageAlt} onChange={e => setForm({...form,seoImageAlt:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label>
                </section>
                <div className="space-y-2"><label className="block text-sm font-semibold">Attach product photo from your phone</label><input aria-label="Choose product photo from phone" type="file" accept="image/*" disabled={uploadingPhoto} onChange={e => { void uploadProductPhoto(e.target.files?.[0]); e.currentTarget.value = ""; }} className="w-full rounded-lg border bg-white p-3 text-sm" /><p className="text-xs leading-5 text-gray-500">Choose an existing photo from your phone Gallery or a file from Files. The camera will not open. The image is resized before saving.</p>{uploadingPhoto && <p className="text-sm text-[#542536]">Preparing photo…</p>}{form.imageUrl && <div className="flex items-center gap-3 rounded-lg border p-2"><img src={form.imageUrl} alt="Product preview" className="h-20 w-20 rounded-lg object-cover" /><span className="text-sm text-green-700">Photo attached</span><button type="button" onClick={() => setForm({...form,imageUrl:""})} className="ml-auto text-sm text-red-700">Remove</button></div>}</div><label className="flex min-h-12 items-center gap-3 text-base"><input className="h-5 w-5" type="checkbox" checked={form.isActive} onChange={e => setForm({...form,isActive:e.target.checked})} /> Visible in shop</label>
                <label className="flex min-h-12 items-center gap-3 text-base"><input className="h-5 w-5" type="checkbox" checked={form.isFeatured} onChange={e => setForm({...form,isFeatured:e.target.checked})} /> Featured product</label>
                <button disabled={translating || uploadingPhoto} className="w-full rounded-xl bg-[#542536] p-4 text-base font-semibold text-white disabled:opacity-60">{translating ? "PLEASE WAIT…" : editing ? "SAVE PRODUCT CHANGES" : "SAVE NEW PRODUCT"}</button>
                {editing && <button type="button" onClick={() => {setEditing(null);setForm(blank);setSeoSuggestions(null);}} className="w-full rounded-lg border p-3">Cancel</button>}
              </form>
              <div className="space-y-3">
                {products.map(p => <article key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8D8C3] bg-white p-4">
                  <div className="min-w-0"><p className="font-semibold">{p.name_en}</p><p className="text-sm text-gray-500">{p.category} · €{Number(p.price_eur).toFixed(2)} · Stock {p.stock_quantity}</p><p className="text-xs text-gray-500">Reserved {Number(p.reserved_stock || 0)} · Available {Number(p.available_stock ?? p.stock_quantity)}</p><p className="text-xs text-gray-400">{p.is_active ? "Visible" : "Hidden"}</p></div>
                  <div className="flex gap-2"><button onClick={() => editProduct(p)} className="rounded-lg border px-3 py-2 text-sm">Edit</button><button onClick={() => archiveProduct(p.id)} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700">Hide</button></div>
                </article>)}
                {!products.length && <p className="rounded-xl bg-white p-6 text-gray-500">No products yet. Add your first product.</p>}
              </div>
            </section>}
            {tab === "Orders" && <section className="space-y-3">{orders.map(o => <article key={o.id} className="rounded-xl border bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold">{o.order_number}</h2><p className="text-sm text-gray-600">{o.customer_name} · {o.customer_email} · {o.country}</p><p className="mt-1 text-sm font-semibold">{o.currency} {Number(o.total).toLocaleString()}</p><p className="mt-2 text-xs text-gray-500">{(o.items || []).map((i: Row) => `${i.productName} × ${i.quantity}`).join(" · ")}</p>{o.inventory_review_required && <p role="alert" className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">Inventory review required before fulfilment — payment was captured after the stock hold expired.</p>}</div><div className="flex flex-wrap gap-2"><select aria-label="Order status" defaultValue={o.status} onChange={e => updateStatus("/api/admin/orders",o.id,{status:e.target.value,paymentStatus:o.payment_status})} className="rounded-lg border p-2 text-sm">{["pending","confirmed","processing","shipped","completed","cancelled"].map(s=><option key={s}>{s}</option>)}</select><select aria-label="Payment status" defaultValue={o.payment_status} onChange={e => updateStatus("/api/admin/orders",o.id,{status:o.status,paymentStatus:e.target.value})} className="rounded-lg border p-2 text-sm">{["not_paid","payment_arranged","paid","refunded"].map(s=><option key={s}>{s}</option>)}</select></div></div></article>)}{!orders.length && <p className="rounded-xl bg-white p-6">No orders yet.</p>}</section>}
            {tab === "Appointments" && <section className="space-y-3">{appointments.map(a=><article key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-5"><div><h2 className="font-semibold">{a.customer_name} · {a.service}</h2><p className="text-sm text-gray-600">{a.customer_email} · {a.customer_phone} · {a.country}</p><p className="text-sm">{new Date(a.appointment_at).toLocaleString()} ({a.timezone})</p></div><select aria-label="Appointment status" defaultValue={a.status} onChange={e=>updateStatus("/api/admin/appointments",a.id,{status:e.target.value})} className="rounded-lg border p-2 text-sm">{["pending","confirmed","completed","cancelled","no_show"].map(s=><option key={s}>{s}</option>)}</select></article>)}{!appointments.length && <p className="rounded-xl bg-white p-6">No appointments yet.</p>}</section>}
            {tab === "Customers" && <section className="space-y-3">{customers.map(c=><article key={c.id} className="rounded-xl border bg-white p-4"><p className="font-semibold">{c.full_name}</p><p className="text-sm text-gray-600">{c.email} · {c.phone || "No phone"} · {c.country || "Country not set"}</p><p className="text-xs text-gray-500">Status: {c.status} · Email: {c.email_verified_at ? "Verified" : "Not verified"}</p></article>)}{!customers.length && <p className="rounded-xl bg-white p-6">No customers yet.</p>}</section>}
            {tab === "Discounts" && <section className="grid gap-6 lg:grid-cols-[360px_1fr]"><form onSubmit={createDiscount} className="space-y-3 rounded-xl border bg-white p-5"><h2 className="text-xl font-semibold">Create discount</h2><input required placeholder="Code" value={discountForm.code} onChange={e=>setDiscountForm({...discountForm,code:e.target.value})} className="w-full rounded-lg border p-3" /><select value={discountForm.type} onChange={e=>setDiscountForm({...discountForm,type:e.target.value})} className="w-full rounded-lg border p-3"><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option></select><input required type="number" min="0.01" step="0.01" placeholder="Discount value" value={discountForm.value} onChange={e=>setDiscountForm({...discountForm,value:e.target.value})} className="w-full rounded-lg border p-3" /><input value="EUR" readOnly aria-label="Discount currency" className="w-full rounded-lg border bg-gray-50 p-3" /><input placeholder="Description English" value={discountForm.descriptionEn} onChange={e=>setDiscountForm({...discountForm,descriptionEn:e.target.value})} className="w-full rounded-lg border p-3" /><input placeholder="Description Spanish" value={discountForm.descriptionEs} onChange={e=>setDiscountForm({...discountForm,descriptionEs:e.target.value})} className="w-full rounded-lg border p-3" /><button className="w-full rounded-lg bg-[#542536] p-3 text-white">Create discount</button></form><div className="space-y-3">{discounts.map(d=><article key={d.id} className="rounded-xl border bg-white p-4"><p className="font-semibold">{d.code}</p><p className="text-sm text-gray-600">{d.discount_type} · {d.discount_value} {d.currency || "currency per market"} · {d.is_active ? "Active" : "Inactive"}</p></article>)}{!discounts.length && <p className="rounded-xl bg-white p-6">No discounts yet.</p>}</div></section>}
            {tab === "Administrators" && admin.role === "owner" && <section className="grid gap-6 lg:grid-cols-[minmax(280px,0.8fr)_1.2fr]">
              <form onSubmit={createAdministrator} className="space-y-4 rounded-xl border border-[#D8E9B6] bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[3px] text-[#789B45]">Owner controls</p>
                <h2 className="font-serif text-2xl text-[#30451F]">Add another administrator</h2>
                <p className="text-sm leading-6 text-gray-600">Create a separate staff login. The new administrator will have their own password and will not be able to create or manage other administrator accounts.</p>
                <label className="block text-sm font-medium">Full name<input required maxLength={160} value={adminForm.fullName} onChange={e => setAdminForm({...adminForm, fullName:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Administrator name" /></label>
                <label className="block text-sm font-medium">Email address<input required type="email" maxLength={254} value={adminForm.email} onChange={e => setAdminForm({...adminForm, email:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="staff@example.com" /></label>
                <label className="block text-sm font-medium">Temporary password<div className="relative mt-1"><input required type={showAdminPassword ? "text" : "password"} minLength={14} maxLength={128} autoComplete="new-password" value={adminForm.password} onChange={e => setAdminForm({...adminForm, password:e.target.value})} className="w-full rounded-lg border p-3 pr-12" placeholder="At least 14 characters" /><button type="button" onClick={() => setShowAdminPassword(value => !value)} aria-label={showAdminPassword ? "Hide password" : "Show password"} aria-pressed={showAdminPassword} className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">{showAdminPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div></label>
                <p className="text-xs leading-5 text-gray-500">Share the password securely with the staff member. They should change it after their first sign-in.</p>
                <button disabled={creatingAdmin} className="w-full rounded-xl bg-[#526F31] p-4 font-semibold text-white disabled:opacity-60">{creatingAdmin ? "CREATING ACCOUNT…" : "CREATE ADMINISTRATOR"}</button>
              </form>
              <div className="space-y-3">
                <div><h2 className="font-serif text-2xl text-[#30451F]">Administrator accounts</h2><p className="mt-1 text-sm text-gray-500">Only the owner can add administrators.</p></div>
                {admins.map(item => <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8E9B6] bg-white p-4">
                  <div><p className="font-semibold text-[#30451F]">{item.full_name}</p><p className="text-sm text-gray-600">{item.email}</p></div>
                  <span className="rounded-full bg-[#EFF7E3] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#526F31]">{item.role} · {item.status}</span>
                </article>)}
                {!admins.length && <p className="rounded-xl bg-white p-6 text-sm text-gray-500">No administrator accounts were returned.</p>}
              </div>
            </section>}
            {tab === "Security" && <section className="space-y-6"><AdminMfaManagement /><AdminSessionManagement /></section>}
            {tab === "Messages" && <section className="space-y-3">{messages.map(m=><article key={m.id} className="rounded-xl border bg-white p-5"><p className="font-semibold">{m.customer_name} · {m.topic}</p><p className="text-sm text-gray-500">{m.customer_email} · {m.customer_phone}</p><p className="mt-3 whitespace-pre-wrap text-sm">{m.message}</p></article>)}{!messages.length && <p className="rounded-xl bg-white p-6">No messages yet.</p>}</section>}
          </>
        )}
      </div>
    </main>
  );
}
