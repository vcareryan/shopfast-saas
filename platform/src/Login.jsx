import { useState } from "react";
import { Platform } from "./api.js";

export default function Login({ onLoggedIn }) {
  const [form, setForm] = useState({ email: "owner@shopfast.com", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await Platform.login(form.email.trim(), form.password);
      onLoggedIn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-slate-900 to-slate-700 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-2xl">🏢</div>
          <h1 className="mt-3 text-2xl font-extrabold">Platform Admin</h1>
          <p className="text-sm text-slate-300">Manage all ShopFast stores</p>
        </div>
        <form onSubmit={submit} className="space-y-3 rounded-2xl bg-white p-6 shadow-xl">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Email</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Password</label>
            <input
              required
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="super123"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-500"
            />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            disabled={busy}
            className="w-full rounded-lg bg-slate-900 py-2.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <p className="text-center text-xs text-slate-400">Demo: owner@shopfast.com / super123</p>
        </form>
      </div>
    </div>
  );
}
