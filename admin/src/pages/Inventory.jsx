import { useEffect, useState } from "react";
import { Admin } from "../api.js";
import { PageTitle, Card, Input, Button, Empty } from "../components/ui.jsx";

export default function Inventory() {
  const [products, setProducts] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [err, setErr] = useState("");

  async function load() {
    const r = await Admin.listProducts();
    setProducts(r.products);
    const d = {};
    r.products.forEach((p) => (d[p.id] = { stockQuantity: p.stockQuantity, lowStockThreshold: p.lowStockThreshold }));
    setDrafts(d);
  }
  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  async function save(id) {
    setSavingId(id);
    try {
      await Admin.updateInventory(id, drafts[id]);
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setSavingId(null);
    }
  }

  if (err) return <Empty>{err}</Empty>;

  return (
    <div>
      <PageTitle>Inventory</PageTitle>
      {products === null ? (
        <Empty>Loading…</Empty>
      ) : (
        <Card>
          <div className="space-y-2">
            {products.map((p) => {
              const low = drafts[p.id]?.stockQuantity <= drafts[p.id]?.lowStockThreshold;
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3">
                  <div className="min-w-[140px] flex-1">
                    <p className="font-semibold">{p.name}</p>
                    {low && <p className="text-xs font-semibold text-red-600">⚠ Low stock</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-500">Stock</label>
                    <Input
                      type="number"
                      className="w-24"
                      value={drafts[p.id]?.stockQuantity ?? ""}
                      onChange={(e) => setDrafts({ ...drafts, [p.id]: { ...drafts[p.id], stockQuantity: Number(e.target.value) } })}
                    />
                    <label className="text-xs text-gray-500">Alert ≤</label>
                    <Input
                      type="number"
                      className="w-20"
                      value={drafts[p.id]?.lowStockThreshold ?? ""}
                      onChange={(e) => setDrafts({ ...drafts, [p.id]: { ...drafts[p.id], lowStockThreshold: Number(e.target.value) } })}
                    />
                    <Button variant="outline" disabled={savingId === p.id} onClick={() => save(p.id)}>
                      {savingId === p.id ? "…" : "Save"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
