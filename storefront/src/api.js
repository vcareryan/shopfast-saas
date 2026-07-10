// Resolve which tenant (store) this storefront is for.
// Prod: subdomain (biryanihub.myshop.com). Dev: ?store=slug query, else a default.
export function getStoreSlug() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("store")) return params.get("store").toLowerCase();

  const host = window.location.hostname; // e.g. biryanihub.localhost
  const parts = host.split(".");
  if (parts.length >= 2 && parts[0] !== "www" && parts[0] !== "localhost") {
    // only treat as subdomain when there is one (sub.localhost or sub.domain.com)
    if (host.endsWith(".localhost") || parts.length >= 3) return parts[0].toLowerCase();
  }
  // dev fallback so the demo just works
  return "biryanihub";
}

const STORE = getStoreSlug();

async function api(path) {
  const sep = path.includes("?") ? "&" : "?";
  const res = await fetch(`/api${path}${sep}store=${STORE}`, {
    headers: { "x-store-slug": STORE },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const StoreAPI = {
  slug: STORE,
  getStore: () => api("/store").then((r) => r.store),
  getBanners: () => api("/banners").then((r) => r.banners),
  getCategories: () => api("/categories").then((r) => r.categories),
  getProducts: (opts = {}) => {
    const q = new URLSearchParams();
    if (opts.category) q.set("category", opts.category);
    if (opts.featured) q.set("featured", "1");
    if (opts.popular) q.set("popular", "1");
    const qs = q.toString();
    return api(`/products${qs ? "?" + qs : ""}`).then((r) => r.products);
  },
  getProduct: (slug) => api(`/products/${slug}`).then((r) => r.product),
  createOrder: async (payload) => {
    const res = await fetch(`/api/orders?store=${STORE}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-store-slug": STORE },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || "Order failed");
    }
    return (await res.json()).order;
  },
};
