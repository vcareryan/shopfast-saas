import { Link } from "react-router-dom";
import { useStore } from "../store-context.jsx";
import { useCart } from "../cart.jsx";

export default function Header() {
  const { store } = useStore();
  const cart = useCart();

  return (
    <header className="sticky top-0 z-20 border-b border-gray-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          {store?.logoUrl ? (
            <img src={store.logoUrl} alt={store.name} className="h-9 w-9 rounded-xl object-cover" />
          ) : (
            <span
              className="grid h-9 w-9 place-items-center rounded-xl text-white"
              style={{ backgroundColor: "var(--brand)" }}
            >
              {store?.name?.[0] ?? "S"}
            </span>
          )}
          <span className="font-extrabold tracking-tight text-gray-900">
            {store?.name ?? "Loading…"}
          </span>
        </Link>

        <Link
          to="/cart"
          className="relative rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
        >
          🛒 Cart
          {cart.count > 0 && (
            <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
              {cart.count}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
