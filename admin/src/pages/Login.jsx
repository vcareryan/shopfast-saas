import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Admin } from "../api.js";

export default function Login() {
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);
  const [form, setForm] = useState({
    store: params.get("store") || "biryanihub",
    email: "admin@store.com",
    password: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await Admin.login(form.store.trim().toLowerCase(), form.email.trim(), form.password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-indigo-50 to-white px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600 text-2xl text-white">⚡</div>
          <h1 className="mt-3 text-2xl font-extrabold">Admin Login</h1>
          <p className="text-sm text-gray-500">Sign in to manage your store</p>
        </div>

        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-500">Store</label>
            <input
              required
              value={form.store}
              onChange={(e) => setForm({ ...form, store: e.target.value })}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
              placeholder="store slug (e.g. biryanihub)"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-500">Email</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-500">Password</label>
            <input
              required
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400"
              placeholder="admin123"
            />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            disabled={busy}
            className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <p className="text-center text-xs text-gray-400">
            Demo: biryanihub · admin@store.com · admin123
          </p>
        </form>
      </div>
    </div>
  );
}
