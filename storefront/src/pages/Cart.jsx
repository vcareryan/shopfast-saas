import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../cart.jsx";
import { StoreAPI } from "../api.js";

export default function Cart() {
  const cart = useCart();
  const [form, setForm] = useState({ customerName: "", customerPhone: "", address: "" });
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(null);
  const [error, setError] = useState("");

  async function checkout(e) {
    e.preventDefault();
    setError("");
    setPlacing(true);
    try {
      const order = await StoreAPI.createOrder({
        ...form,
        items: cart.items.map((i) => ({ productId: i.id, quantity: i.qty })),
      });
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
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="text-5xl">✅</div>
        <h1 className="mt-4 text-2xl font-extrabold text-gray-900">Order placed!</h1>
        <p className="mt-1 text-gray-500">
          Order #{placed.id} · Total ₹{placed.total}
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-xl px-5 py-2.5 font-semibold text-white"
          style={{ backgroundColor: "var(--brand)" }}
        >
          Order more
        </Link>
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
          placeholder="Delivery address"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 outline-none focus:border-gray-400"
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button
          disabled={placing}
          className="w-full rounded-xl py-3 font-bold text-white disabled:opacity-60"
          style={{ backgroundColor: "var(--brand)" }}
        >
          {placing ? "Placing order…" : `Place order · ₹${cart.total}`}
        </button>
      </form>
    </div>
  );
}
