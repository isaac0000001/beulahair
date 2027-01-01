"use client";

import { useSiteLanguage } from "@/components/use-site-language";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";

type Product={id:string;slug:string;name:string;nameEn:string;nameEs:string;nameFR:string;nameDE:string;nameIT:string;namePT:string;nameNL:string;description:string;descriptionEn:string;descriptionEs:string;descriptionFR:string;descriptionDE:string;descriptionIT:string;descriptionPT:string;descriptionNL:string;category:string;priceEUR:number;stock:number;imageUrl:string|null;featured:boolean};

export default function Shop({ initialProducts, initialHasMore }: { initialProducts: Product[]; initialHasMore: boolean }){
 const [language,setLanguage]=useSiteLanguage("es");
 const [products,setProducts]=useState<Product[]>(initialProducts);
 const [loading,setLoading]=useState(initialProducts.length===0);
 const skipInitialFetch = useRef(initialProducts.length > 0);
 const [loadingMore,setLoadingMore]=useState(false);
 const [hasMore,setHasMore]=useState(initialHasMore);
 const [error,setError]=useState("");
 const [added,setAdded]=useState("");
 const [quantities,setQuantities]=useState<Record<string,number>>({});
 const [search,setSearch]=useState("");
 const [category,setCategory]=useState("all");
 const [sort,setSort]=useState("featured");
 const [inStock,setInStock]=useState(false);
 const [minPrice,setMinPrice]=useState("");
 const [maxPrice,setMaxPrice]=useState("");
 useEffect(()=>{if(skipInitialFetch.current){skipInitialFetch.current=false;return;}let active=true;const timer=window.setTimeout(()=>{setLoading(true);setError("");const params=new URLSearchParams({language,offset:"0",q:search,category,sort,inStock:String(inStock),minPrice,maxPrice});fetch("/api/products?"+params.toString()).then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"Unable to load products.");if(active){setProducts(Array.isArray(data.products)?data.products:[]);setHasMore(Boolean(data.hasMore));}}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load products.");}).finally(()=>{if(active)setLoading(false);});},220);return()=>{active=false;window.clearTimeout(timer);};},[language,search,category,sort,inStock,minPrice,maxPrice]);
 async function loadMore(){if(loadingMore||!hasMore)return;setLoadingMore(true);try{const params=new URLSearchParams({language,offset:String(products.length),q:search,category,sort,inStock:String(inStock),minPrice,maxPrice});const r=await fetch("/api/products?"+params.toString());const data=await r.json();if(!r.ok)throw new Error(data.error||"Unable to load more products.");setProducts(current=>[...current,...(Array.isArray(data.products)?data.products:[])]);setHasMore(Boolean(data.hasMore));}catch(e){setError(e instanceof Error?e.message:"Unable to load more products.");}finally{setLoadingMore(false);}}
 function setQuantity(product:Product,next:number){
  const max=Math.max(1,Math.min(20,Number(product.stock)||1));
  setQuantities(current=>({...current,[product.id]:Math.max(1,Math.min(max,Math.floor(next)||1))}));
 }
 function addToCart(product:Product){
  try{
   const amount=Math.max(1,Math.min(20,Math.min(Number(product.stock)||1,quantities[product.id]||1)));
   const raw=localStorage.getItem("beulahairs_cart");const parsed=raw?JSON.parse(raw):[];
   const cart=Array.isArray(parsed)?parsed.filter((x)=>x&&typeof x==="object"):[];
   const existing=cart.find((item:any)=>item.productId===product.id);
   if(existing)existing.quantity=Math.min(Math.max(1,Number(product.stock)||1),20,Math.max(1,Number(existing.quantity)||1)+amount);
   else cart.push({id:product.id,productId:product.id,name:product.nameEn,spanish:product.nameEs,french:product.nameFR,german:product.nameDE,italian:product.nameIT,portuguese:product.namePT,dutch:product.nameNL,price:Number(product.priceEUR),currency:"EUR",market:"Spain",priceEUR:Number(product.priceEUR),image:product.imageUrl||"",quantity:amount});
   localStorage.setItem("beulahairs_cart",JSON.stringify(cart));
   window.dispatchEvent(new Event("beulahairs-cart-change"));
   setAdded(product.id);window.setTimeout(()=>setAdded(""),1800);
  }catch{setError(t.cartError);}
 }
 const t = ({
  en:{title:"Shop Beulahairs",intro:"Beauty, quality and elegance in every detail.",add:"ADD TO CART",added:"ADDED TO CART",empty:"Our store is being prepared. Please visit again soon.",cart:"View cart",account:"Account",loading:"Loading products…",error:"Products could not be loaded.",quantity:"Quantity",inStock:"In stock",sold:"Sold out",search:"Search products",searchPlaceholder:"Search…",category:"Category",all:"All categories",sort:"Sort by",featured:"Featured",newest:"Newest",lowHigh:"Price: low to high",highLow:"Price: high to low",name:"Name",onlyStock:"In-stock only",minPrice:"Minimum price (€)",maxPrice:"Maximum price (€)",decrease:"Decrease quantity",increase:"Increase quantity",more:"LOAD MORE PRODUCTS",loadingMore:"LOADING…",cartError:"Your cart could not be updated.",view:"View",discover:"DISCOVER THE COLLECTION"},
  es:{title:"Tienda Beulahairs",intro:"Descubre y compra belleza, calidad y elegancia en cada detalle.",add:"AÑADIR A LA CESTA",added:"AÑADIDO A LA CESTA",empty:"Estamos preparando nuestra tienda. Vuelve pronto.",cart:"Ver cesta",account:"Cuenta",loading:"Cargando productos…",error:"No se pudieron cargar los productos.",quantity:"Cantidad",inStock:"Disponible",sold:"Agotado",search:"Buscar productos",searchPlaceholder:"Buscar…",category:"Categoría",all:"Todas las categorías",sort:"Ordenar por",featured:"Destacados",newest:"Más recientes",lowHigh:"Precio: menor a mayor",highLow:"Precio: mayor a menor",name:"Nombre",onlyStock:"Solo disponibles",minPrice:"Precio mínimo (€)",maxPrice:"Precio máximo (€)",decrease:"Reducir cantidad",increase:"Aumentar cantidad",more:"VER MÁS PRODUCTOS",loadingMore:"CARGANDO…",cartError:"No se ha podido actualizar la cesta.",view:"Ver",discover:"DESCUBRE LA COLECCIÓN"},
  fr:{title:"Boutique Beulahairs",intro:"La beauté, la qualité et l'élégance dans chaque détail.",add:"AJOUTER AU PANIER",added:"AJOUTÉ AU PANIER",empty:"Notre boutique est en préparation. Revenez bientôt.",cart:"Voir le panier",account:"Compte",loading:"Chargement des produits…",error:"Impossible de charger les produits.",quantity:"Quantité",inStock:"En stock",sold:"Épuisé",search:"Rechercher des produits",searchPlaceholder:"Rechercher…",category:"Catégorie",all:"Toutes les catégories",sort:"Trier par",featured:"À la une",newest:"Nouveautés",lowHigh:"Prix : croissant",highLow:"Prix : décroissant",name:"Nom",onlyStock:"En stock uniquement",minPrice:"Prix minimum (€)",maxPrice:"Prix maximum (€)",decrease:"Diminuer la quantité",increase:"Augmenter la quantité",more:"VOIR PLUS DE PRODUITS",loadingMore:"CHARGEMENT…",cartError:"Impossible de mettre à jour le panier.",view:"Voir",discover:"DÉCOUVRIR LA COLLECTION"},
  de:{title:"Beulahairs Shop",intro:"Schönheit, Qualität und Eleganz in jedem Detail.",add:"IN DEN WARENKORB",added:"HINZUGEFÜGT",empty:"Unser Shop wird vorbereitet. Schauen Sie bald wieder vorbei.",cart:"Warenkorb ansehen",account:"Konto",loading:"Produkte werden geladen…",error:"Produkte konnten nicht geladen werden.",quantity:"Menge",inStock:"Auf Lager",sold:"Ausverkauft",search:"Produkte suchen",searchPlaceholder:"Suchen…",category:"Kategorie",all:"Alle Kategorien",sort:"Sortieren nach",featured:"Empfohlen",newest:"Neueste",lowHigh:"Preis: aufsteigend",highLow:"Preis: absteigend",name:"Name",onlyStock:"Nur verfügbare Artikel",minPrice:"Mindestpreis (€)",maxPrice:"Höchstpreis (€)",decrease:"Menge verringern",increase:"Menge erhöhen",more:"MEHR PRODUKTE ANZEIGEN",loadingMore:"WIRD GELADEN…",cartError:"Warenkorb konnte nicht aktualisiert werden.",view:"Ansehen",discover:"KOLLEKTION ENTDECKEN"},
  it:{title:"Negozio Beulahairs",intro:"Bellezza, qualità ed eleganza in ogni dettaglio.",add:"AGGIUNGI AL CARRELLO",added:"AGGIUNTO AL CARRELLO",empty:"Il nostro negozio è in preparazione. Torna presto.",cart:"Visualizza carrello",account:"Account",loading:"Caricamento prodotti…",error:"Impossibile caricare i prodotti.",quantity:"Quantità",inStock:"Disponibile",sold:"Esaurito",search:"Cerca prodotti",searchPlaceholder:"Cerca…",category:"Categoria",all:"Tutte le categorie",sort:"Ordina per",featured:"In evidenza",newest:"Più recenti",lowHigh:"Prezzo: crescente",highLow:"Prezzo: decrescente",name:"Nome",onlyStock:"Solo disponibili",minPrice:"Prezzo minimo (€)",maxPrice:"Prezzo massimo (€)",decrease:"Diminuisci quantità",increase:"Aumenta quantità",more:"MOSTRA ALTRI PRODOTTI",loadingMore:"CARICAMENTO…",cartError:"Impossibile aggiornare il carrello.",view:"Visualizza",discover:"SCOPRI LA COLLEZIONE"},
  pt:{title:"Loja Beulahairs",intro:"Beleza, qualidade e elegância em cada detalhe.",add:"ADICIONAR AO CARRINHO",added:"ADICIONADO AO CARRINHO",empty:"A nossa loja está a ser preparada. Volte em breve.",cart:"Ver carrinho",account:"Conta",loading:"A carregar produtos…",error:"Não foi possível carregar os produtos.",quantity:"Quantidade",inStock:"Disponível",sold:"Esgotado",search:"Pesquisar produtos",searchPlaceholder:"Pesquisar…",category:"Categoria",all:"Todas as categorias",sort:"Ordenar por",featured:"Em destaque",newest:"Mais recentes",lowHigh:"Preço: crescente",highLow:"Preço: decrescente",name:"Nome",onlyStock:"Apenas disponíveis",minPrice:"Preço mínimo (€)",maxPrice:"Preço máximo (€)",decrease:"Diminuir quantidade",increase:"Aumentar quantidade",more:"VER MAIS PRODUTOS",loadingMore:"A CARREGAR…",cartError:"Não foi possível atualizar o carrinho.",view:"Ver",discover:"DESCOBRIR A COLEÇÃO"},
  nl:{title:"Beulahairs winkel",intro:"Schoonheid, kwaliteit en elegantie in elk detail.",add:"IN WINKELWAGEN",added:"TOEGEVOEGD",empty:"Onze winkel wordt voorbereid. Kom binnenkort terug.",cart:"Winkelwagen bekijken",account:"Account",loading:"Producten laden…",error:"Producten konden niet worden geladen.",quantity:"Aantal",inStock:"Op voorraad",sold:"Uitverkocht",search:"Producten zoeken",searchPlaceholder:"Zoeken…",category:"Categorie",all:"Alle categorieën",sort:"Sorteren op",featured:"Uitgelicht",newest:"Nieuwste",lowHigh:"Prijs: laag naar hoog",highLow:"Prijs: hoog naar laag",name:"Naam",onlyStock:"Alleen op voorraad",minPrice:"Minimumprijs (€)",maxPrice:"Maximumprijs (€)",decrease:"Aantal verlagen",increase:"Aantal verhogen",more:"MEER PRODUCTEN LADEN",loadingMore:"LADEN…",cartError:"Je winkelwagen kon niet worden bijgewerkt.",view:"Bekijken",discover:"ONTDEK DE COLLECTIE"}
 } as const)[language];
 const locale = ({en:"en-IE",es:"es-ES",fr:"fr-FR",de:"de-DE",it:"it-IT",pt:"pt-PT",nl:"nl-NL"} as const)[language];
 const heroProduct = products.find((product) => product.imageUrl && product.stock > 0) || products.find((product) => product.imageUrl);
 return <main className="min-h-screen bg-[#faf7f2] text-[#302522]">
  <SiteHeader />
  <section className="relative isolate overflow-hidden bg-[#f3f7ec]">
   <div className="mx-auto grid min-h-[480px] max-w-7xl items-center gap-10 px-5 py-12 md:min-h-[570px] md:grid-cols-[.9fr_1.1fr] md:px-12 md:py-16">
    <div className="relative z-10 max-w-xl py-5 md:py-10">
     <p className="text-[10px] font-semibold tracking-[.32em] text-[#527b35]">BEULAHAIRS · SPAIN</p>
     <h1 className="mt-6 max-w-lg font-serif text-5xl leading-[1.06] tracking-[-.035em] text-[#26351f] md:text-7xl">{t.title}</h1>
     <p className="mt-6 max-w-md text-base leading-7 text-[#596653] md:text-lg">{t.intro}</p>
     <div className="mt-8 flex flex-wrap items-center gap-4">
      <a href="#collection" className="inline-flex min-h-12 items-center justify-center bg-[#527b35] px-7 py-4 text-[10px] font-semibold tracking-[.2em] text-white transition hover:bg-[#3f6129]">{t.discover} <span className="ml-3" aria-hidden="true">→</span></a>
      <span className="text-[10px] tracking-[.18em] text-[#66735d]">PRICES IN EUR · €</span>
     </div>
    </div>
    <div className="relative mx-auto h-[330px] w-full max-w-[610px] overflow-hidden rounded-[2rem] bg-[#dce9ce] shadow-[0_28px_70px_rgba(38,53,31,.16)] md:h-[470px]">
     {heroProduct?.imageUrl ? <img src={heroProduct.imageUrl} alt={heroProduct.name} fetchPriority="high" decoding="async" className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center bg-[radial-gradient(ellipse_at_65%_35%,#f9fbf4_0%,#dce9ce_52%,#b8d39c_100%)]"><span className="font-serif text-4xl tracking-[.2em] text-[#527b35]">BEULAHAIRS</span></div>}
     <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#26351f]/25 via-transparent to-white/10"/>
     <div className="absolute bottom-5 left-5 rounded-full border border-white/60 bg-white/85 px-4 py-2 text-[9px] tracking-[.2em] text-[#314a25] backdrop-blur-sm">BEAUTY IN EVERY DETAIL</div>
    </div>
   </div>
  </section>
  <section className="mx-auto max-w-7xl px-5 pb-8 md:px-12">
   <div className="grid gap-3 rounded-xl border border-[#e8ded3] bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
    <label className="text-xs text-[#756963]">{t.search}<input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t.searchPlaceholder} className="mt-2 w-full border border-[#d9cec4] bg-[#fffdfa] px-3 py-3 text-sm outline-none focus:border-[#527b35]"/></label>
    <label className="text-xs text-[#756963]">{t.category}<select value={category} onChange={e=>setCategory(e.target.value)} className="mt-2 w-full border border-[#d9cec4] bg-[#fffdfa] px-3 py-3 text-sm"><option value="all">{t.all}</option><option value="wigs">Wigs</option><option value="human-hair">Human hair</option><option value="extensions">Extensions</option><option value="hair-care">Hair care</option><option value="accessories">Accessories</option></select></label>
    <label className="text-xs text-[#756963]">{t.sort}<select value={sort} onChange={e=>setSort(e.target.value)} className="mt-2 w-full border border-[#d9cec4] bg-[#fffdfa] px-3 py-3 text-sm"><option value="featured">{t.featured}</option><option value="newest">{t.newest}</option><option value="price-asc">{t.lowHigh}</option><option value="price-desc">{t.highLow}</option><option value="name">{t.name}</option></select></label>

    <label className="text-xs text-[#756963]">{t.minPrice}<input type="number" min="0" max="100000" step="1" inputMode="decimal" value={minPrice} onChange={e=>setMinPrice(e.target.value)} placeholder="0" className="mt-2 w-full border border-[#d9cec4] bg-[#fffdfa] px-3 py-3 text-sm outline-none focus:border-[#527b35]"/></label>
    <label className="text-xs text-[#756963]">{t.maxPrice}<input type="number" min="0" max="100000" step="1" inputMode="decimal" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} placeholder="100000" className="mt-2 w-full border border-[#d9cec4] bg-[#fffdfa] px-3 py-3 text-sm outline-none focus:border-[#527b35]"/></label>
    <label className="flex items-end gap-2 pb-3 text-xs text-[#756963]"><input type="checkbox" checked={inStock} onChange={e=>setInStock(e.target.checked)} className="h-4 w-4 accent-[#527b35]"/>{t.onlyStock}</label>
   </div>
  </section>
  <section id="collection" className="mx-auto max-w-7xl px-5 pb-24 md:px-12">
   {loading&&products.length===0?<p className="py-16 text-center text-[#756963]">{t.loading}</p>:error&&products.length===0?<p role="alert" className="bg-white p-8 text-center text-red-700">{error}</p>:products.length===0?<p className="bg-white p-12 text-center text-[#756963]">{t.empty}</p>:(
    <>
     <div className="mb-4 flex min-h-5 items-center justify-end text-xs text-[#756963]" aria-live="polite">{loading?t.loading:error}</div>
     <div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p,index)=>{const quantity=quantities[p.id]||1;return <article key={p.id} className="group shop-product-card">
       <Link href={"/products/"+encodeURIComponent(p.slug)} className="block overflow-hidden bg-[#eee6df]" aria-label={t.view+" "+p.name}>{p.imageUrl?<img src={p.imageUrl} alt={p.name} loading={index<2?"eager":"lazy"} decoding="async" fetchPriority={index<2?"high":"auto"} className="h-[390px] w-full object-cover transition duration-700 group-hover:scale-[1.035]"/>:<div className="flex h-[390px] items-center justify-center font-serif text-3xl text-[#512333]">BEULAHAIRS</div>}</Link>
       <div className="pt-5">
        <p className="text-[9px] uppercase tracking-[.2em] text-[#b99a6a]">{p.category.replaceAll("-"," ")}</p>
        <h2 className="mt-2 font-serif text-2xl text-[#512333]"><Link href={"/products/"+encodeURIComponent(p.slug)} className="hover:underline">{p.name}</Link></h2>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#756963]">{p.description}</p>
        <div className="mt-4 flex items-center justify-between"><span className="font-serif text-xl text-[#512333]">{new Intl.NumberFormat(locale,{style:"currency",currency:"EUR"}).format(Number(p.priceEUR)||0)}</span><span className="text-[9px] uppercase tracking-widest text-[#8a7770]">{p.stock>0?(t.inStock):(t.sold)}</span></div>
        <div className="mt-5 flex items-center justify-between gap-4"><span className="text-xs text-[#756963]">{t.quantity}</span><div className="flex items-center border border-[#d9cec4] bg-white"><button type="button" disabled={p.stock<1||quantity<=1} onClick={()=>setQuantity(p,quantity-1)} aria-label={t.decrease} className="px-4 py-2 text-lg disabled:opacity-30">−</button><span className="min-w-9 text-center text-sm tabular-nums">{quantity}</span><button type="button" disabled={p.stock<1||quantity>=Math.min(20,p.stock)} onClick={()=>setQuantity(p,quantity+1)} aria-label={t.increase} className="px-4 py-2 text-lg disabled:opacity-30">+</button></div></div>
        <button disabled={p.stock<1} onClick={()=>addToCart(p)} className="mt-4 w-full border border-[#512333] py-4 text-[9px] tracking-[.18em] text-[#512333] transition hover:bg-[#512333] hover:text-white disabled:cursor-not-allowed disabled:opacity-40">{added===p.id?t.added:t.add}</button>
       </div>
      </article>})}
     </div>
     {hasMore&&<div className="mt-14 text-center"><button type="button" onClick={loadMore} disabled={loadingMore} className="border border-[#527b35] px-9 py-4 text-xs tracking-[.18em] text-[#314a25] transition hover:bg-[#e5f2d5] disabled:opacity-60">{loadingMore?(t.loadingMore):(t.more)}</button></div>}
    </>
   )}
  </section>
  <footer className="border-t border-[#dce8d1] bg-[#f3f7ec] p-8 text-center text-xs tracking-widest text-[#527b35]">BEULAHAIRS · SPAIN © {new Date().getFullYear()}</footer>
  <Link href="/cart" className="fixed bottom-5 right-5 z-[60] flex items-center gap-3 rounded-full bg-[#512333] px-6 py-4 text-xs font-semibold tracking-widest text-white shadow-2xl">{t.cart}<span aria-hidden="true">→</span></Link>
 </main>;
}
