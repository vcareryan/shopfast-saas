import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { StoreProvider, useStore } from "./store-context.jsx";
import { CartProvider } from "./cart.jsx";
import Header from "./components/Header.jsx";

// Route-based code splitting -> smaller initial bundle -> faster first load.
const Home = lazy(() => import("./pages/Home.jsx"));
const Product = lazy(() => import("./pages/Product.jsx"));
const Cart = lazy(() => import("./pages/Cart.jsx"));

function StoreError() {
  const { error } = useStore();
  if (!error) return null;
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="text-5xl">🏪</div>
      <h1 className="mt-4 text-xl font-bold text-gray-900">Store unavailable</h1>
      <p className="mt-1 text-gray-500">{error}</p>
      <p className="mt-4 text-sm text-gray-400">
        Tip: open with <code>?store=biryanihub</code> or a store subdomain.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <CartProvider>
          <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
            <Header />
            <StoreError />
            <Suspense fallback={<div className="p-10 text-center text-gray-400">Loading…</div>}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/product/:slug" element={<Product />} />
                <Route path="/cart" element={<Cart />} />
              </Routes>
            </Suspense>
            <footer className="mx-auto max-w-5xl px-4 py-10 text-center text-sm text-gray-400">
              Powered by ⚡ ShopFast
            </footer>
          </div>
        </CartProvider>
      </StoreProvider>
    </BrowserRouter>
  );
}
