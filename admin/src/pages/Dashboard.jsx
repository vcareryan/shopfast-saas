import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Admin } from "../api.js";
import { Card, StatusBadge, Empty } from "../components/ui.jsx";

function StatCard({ icon, color, value, label, sub }) {
  return (
    <Card className="flex items-center gap-4">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-xl text-white ${color}`}>
        {icon}
      </span>
      <div>
        <p className="text-2xl font-extrabold leading-none">{value}</p>
        <p className="mt-1 text-sm text-gray-500">{label}</p>
        {sub && <p className="text-xs text-gray-400">{sub}</p>}
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    Admin.stats().then(setData).catch((e) => setErr(e.message));
  }, []);

  if (err) return <Empty>{err}</Empty>;
  if (!data) return <Empty>Loading dashboard…</Empty>;

  const s = data.stats;
  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon="📦" color="bg-blue-500" value={s.products} label="Products" />
        <StatCard icon="🗂️" color="bg-purple-500" value={s.categories} label="Categories" />
        <StatCard icon="🛒" color="bg-emerald-500" value={s.orders} label="Orders" />
        <StatCard icon="👥" color="bg-orange-500" value={s.customers} label="Customers" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <StatCard icon="⚠️" color="bg-red-500" value={s.lowStock} label="Low Stock Items" />
        <StatCard icon="📅" color="bg-teal-500" value={s.todaysOrders} label="Today's Orders" sub={`Revenue: ₹${s.todaysRevenue}`} />
        <StatCard icon="📈" color="bg-indigo-500" value={s.monthlyOrders} label="Monthly Orders" sub={`Revenue: ₹${s.monthlyRevenue}`} />
      </div>

      <Card className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold">Recent Orders</h2>
          <Link to="/orders" className="text-sm font-semibold text-indigo-600">View All →</Link>
        </div>
        {data.recentOrders.length === 0 ? (
          <Empty>No orders yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-gray-400">
                  <th className="pb-2 font-semibold">Order</th>
                  <th className="pb-2 font-semibold">Customer</th>
                  <th className="pb-2 font-semibold">Total</th>
                  <th className="pb-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((o) => (
                  <tr key={o.id} className="border-b border-gray-50">
                    <td className="py-3 font-semibold text-indigo-600">ORD-{o.id}</td>
                    <td className="py-3">{o.customerName}</td>
                    <td className="py-3">₹{o.total}</td>
                    <td className="py-3"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
