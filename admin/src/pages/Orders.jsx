import { useEffect, useState } from "react";
import { Admin } from "../api.js";
import { PageTitle, Card, StatusBadge, Empty } from "../components/ui.jsx";

const STATUSES = ["pending", "confirmed", "delivered", "cancelled"];

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState("");

  async function load() {
    const r = await Admin.listOrders();
    setOrders(r.orders);
  }
  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  async function changeStatus(id, status) {
    await Admin.updateOrderStatus(id, status);
    await load();
  }

  if (err) return <Empty>{err}</Empty>;

  return (
    <div>
      <PageTitle>Orders</PageTitle>
      {orders === null ? (
        <Empty>Loading…</Empty>
      ) : orders.length === 0 ? (
        <Empty>No orders yet.</Empty>
      ) : (
        <Card>
          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="rounded-xl border border-gray-100 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-indigo-600">ORD-{o.id}</p>
                    <p className="text-sm text-gray-500">
                      {o.customerName} · {o.customerPhone}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold">₹{o.total}</span>
                    <StatusBadge status={o.status} />
                    <select
                      value={o.status}
                      onChange={(e) => changeStatus(o.id, e.target.value)}
                      className="rounded-lg border border-gray-200 px-2 py-1 text-sm outline-none focus:border-indigo-400"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mt-2 text-sm text-gray-500">
                  {o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                </div>
                {o.address && <p className="mt-1 text-xs text-gray-400">📍 {o.address}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
