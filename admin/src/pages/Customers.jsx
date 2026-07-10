import { useEffect, useState } from "react";
import { Admin } from "../api.js";
import { PageTitle, Card, Empty } from "../components/ui.jsx";

export default function Customers() {
  const [customers, setCustomers] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    Admin.listCustomers().then((r) => setCustomers(r.customers)).catch((e) => setErr(e.message));
  }, []);

  if (err) return <Empty>{err}</Empty>;

  return (
    <div>
      <PageTitle>Customers</PageTitle>
      {customers === null ? (
        <Empty>Loading…</Empty>
      ) : customers.length === 0 ? (
        <Empty>No customers yet.</Empty>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-gray-400">
                  <th className="pb-2 font-semibold">Name</th>
                  <th className="pb-2 font-semibold">Phone</th>
                  <th className="pb-2 font-semibold">Email</th>
                  <th className="pb-2 font-semibold">Orders</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-gray-50">
                    <td className="py-3 font-semibold">{c.name}</td>
                    <td className="py-3">{c.phone}</td>
                    <td className="py-3 text-gray-500">{c.email || "—"}</td>
                    <td className="py-3">{c.orderCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
