"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

type Product = {
  id: string; slug: string; name_en: string; name_es: string;
  description_en: string; description_es: string; name_fr: string | null; description_fr: string | null; name_de: string | null; description_de: string | null; name_it: string | null; description_it: string | null; name_pt: string | null; description_pt: string | null; name_nl: string | null; description_nl: string | null; category: string;
  seo_title: string | null; seo_description: string | null; seo_focus_keyword: string | null;
  seo_keywords: string; seo_image_alt: string | null; seo_description_en: string | null;
  price_eur: string | number;
  stock_quantity: number; image_url: string | null; package_weight_kg: number | string | null;
  package_length_cm: number | null; package_width_cm: number | null; package_height_cm: number | null;
  is_active: boolean; is_featured: boolean;
};
type Row = Record<string, any>;
const blank = {
  nameEn: "", nameEs: "", descriptionEn: "", descriptionEs: "",\n  name_fr: "", description_fr: "", name_de: "", description_de: "", name_it: "", description_it: "", name_pt: "", description_pt: "", name_nl: "", description_nl: "",
  seoTitle: "", seoDescription: "", seoFocusKeyword: "", seoKeywords: "", seoImageAlt: "", seoDescriptionEn: "",
  category: "wigs", priceEUR: "", stock: "0", imageUrl: "",
  packageWeightKg: "", packageLengthCm: "", packageWidthCm: "", packageHeightCm: "",
  isActive: true, isFeatured: false,
};

