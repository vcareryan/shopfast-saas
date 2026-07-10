import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../cart.jsx";
import { useStore } from "../store-context.jsx";
import { StoreAPI } from "../api.js";

// Build the WhatsApp message the customer sends to the shop owner.
function buildWhatsAppText({ storeName, items, total, form }) {
  const lines = [];
  lines.push(`🛒 *New Order* — ${storeName}`);
  lines.push("");
  lines.push("*Items:*");
  items.forEach((i, idx) => {
    lines.push(`${idx + 1}. ${i.name} × ${i.qty} — ₹${i.price * i.qty}`);
  });
  lines.push("");
  lines.push(`*Total: ₹${total}*`);
  lines.push("");
  lines.push(`*Name:* ${form.customerName}`);
  lines.push(`*Phone:* ${form.customerPhone}`);
  if (form.address) lines.push(`*Address:* ${form.address}`);
  return lines.join("\n");
}

export default function Cart() {
  const cart = useCart();
  const { store } = useStore();
  const [form, setForm] = useState({ customerName: "", customerPhone: "", address: "" });
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(null);
  const [waUrl, setWaUrl] = useState("");
  const [error, setError] = useState("");

  async function checkout(e) {
    e.preventDefault();
    setError("");
    setPlacing(true);

    // Snapshot the cart BEFORE clearing so we can build the WhatsApp message.
    const snapshot = cart.items.map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty }));
    const total = cart.total;

    try {
      const order = await StoreAPI.createOrder({
        ...form,
        items: snapshot.map((i) => ({ productId: i.id, quantity: i.qty })),
      });

      // Build the wa.me link to the shop owner's WhatsApp.
      const number = (store?.whatsappNumber || "").replace(/[^0-9]/g, "");
      let url = "";
      if (number) {
        const text = buildWhatsAppText({
          storeName: store?.name || "Store",
          items: snapshot,
          total: order.total ?? total,
          form,
        });
        url = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
        // Try to open immediately; the success screen has a reliable button too.
        window.open(url, "_blank");
      }

      setWaUrl(url);
      setPlaced(order);
      cart.clear();
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacing(false);
    }
  }

  if (placed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="text-5xl">✅</div>
        <h1 className="mt-4 text-2xl font-extrabold text-gray-900">Order created!</h1>
        <p className="mt-1 text-gray-500">
          Order #{placed.id} · Total ₹{placed.total}
        </p>

        {waUrl ? (
          <>
            <p className="mt-4 text-sm text-gray-600">
              Tap below to send your order to the shop on WhatsApp to confirm.
            </p>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-6 py-3 font-bold text-white shadow-sm"
            >
              <span className="text-xl">💬</span> Send order on WhatsApp
            </a>
          </>
        ) : (
          <p className="mt-4 text-sm text-gray-500">
            The shop will contact you shortly to confirm.
          </p>
        )}

        <div className="mt-6">
          <Link to="/" className="inline-block font-semibold text-gray-500 hover:text-gray-700">
            ← Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="text-5xl">🛒</div>
        <p className="mt-4 text-gray-500">Your cart is empty.</p>
        <Link to="/" className="mt-4 inline-block font-semibold text-blue-600">Browse menu →</Link>
      </div>
    );
  }

  const hasWhatsApp = !!(store?.whatsappNumber || "").replace(/[^0-9]/g, "");

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="text-xl font-extrabold text-gray-900">Your cart</h1>

      <div className="mt-4 space-y-2">
        {cart.items.map((i) => (
          <div key={i.id} className="flex items-center justify-between rounded-xl border border-gray-100 bg-white p-3">
            <div>
              <p className="font-semibold text-gray-900">{i.name}</p>
              <p className="text-sm text-gray-500">₹{i.price} each</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-gray-200">
                <button onClick={() => cart.dec(i.id)} className="px-2.5 py-1 text-lg">−</button>
                <span className="w-6 text-center font-semibold">{i.qty}</span>
                <button onClick={() => cart.add({ id: i.id, name: i.name, price: i.price })} className="px-2.5 py-1 text-lg">+</button>
              </div>
              <button onClick={() => cart.remove(i.id)} className="text-sm text-red-500">Remove</button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl bg-gray-50 p-4">
        <span className="font-semibold text-gray-700">Total</span>
        <span className="text-xl font-extrabold text-gray-900">₹{cart.total}</span>
      </div>

      <form onSubmit={checkout} className="mt-6 space-y-3">
        <h2 className="font-bold text-gray-900">Delivery details</h2>
        <input
          required
          placeholder="Your name"
          value={form.customerName}
          onChange={(e) => setForm({ ...form, customerName: e.target.value })}
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 outline-none focus:border-gray-400"
        />
        <input
          required
          placeholder="Phone number"
          value={form.customerPhone}
          onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 outline-none focus:border-gray-400"
        />
        <textarea
          required
          placeholder="Delivery address"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 outline-none focus:border-gray-400"
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button
          disabled={placing}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-bold text-white disabled:opacity-60"
          style={{ backgroundColor: hasWhatsApp ? "#25D366" : "var(--brand)" }}
        >
          {placing ? "Placing order…" : hasWhatsApp ? (
            <><span className="text-lg">💬</span> Order on WhatsApp · ₹{cart.total}</>
          ) : (
            <>Place order · ₹{cart.total}</>
          )}
        </button>
        {hasWhatsApp && (
          <p className="text-center text-xs text-gray-400">
            Your order &amp; address will be sent to the shop's WhatsApp to confirm.
          </p>
        )}
      </form>
    </div>
  );
}
