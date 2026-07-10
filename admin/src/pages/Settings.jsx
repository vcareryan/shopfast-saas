import { useEffect, useState } from "react";
import { Admin } from "../api.js";
import { PageTitle, Card, Button, Input, Empty } from "../components/ui.jsx";
import ImageUpload from "../components/ImageUpload.jsx";

const TEMPLATES = [
  { id: "hotel", label: "🍽️ Hotel / Restaurant" },
  { id: "grocery", label: "🛒 Grocery" },
  { id: "fish", label: "🐟 Fish / Seafood" },
  { id: "textiles", label: "👗 Textiles / Fashion" },
  { id: "general", label: "🏪 General Store" },
];

export default function Settings() {
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Admin.getSettings().then((r) => setS(r.settings)).catch((e) => setErr(e.message));
  }, []);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      await Admin.updateSettings({
        name: s.name,
        description: s.description,
        themeColor: s.themeColor,
        currency: s.currency,
        template: s.template,
        logoUrl: s.logoUrl || "",
        whatsappNumber: (s.whatsappNumber || "").replace(/[^0-9]/g, ""),
        customDomain: s.customDomain || "",
      });
      setMsg("Saved! Storefront updates within a minute (cache).");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  if (err) return <Empty>{err}</Empty>;
  if (!s) return <Empty>Loading…</Empty>;

  return (
    <div className="max-w-2xl">
      <PageTitle>Settings</PageTitle>
      <form onSubmit={save} className="space-y-4">
        <Card>
          <h2 className="mb-3 font-bold">Store info</h2>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-500">Store name</label>
              <Input value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-500">Description</label>
              <Input value={s.description} onChange={(e) => setS({ ...s, description: e.target.value })} />
            </div>
            <ImageUpload label="Store logo" value={s.logoUrl} onChange={(url) => setS({ ...s, logoUrl: url })} />
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-500">
                WhatsApp number (for order checkout)
              </label>
              <Input
                placeholder="e.g. 919876543210 (country code + number, no + or spaces)"
                value={s.whatsappNumber || ""}
                onChange={(e) => setS({ ...s, whatsappNumber: e.target.value })}
              />
              <p className="mt-1 text-xs text-gray-400">
                Customers' orders are sent to this WhatsApp with items + address prefilled.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-500">Theme color</label>
                <input
                  type="color"
                  value={s.themeColor}
                  onChange={(e) => setS({ ...s, themeColor: e.target.value })}
                  className="h-10 w-full rounded-lg border border-gray-200"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-500">Currency</label>
                <Input value={s.currency} onChange={(e) => setS({ ...s, currency: e.target.value })} />
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-bold">Storefront layout</h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TEMPLATES.map((t) => (
              <label
                key={t.id}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-semibold ${
                  s.template === t.id ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-gray-200"
                }`}
              >
                <input
                  type="radio"
                  name="template"
                  checked={s.template === t.id}
                  onChange={() => setS({ ...s, template: t.id })}
                />
                {t.label}
              </label>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 font-bold">Custom domain</h2>
          <p className="mb-3 text-xs text-gray-500">
            Point your domain's DNS to our platform, then enter it here (e.g. hotel.nokkoo.in).
          </p>
          <Input
            placeholder="yourdomain.com"
            value={s.customDomain || ""}
            onChange={(e) => setS({ ...s, customDomain: e.target.value })}
          />
          <p className="mt-2 text-xs text-gray-400">
            Default subdomain: <code>{s.slug}.yourplatform.com</code>
          </p>
        </Card>

        {msg && <p className="text-sm text-emerald-600">{msg}</p>}
        {err && <p className="text-sm text-red-500">{err}</p>}
        <Button disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
      </form>
    </div>
  );
}
