import { useEffect, useState } from "react";
import { Platform } from "./api.js";

const TEMPLATES = ["hotel", "grocery", "fish", "textiles", "general"];
const TEMPLATE_EMOJI = { hotel: "🍽️", grocery: "🛒", fish: "🐟", textiles: "👗", general: "🏪" };

function Stat({ label, value, accent }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <p className={`text-2xl font-extrabold ${accent || ""}`}>{value}</p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </div>
  );
}

const blankStore = { name: "", slug: "", template: "general", adminEmail: "", adminPassword: "", themeColor: "#1C1C1C" };

export default function Dashboard({ onLogout }) {
  const [stats, setStats] = useState(null);
  const [stores, setStores] = useState([]);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blankStore);
  const [busy, setBusy] = useState(false);

  async function load() {
    const [s, st] = await Promise.all([Platform.stats(), Platform.listStores()]);
    setStats(s.stats);
    setStores(st.stores);
  }
  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  async function createStore(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await Platform.createStore(form);
      setForm(blankStore);
      setOpen(false);
      await load();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(s) {
    await Platform.setActive(s.id, !s.isActive);
    await load();
  }
  async function remove(s) {
    if (!confirm(`Delete store "${s.name}" and ALL its data? This cannot be undone.`)) return;
    await Platform.deleteStore(s.id);
    await load();
  }
  async function resetPw(s) {
    const pw = prompt(`New admin password for "${s.name}":`);
    if (!pw) return;
    await Platform.resetPassword(s.id, pw);
    alert("Password updated.");
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10">🏢</span>
            <span className="text-lg font-extrabold">ShopFast Platform</span>
          </div>
          <button onClick={onLogout} className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-semibold hover:bg-white/10">
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {err && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}

        {/* Aggregate stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <Stat label="Total Stores" value={stats?.stores ?? "—"} />
          <Stat label="Active" value={stats?.activeStores ?? "—"} accent="text-emerald-600" />
          <Stat label="Products" value={stats?.products ?? "—"} />
          <Stat label="Orders" value={stats?.orders ?? "—"} />
          <Stat label="Customers" value={stats?.customers ?? "—"} />
          <Stat label="GMV" value={stats ? `₹${stats.revenue}` : "—"} accent="text-indigo-600" />
        </div>

        {/* Stores table */}
        <div className="mt-6 rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-4">
            <h2 className="font-bold">All Stores</h2>
            <button
              onClick={() => setOpen(true)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              + New Store
            </button>
          </div>
          <div className="overflow-x-auto p-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-400">
                  <th className="p-2 font-semibold">Store</th>
                  <th className="p-2 font-semibold">Template</th>
                  <th className="p-2 font-semibold">Domain</th>
                  <th className="p-2 font-semibold">P / O / C</th>
                  <th className="p-2 font-semibold">Status</th>
                  <th className="p-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((s) => (
                  <tr key={s.id} className="border-t border-slate-50">
                    <td className="p-2">
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-xs text-slate-400">{s.adminEmail}</p>
                    </td>
                    <td className="p-2">{TEMPLATE_EMOJI[s.template]} {s.template}</td>
                    <td className="p-2 text-xs">
                      <a href={`http://localhost:5173/?store=${s.slug}`} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
                        {s.customDomain || `${s.slug}.myshop.com`}
                      </a>
                    </td>
                    <td className="p-2 text-slate-500">{s.products} / {s.orders} / {s.customers}</td>
                    <td className="p-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500"}`}>
                        {s.isActive ? "active" : "disabled"}
                      </span>
                    </td>
                    <td className="p-2">
                      <div className="flex justify-end gap-2 text-xs font-semibold">
                        <button onClick={() => toggle(s)} className="text-amber-600 hover:underline">
                          {s.isActive ? "Disable" : "Enable"}
                        </button>
                        <button onClick={() => resetPw(s)} className="text-slate-500 hover:underline">Reset PW</button>
                        <button onClick={() => remove(s)} className="text-red-500 hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Create store modal */}
      {open && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Onboard a new store</h2>
              <button onClick={() => setOpen(false)} className="text-slate-400">✕</button>
            </div>
            <form onSubmit={createStore} className="space-y-3">
              <input required placeholder="Store name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-500" />
              <input placeholder="Slug (optional, auto from name)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-500" />
              <select value={form.template} onChange={(e) => setForm({ ...form, template: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-500">
                {TEMPLATES.map((t) => <option key={t} value={t}>{TEMPLATE_EMOJI[t]} {t}</option>)}
              </select>
              <input required type="email" placeholder="Owner email" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-500" />
              <input required placeholder="Owner password" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-500" />
              {err && <p className="text-sm text-red-500">{err}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button>
                <button disabled={busy} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                  {busy ? "Creating…" : "Create store"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