export default function AdminDashboard({ admin }: { admin: { full_name: string; email: string; role: string } }) {
  const router = useRouter();
  const [tab, setTab] = useState("Products");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Row[]>([]);
  const [appointments, setAppointments] = useState<Row[]>([]);
  const [customers, setCustomers] = useState<Row[]>([]);
  const [customerHistory, setCustomerHistory] = useState<Row | null>(null);
  const [loadingCustomerHistory, setLoadingCustomerHistory] = useState(false);
  const [discounts, setDiscounts] = useState<Row[]>([]);
  const [messages, setMessages] = useState<Row[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [discountForm, setDiscountForm] = useState({ code: "", type: "percentage", value: "", currency: "EUR", descriptionEn: "", descriptionEs: "" });
  const [translating, setTranslating] = useState(false);
  const [generatingSeo, setGeneratingSeo] = useState(false);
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


  async function viewCustomerHistory(customer: Row) {
    setLoadingCustomerHistory(true);
    setCustomerHistory(null);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/customers/${encodeURIComponent(String(customer.id))}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load customer history.");
      setCustomerHistory(data);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load customer history.");
    } finally {
      setLoadingCustomerHistory(false);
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
      descriptionEn: product.description_en || "", descriptionEs: product.description_es || "",\n      name_fr: product.name_fr || "", description_fr: product.description_fr || "", name_de: product.name_de || "", description_de: product.description_de || "",\n      name_it: product.name_it || "", description_it: product.description_it || "", name_pt: product.name_pt || "", description_pt: product.description_pt || "",\n      name_nl: product.name_nl || "", description_nl: product.description_nl || "",
      seoTitle: product.seo_title || "", seoDescription: product.seo_description || "",
      seoFocusKeyword: product.seo_focus_keyword || "", seoKeywords: product.seo_keywords || "",
      seoImageAlt: product.seo_image_alt || "", seoDescriptionEn: product.seo_description_en || "",
      category: product.category, priceEUR: String(product.price_eur),
      stock: String(product.stock_quantity),
      imageUrl: product.image_url || "", isActive: product.is_active, isFeatured: product.is_featured,
      packageWeightKg: product.package_weight_kg == null ? "" : String(product.package_weight_kg),
      packageLengthCm: product.package_length_cm == null ? "" : String(product.package_length_cm),
      packageWidthCm: product.package_width_cm == null ? "" : String(product.package_width_cm),
      packageHeightCm: product.package_height_cm == null ? "" : String(product.package_height_cm),
    });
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

  async function generateSeoContent() {
    if (!form.nameEn.trim()) { setNotice("Enter the English product name before generating SEO suggestions."); return; }
    setGeneratingSeo(true); setNotice("");
    try {
      const response = await fetch("/api/admin/seo-assist", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nameEn: form.nameEn, descriptionEn: form.descriptionEn, category: form.category, imageAlt: form.seoImageAlt }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI SEO assistance is temporarily unavailable.");
      setForm(current => ({
        ...current,
        descriptionEn: data.descriptionEn || current.descriptionEn,
        seoTitle: data.seoTitle || current.seoTitle,
        seoDescription: data.seoDescription || current.seoDescription,
        seoFocusKeyword: data.seoFocusKeyword || current.seoFocusKeyword,
        seoKeywords: Array.isArray(data.seoKeywords) ? data.seoKeywords.join(", ") : (data.seoKeywords || current.seoKeywords),
        seoImageAlt: data.seoImageAlt || current.seoImageAlt,
        seoDescriptionEn: data.seoDescriptionEn || data.seoDescription || current.seoDescriptionEn,
      }));
      setNotice("SEO suggestions generated. Review and edit them before saving the product.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "AI SEO assistance is temporarily unavailable.");
    } finally { setGeneratingSeo(false); }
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
      setForm(blank); setEditing(null); setNotice("Product saved successfully."); await loadAll();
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

  const tabs = ["Products", "Orders", "Appointments", "Customers", "Discounts", "Messages", ...(admin.role === "owner" ? ["Administrators"] : [])];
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
              {products.some(p => p.is_active && (!p.package_weight_kg || !p.package_length_cm || !p.package_width_cm || !p.package_height_cm)) && <div role="status" className="lg:col-span-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                <strong>Shipping measurements need attention.</strong> {products.filter(p => p.is_active && (!p.package_weight_kg || !p.package_length_cm || !p.package_width_cm || !p.package_height_cm)).length} active product(s) are missing one or more packed-parcel measurements. Edit each product and enter the actual packed weight, length, width and height. Until measured, checkout can still accept orders, but delivery must be quoted manually on WhatsApp.
              </div>}
              <form onSubmit={saveProduct} className="space-y-3 rounded-xl border border-[#E8D8C3] bg-white p-5">
                <h2 className="text-xl font-semibold">{editing ? "Edit product" : "Add a new product"}</h2><p className="rounded-lg bg-[#F3F8E8] p-3 text-sm leading-6 text-gray-700">Simple steps: enter the product names, descriptions, category, price in euros and stock. Then press the large Save button.</p>
                <label className="block text-sm font-semibold">Product name in English<input required aria-label="Product name in English" placeholder="Example: Black Curly Wig" value={form.nameEn} onChange={e => setForm({...form,nameEn:e.target.value})} onBlur={() => void translateOnBlur("name")} className="w-full rounded-lg border p-3" />
                </label><div className="flex flex-wrap items-center justify-between gap-2"><label className="block text-sm font-semibold">Product name in Spanish</label><button type="button" disabled={translating} onClick={translateProductFields} className="rounded-lg border border-[#C6A15B] px-3 py-2 text-xs font-semibold text-[#542536] disabled:opacity-50">{translating ? "Translating…" : "Translate English to Spanish"}</button></div><input required aria-label="Product name in Spanish" placeholder="Nombre del producto en español" value={form.nameEs} onChange={e => setForm({...form,nameEs:e.target.value})} className="w-full rounded-lg border p-3" />
                <label className="block text-sm font-semibold">Description in English<textarea aria-label="Description in English" placeholder="Describe the product in English" value={form.descriptionEn} onChange={e => setForm({...form,descriptionEn:e.target.value})} onBlur={() => void translateOnBlur("description")} className="w-full rounded-lg border p-3" rows={3} />
                </label><div className="flex flex-wrap items-center justify-between gap-2"><label className="block text-sm font-semibold">Description in Spanish</label><button type="button" disabled={translating} onClick={translateProductFields} className="rounded-lg border border-[#C6A15B] px-3 py-2 text-xs font-semibold text-[#542536] disabled:opacity-50">{translating ? "Translating…" : "Fill Spanish translation"}</button></div><textarea aria-label="Description in Spanish" placeholder="Describe el producto en español" value={form.descriptionEs} onChange={e => setForm({...form,descriptionEs:e.target.value})} className="w-full rounded-lg border p-3" rows={3} />
                <section className="space-y-4 rounded-xl border border-[#D8E9B6] bg-[#F8FBF2] p-4">
                  <div><h3 className="font-semibold text-[#30451F]">Additional product languages</h3><p className="text-xs leading-5 text-gray-600">Add reviewed translations for French, German, Italian, Portuguese and Dutch. Empty fields safely fall back to English on the storefront.</p></div>
                  {([
                    ["French","name_fr","description_fr"],["German","name_de","description_de"],["Italian","name_it","description_it"],["Portuguese","name_pt","description_pt"],["Dutch","name_nl","description_nl"]
                  ] as const).map(([label,nameKey,descriptionKey])=><div key={nameKey} className="grid gap-2 border-t border-[#dbe8c9] pt-3">
                    <label className="block text-sm font-semibold">{label} product name<input maxLength={180} value={form[nameKey]} onChange={e=>setForm({...form,[nameKey]:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label>
                    <label className="block text-sm font-semibold">{label} product description<textarea maxLength={5000} rows={3} value={form[descriptionKey]} onChange={e=>setForm({...form,[descriptionKey]:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label>
                  </div>)}
                </section>
                <section className="space-y-3 rounded-xl border border-[#D8E9B6] bg-[#F8FBF2] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><h3 className="font-semibold text-[#30451F]">AI SEO assistant</h3><p className="text-xs text-gray-600">Generate editable search-friendly copy. Review every suggestion before saving.</p></div>
                    <button type="button" disabled={generatingSeo || !form.nameEn.trim()} onClick={() => void generateSeoContent()} className="rounded-lg bg-[#526F31] px-4 py-3 text-xs font-semibold text-white disabled:opacity-50">{generatingSeo ? "GENERATING…" : "GENERATE SEO SUGGESTIONS"}</button>
                  </div>
                  <label className="block text-sm font-semibold">SEO page title<input maxLength={180} value={form.seoTitle} onChange={e=>setForm({...form,seoTitle:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Search-friendly product title" /></label>
                  <label className="block text-sm font-semibold">Meta description<textarea maxLength={160} rows={2} value={form.seoDescription} onChange={e=>setForm({...form,seoDescription:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="A concise search result description (up to 160 characters)" /></label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-sm font-semibold">Focus keyword<input maxLength={160} value={form.seoFocusKeyword} onChange={e=>setForm({...form,seoFocusKeyword:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label>
                    <label className="block text-sm font-semibold">Related keywords<input maxLength={1000} value={form.seoKeywords} onChange={e=>setForm({...form,seoKeywords:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="Comma-separated keywords" /></label>
                  </div>
                  <label className="block text-sm font-semibold">Product image alt text<input maxLength={180} value={form.seoImageAlt} onChange={e=>setForm({...form,seoImageAlt:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label>
                  <label className="block text-sm font-semibold">English SEO description<textarea maxLength={160} rows={2} value={form.seoDescriptionEn} onChange={e=>setForm({...form,seoDescriptionEn:e.target.value})} className="mt-1 w-full rounded-lg border p-3" /></label>
                </section>
                <label className="block text-sm font-semibold">Product category<select aria-label="Product category" value={form.category} onChange={e => setForm({...form,category:e.target.value})} className="w-full rounded-lg border bg-white p-3">
                  <option value="wigs">Wigs</option><option value="human-hair">Human hair</option><option value="extensions">Extensions</option><option value="hair-care">Hair care</option><option value="accessories">Accessories</option>
                </select>
                </label><div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-semibold">Price in euros (€)<input required aria-label="Price in euros" type="number" min="0" step="0.01" placeholder="0.00" value={form.priceEUR} onChange={e => setForm({...form,priceEUR:e.target.value})} className="min-w-0 rounded-lg border p-3" /></label>
</div>
                <div className="rounded-lg border border-[#D8E9B6] bg-[#F8FBF2] p-4">
                  <h3 className="font-semibold text-[#30451F]">DHL parcel measurements</h3>
                  <p className="mt-1 text-xs leading-5 text-gray-600">Measure the packed item, not the loose product. These values are required for live DHL quotations. Leave all four blank until measured; partial measurements are not accepted.</p>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <label className="text-xs font-semibold">Packed weight (kg)<input type="number" min="0.001" max="30" step="0.001" value={form.packageWeightKg} onChange={e=>setForm({...form,packageWeightKg:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="e.g. 0.450" /></label>
                    <label className="text-xs font-semibold">Length (cm)<input type="number" min="1" max="120" step="1" value={form.packageLengthCm} onChange={e=>setForm({...form,packageLengthCm:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="e.g. 30" /></label>
                    <label className="text-xs font-semibold">Width (cm)<input type="number" min="1" max="120" step="1" value={form.packageWidthCm} onChange={e=>setForm({...form,packageWidthCm:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="e.g. 20" /></label>
                    <label className="text-xs font-semibold">Height (cm)<input type="number" min="1" max="120" step="1" value={form.packageHeightCm} onChange={e=>setForm({...form,packageHeightCm:e.target.value})} className="mt-1 w-full rounded-lg border p-3" placeholder="e.g. 10" /></label>
                  </div>
                </div>
                <label className="block text-sm font-semibold">Available quantity (stock)<input required aria-label="Available quantity" type="number" min="0" step="1" placeholder="Enter number available" value={form.stock} onChange={e => setForm({...form,stock:e.target.value})} className="w-full rounded-lg border p-3" />
                </label><div className="space-y-2"><label className="block text-sm font-semibold">Attach product photo from your phone</label><input aria-label="Choose product photo from phone" type="file" accept="image/*" disabled={uploadingPhoto} onChange={e => { void uploadProductPhoto(e.target.files?.[0]); e.currentTarget.value = ""; }} className="w-full rounded-lg border bg-white p-3 text-sm" /><p className="text-xs leading-5 text-gray-500">Choose an existing photo from your phone Gallery or a file from Files. The camera will not open. The image is resized before saving.</p>{uploadingPhoto && <p className="text-sm text-[#542536]">Preparing photo…</p>}{form.imageUrl && <div className="flex items-center gap-3 rounded-lg border p-2"><img src={form.imageUrl} alt="Product preview" className="h-20 w-20 rounded-lg object-cover" /><span className="text-sm text-green-700">Photo attached</span><button type="button" onClick={() => setForm({...form,imageUrl:""})} className="ml-auto text-sm text-red-700">Remove</button></div>}</div><label className="flex min-h-12 items-center gap-3 text-base"><input className="h-5 w-5" type="checkbox" checked={form.isActive} onChange={e => setForm({...form,isActive:e.target.checked})} /> Visible in shop</label>
                <label className="flex min-h-12 items-center gap-3 text-base"><input className="h-5 w-5" type="checkbox" checked={form.isFeatured} onChange={e => setForm({...form,isFeatured:e.target.checked})} /> Featured product</label>
                <button disabled={translating || uploadingPhoto} className="w-full rounded-xl bg-[#542536] p-4 text-base font-semibold text-white disabled:opacity-60">{translating ? "PLEASE WAIT…" : editing ? "SAVE PRODUCT CHANGES" : "SAVE NEW PRODUCT"}</button>
                {editing && <button type="button" onClick={() => {setEditing(null);setForm(blank);}} className="w-full rounded-lg border p-3">Cancel</button>}
              </form>
              <div className="space-y-3">
                {products.map(p => <article key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8D8C3] bg-white p-4">
                  <div className="min-w-0"><p className="font-semibold">{p.name_en}</p><p className="text-sm text-gray-500">{p.category} · €{Number(p.price_eur).toFixed(2)} · Stock {p.stock_quantity}</p><p className="text-xs text-gray-400">{p.is_active ? "Visible" : "Hidden"} · {p.package_weight_kg && p.package_length_cm ? "DHL parcel profile set" : "DHL parcel profile missing"}</p></div>
                  <div className="flex gap-2"><button onClick={() => editProduct(p)} className="rounded-lg border px-3 py-2 text-sm">Edit</button><button onClick={() => archiveProduct(p.id)} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700">Hide</button></div>
                </article>)}
                {!products.length && <p className="rounded-xl bg-white p-6 text-gray-500">No products yet. Add your first product.</p>}
              </div>
            </section>}
            {tab === "Orders" && <section className="space-y-3">{orders.map(o => <article key={o.id} className="rounded-xl border bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold">{o.order_number}</h2><p className="text-sm text-gray-600">{o.customer_name} · {o.customer_email} · {o.country}</p><p className="mt-1 text-sm font-semibold">{o.currency} {Number(o.total).toLocaleString()}</p><p className="mt-2 text-xs text-gray-500">{(o.items || []).map((i: Row) => `${i.productName} × ${i.quantity}`).join(" · ")}</p><p className="mt-2 text-xs text-gray-600">Delivery: {o.shipping_status === "quoted" ? `DHL ${o.shipping_service || ""} · €${Number(o.shipping_amount).toFixed(2)}` : "DHL quote pending — confirm on WhatsApp"} · {o.delivery_city || o.country} {o.delivery_postal_code || ""}</p></div><div className="flex flex-wrap gap-2"><select aria-label="Order status" defaultValue={o.status} onChange={e => updateStatus("/api/admin/orders",o.id,{status:e.target.value,paymentStatus:o.payment_status})} className="rounded-lg border p-2 text-sm">{["pending","confirmed","processing","shipped","completed","cancelled"].map(s=><option key={s}>{s}</option>)}</select><select aria-label="Payment status" defaultValue={o.payment_status} onChange={e => updateStatus("/api/admin/orders",o.id,{status:o.status,paymentStatus:e.target.value})} className="rounded-lg border p-2 text-sm">{["not_paid","payment_arranged","paid","refunded"].map(s=><option key={s}>{s}</option>)}</select></div></div></article>)}{!orders.length && <p className="rounded-xl bg-white p-6">No orders yet.</p>}</section>}
            {tab === "Appointments" && <section className="space-y-3">{appointments.map(a=><article key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-5"><div><h2 className="font-semibold">{a.customer_name} · {a.service}</h2><p className="text-sm text-gray-600">{a.customer_email} · {a.customer_phone} · {a.country}</p><p className="text-sm">{new Date(a.appointment_at).toLocaleString()} ({a.timezone})</p></div><select aria-label="Appointment status" defaultValue={a.status} onChange={e=>updateStatus("/api/admin/appointments",a.id,{status:e.target.value})} className="rounded-lg border p-2 text-sm">{["pending","confirmed","completed","cancelled","no_show"].map(s=><option key={s}>{s}</option>)}</select></article>)}{!appointments.length && <p className="rounded-xl bg-white p-6">No appointments yet.</p>}</section>}
            {tab === "Customers" && <section className="space-y-4">
              {loadingCustomerHistory && <p role="status" className="rounded-xl bg-white p-4 text-sm">Loading customer history…</p>}
              {customerHistory && <article className="space-y-4 rounded-xl border bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="text-xs uppercase tracking-widest text-gray-500">Customer profile</p><h2 className="mt-1 text-xl font-semibold">{customerHistory.customer.full_name}</h2><p className="text-sm text-gray-600">{customerHistory.customer.email} · {customerHistory.customer.phone || "No phone"} · {customerHistory.customer.country || "Country not set"}</p><p className="mt-1 text-xs text-gray-500">Preferred language: {customerHistory.customer.preferred_language || "Not set"} · Customer since {new Date(customerHistory.customer.created_at).toLocaleDateString()}</p></div>
                  <button type="button" onClick={() => setCustomerHistory(null)} className="rounded-lg border px-3 py-2 text-sm">Close history</button>
                </div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <div className="rounded-lg bg-gray-50 p-3"><p className="text-xs text-gray-500">Orders</p><p className="text-xl font-semibold">{customerHistory.summary.order_count}</p></div>
                  <div className="rounded-lg bg-gray-50 p-3"><p className="text-xs text-gray-500">Paid total</p><p className="text-xl font-semibold">€{Number(customerHistory.summary.paid_total_eur || 0).toFixed(2)}</p></div>
                  <div className="rounded-lg bg-gray-50 p-3"><p className="text-xs text-gray-500">Appointments</p><p className="text-xl font-semibold">{customerHistory.appointments.length}</p></div>
                  <div className="rounded-lg bg-gray-50 p-3"><p className="text-xs text-gray-500">Messages</p><p className="text-xl font-semibold">{customerHistory.messages.length}</p></div>
                </div>
                <div><h3 className="font-semibold">Order history</h3>{customerHistory.orders.length ? customerHistory.orders.map((o: Row)=><div key={o.id} className="mt-2 rounded-lg border p-3 text-sm"><div className="flex flex-wrap justify-between gap-2"><strong>{o.order_number}</strong><span>{o.currency} {Number(o.total).toFixed(2)} · {o.status} · {o.payment_status}</span></div><p className="mt-1 text-xs text-gray-500">{new Date(o.created_at).toLocaleString()}</p><p className="mt-1 text-xs">{(o.items || []).map((i: Row)=>`${i.productName} × ${i.quantity}`).join(" · ")}</p></div>):<p className="mt-2 text-sm text-gray-500">No orders recorded.</p>}</div>
                <div><h3 className="font-semibold">Appointments</h3>{customerHistory.appointments.length ? customerHistory.appointments.map((a: Row)=><div key={a.id} className="mt-2 rounded-lg border p-3 text-sm"><strong>{a.service}</strong> · {a.status}<p className="text-xs text-gray-500">{new Date(a.appointment_at).toLocaleString()} ({a.timezone})</p>{a.notes && <p className="mt-1 text-xs">{a.notes}</p>}</div>):<p className="mt-2 text-sm text-gray-500">No appointments recorded.</p>}</div>
                <div><h3 className="font-semibold">Website enquiries</h3>{customerHistory.messages.length ? customerHistory.messages.map((m: Row)=><div key={m.id} className="mt-2 rounded-lg border p-3 text-sm"><div className="flex justify-between gap-2"><strong>{m.topic}</strong><span>{m.status}</span></div><p className="mt-1 whitespace-pre-wrap">{m.message}</p><p className="mt-1 text-xs text-gray-500">{new Date(m.created_at).toLocaleString()}</p></div>):<p className="mt-2 text-sm text-gray-500">No website enquiries recorded.</p>}</div>
              </article>}
              {customers.map(c=><article key={c.id} className="rounded-xl border border-[#DCE7D5] bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-[#405346]">{c.full_name}</p><p className="text-sm text-gray-600">{c.email} · {c.phone || "No phone"} · {c.country || "Country not set"}</p><p className="mt-1 text-xs text-gray-500">Status: {c.status} · Email: {c.email_verified_at ? "Verified" : "Not verified"} · Language: {(c.preferred_language || "en").toUpperCase()}</p></div><button type="button" onClick={() => void viewCustomerHistory(c)} className="rounded-lg border border-[#8CC63E] px-3 py-2 text-sm text-[#405346]">Open customer 360</button></div><div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4"><div className="rounded-lg bg-[#F4F7F0] p-3"><p className="text-xs text-gray-500">Orders</p><p className="text-lg font-semibold text-[#405346]">{c.order_count || 0}</p><p className="text-[11px] text-gray-500">{c.pending_order_count || 0} active</p></div><div className="rounded-lg bg-[#F4F7F0] p-3"><p className="text-xs text-gray-500">Paid EUR value</p><p className="text-lg font-semibold text-[#405346]">€{Number(c.lifetime_value_eur || 0).toFixed(2)}</p></div><div className="rounded-lg bg-[#F4F7F0] p-3"><p className="text-xs text-gray-500">Appointments</p><p className="text-lg font-semibold text-[#405346]">{c.appointment_count || 0}</p></div><div className="rounded-lg bg-[#F4F7F0] p-3"><p className="text-xs text-gray-500">Open enquiries</p><p className="text-lg font-semibold text-[#405346]">{c.open_message_count || 0}</p><p className="text-[11px] text-gray-500">{c.message_count || 0} total</p></div></div><p className="mt-3 text-xs text-gray-500">Last order: {c.last_order_at ? new Date(c.last_order_at).toLocaleString() : "No orders"} · Last appointment: {c.last_appointment_at ? new Date(c.last_appointment_at).toLocaleDateString() : "None"} · Last enquiry: {c.last_message_at ? new Date(c.last_message_at).toLocaleDateString() : "None"}</p></article>)}
              {!customers.length && <p className="rounded-xl bg-white p-6">No customers yet.</p>}
            </section>}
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
            {tab === "Messages" && <section className="space-y-3">{messages.map(m=><article key={m.id} className="rounded-xl border bg-white p-5"><p className="font-semibold">{m.customer_name} · {m.topic}</p><p className="text-sm text-gray-500">{m.customer_email} · {m.customer_phone}</p><p className="mt-3 whitespace-pre-wrap text-sm">{m.message}</p></article>)}{!messages.length && <p className="rounded-xl bg-white p-6">No messages yet.</p>}</section>}
          </>
        )}
      </div>
    </main>
  );
}
