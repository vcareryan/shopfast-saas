// Platform super-admin API client. Token persisted in localStorage.
const TOKEN_KEY = "sf_platform_token";

export const session = {
  get token() {
    return localStorage.getItem(TOKEN_KEY) || "";
  },
  save(token) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

async function request(method, path, body) {
  const res = await fetch(`/api/platform${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(session.token ? { Authorization: `Bearer ${session.token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) {
    session.clear();
    window.location.reload();
    throw new Error("Session expired");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const Platform = {
  async login(email, password) {
    const res = await fetch(`/api/platform/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Login failed");
    session.save(data.token);
    return data;
  },
  logout: () => session.clear(),

  stats: () => request("GET", "/stats"),
  listStores: () => request("GET", "/stores"),
  createStore: (b) => request("POST", "/stores", b),
  setActive: (id, isActive) => request("PATCH", `/stores/${id}`, { isActive }),
  updateStore: (id, b) => request("PATCH", `/stores/${id}`, b),
  resetPassword: (id, password) => request("PATCH", `/stores/${id}/password`, { password }),
  deleteStore: (id) => request("DELETE", `/stores/${id}`),
};
