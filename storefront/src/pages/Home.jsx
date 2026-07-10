import { useEffect, useState } from "react";
import { StoreAPI } from "../api.js";
import { useStore } from "../store-context.jsx";
import { getTemplate } from "../templates.js";
import ProductCard from "../components/ProductCard.jsx";

function SkeletonGrid({ grid }) {
  return (
    <div className={`grid gap-3 ${grid}`}>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-gray-100 p-3">
          <div className="shimmer aspect-square rounded-xl" />
          <div className="shimmer mt-3 h-4 w-3/4 rounded" />
          <div className="shimmer mt-2 h-3 w-1/2 rounded" />
        </div>
      ))}
    </div>
  );
}

const SORTS = [
  { id: "relevance", label: "Recommended" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
  { id: "name", label: "Name (A–Z)" },
];

function effectivePrice(p) {
  return p.discountPrice != null && p.discountPrice < p.price ? p.discountPrice : p.price;
}

export default function Home() {
  const { store } = useStore();
  const template = store?.template;
  const t = getTemplate(template);
  const [banners, setBanners] = useState([]);
  const [categories, setCategories] = useState([]);
  const [active, setActive] = useState(null); // category slug or null = all
  const [products, setProducts] = useState(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("relevance");

  useEffect(() => {
    StoreAPI.getCategories().then(setCategories).catch(() => {});
    StoreAPI.getBanners().then(setBanners).catch(() => {});
  }, []);

  useEffect(() => {
    setProducts(null);
    StoreAPI.getProducts(active ? { category: active } : {})
      .then(setProducts)
      .catch(() => setProducts([]));
  }, [active]);

  // Client-side search + sort over the loaded products (instant, no extra requests).
  const visible = (() => {
    if (products === null) return null;
    const q = query.trim().toLowerCase();
    let list = q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.shortDescription || "").toLowerCase().includes(q)
        )
      : products.slice();
    if (sort === "price-asc") list.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    else if (sort === "price-desc") list.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  })();

  return (
    <div className="mx-auto max-w-5xl px-4 py-5">
      {/* Hero */}
      <section className="mb-4 rounded-3xl p-6 text-white" style={{ backgroundColor: "var(--brand)" }}>
        <div className="text-3xl">{t.emoji}</div>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{store?.name ?? "Welcome"}</h1>
        <p className="mt-1 text-white/80">{store?.description || t.heroTagline}</p>
      </section>

      {/* Promo banners */}
      {banners.length > 0 && (
        <div className="mb-5 flex gap-3 overflow-x-auto pb-1">
          {banners.map((b) => (
            <div
              key={b.id}
              className="flex min-w-[240px] items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
            >
              <span className="text-2xl">🎉</span>
              <span className="font-semibold text-gray-800">{b.title}</span>
            </div>
          ))}
        </div>
      )}

      {/* Search + sort */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${t.label.toLowerCase()}…`}
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 text-sm outline-none focus:border-gray-400"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400"
        >
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>

      {/* Section label (template-specific) + category chips */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-gray-900">{t.label}</h2>
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActive(null)}
          className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold ${
            active === null ? "border-transparent text-white" : "border-gray-200 text-gray-700"
          }`}
          style={active === null ? { backgroundColor: "var(--brand)" } : {}}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setActive(c.slug)}
            className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold ${
              active === c.slug ? "border-transparent text-white" : "border-gray-200 text-gray-700"
            }`}
            style={active === c.slug ? { backgroundColor: "var(--brand)" } : {}}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Products */}
      {visible === null ? (
        <SkeletonGrid grid={t.grid} />
      ) : visible.length === 0 ? (
        <p className="py-16 text-center text-gray-500">
          {query ? `No results for “${query}”.` : "Nothing here yet."}
        </p>
      ) : (
        <div className={`grid gap-3 ${t.grid}`}>
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} template={template} />
          ))}
        </div>
      )}
    </div>
  );
}
