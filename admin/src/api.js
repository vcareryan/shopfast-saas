// Admin API client. Persists JWT + the store slug it manages in localStorage.
const TOKEN_KEY = "sf_admin_token";
const STORE_KEY = "sf_admin_store";

export const session = {
  get token() {
    return localStorage.getItem(TOKEN_KEY) || "";
  },
  get store() {
    return localStorage.getItem(STORE_KEY) || "";
  },
  save(token, store) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(STORE_KEY, store);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(STORE_KEY);
  },
};

async function request(method, path, body) {
  const slug = session.store;
  const sep = path.includes("?") ? "&" : "?";
  const res = await fetch(`/api/admin${path}${sep}store=${slug}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-store-slug": slug,
      ...(session.token ? { Authorization: `Bearer ${session.token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) {
    session.clear();
    window.location.href = "/login";
    throw new Error("Session expired");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const Admin = {
  async login(store, email, password) {
    const res = await fetch(`/api/admin/login?store=${store}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-store-slug": store },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Login failed");
    session.save(data.token, store);
    return data;
  },
  logout: () => session.clear(),

  // multipart image upload -> returns { url }
  async uploadImage(file) {
    const slug = session.store;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/admin/upload?store=${slug}`, {
      method: "POST",
      headers: {
        "x-store-slug": slug,
        ...(session.token ? { Authorization: `Bearer ${session.token}` } : {}),
      },
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data.url;
  },

  stats: () => request("GET", "/stats"),
  // products
  listProducts: () => request("GET", "/products"),
  createProduct: (b) => request("POST", "/products", b),
  updateProduct: (id, b) => request("PATCH", `/products/${id}`, b),
  deleteProduct: (id) => request("DELETE", `/products/${id}`),
  // categories
  listCategories: () => request("GET", "/categories"),
  createCategory: (b) => request("POST", "/categories", b),
  deleteCategory: (id) => request("DELETE", `/categories/${id}`),
  // inventory
  updateInventory: (id, b) => request("PATCH", `/inventory/${id}`, b),
  // orders
  listOrders: () => request("GET", "/orders"),
  updateOrderStatus: (id, status) => request("PATCH", `/orders/${id}`, { status }),
  // customers
  listCustomers: () => request("GET", "/customers"),
  // banners
  listBanners: () => request("GET", "/banners"),
  createBanner: (b) => request("POST", "/banners", b),
  deleteBanner: (id) => request("DELETE", `/banners/${id}`),
  // settings
  getSettings: () => request("GET", "/settings"),
  updateSettings: (b) => request("PATCH", "/settings", b),
};
