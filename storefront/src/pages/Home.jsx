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

export default function Home() {
  const { store } = useStore();
  const template = store?.template;
  const t = getTemplate(template);
  const [banners, setBanners] = useState([]);
  const [categories, setCategories] = useState([]);
  const [active, setActive] = useState(null); // category slug or null = all
  const [products, setProducts] = useState(null);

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
      {products === null ? (
        <SkeletonGrid grid={t.grid} />
      ) : products.length === 0 ? (
        <p className="py-16 text-center text-gray-500">Nothing here yet.</p>
      ) : (
        <div className={`grid gap-3 ${t.grid}`}>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} template={template} />
          ))}
        </div>
      )}
    </div>
  );
}
