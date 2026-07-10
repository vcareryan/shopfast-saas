import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { session, Admin } from "../api.js";

const NAV = [
  { to: "/", label: "Dashboard", icon: "▦", end: true },
  { to: "/products", label: "Products", icon: "📦" },
  { to: "/categories", label: "Categories", icon: "🗂️" },
  { to: "/orders", label: "Orders", icon: "🛒" },
  { to: "/customers", label: "Customers", icon: "👥" },
  { to: "/inventory", label: "Inventory", icon: "📊" },
  { to: "/banners", label: "Banners", icon: "🖼️" },
  { to: "/settings", label: "Settings", icon: "⚙️" },
];

export default function Layout({ children }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const storeSlug = session.store;

  function logout() {
    Admin.logout();
    navigate("/login");
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 transform border-r border-gray-100 bg-white transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-2 px-6">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-white">⚡</span>
          <span className="text-lg font-extrabold">Admin Panel</span>
        </div>
        <nav className="mt-2 space-y-1 px-3">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:bg-gray-50"
                }`
              }
            >
              <span className="text-base">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute inset-x-0 bottom-0 border-t border-gray-100 p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-400 font-bold text-white">A</span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Admin</p>
              <p className="text-xs text-gray-400">{storeSlug}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full rounded-lg border border-red-200 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            ⎋ Logout
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-20 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-gray-100 bg-white/90 px-4 backdrop-blur lg:px-8">
          <button className="rounded-lg border border-gray-200 p-2 lg:hidden" onClick={() => setOpen(true)}>
            ☰
          </button>
          <div className="flex-1" />
          <a
            href={`http://localhost:5173/?store=${storeSlug}`}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-semibold text-indigo-600 hover:underline"
          >
            View Store →
          </a>
        </header>
        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
