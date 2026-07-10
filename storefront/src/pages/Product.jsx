import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { StoreAPI } from "../api.js";
import { useCart } from "../cart.jsx";
import { useStore } from "../store-context.jsx";
import { getTemplate } from "../templates.js";

export default function Product() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const cart = useCart();
  const { store } = useStore();
  const t = getTemplate(store?.template);
  const [product, setProduct] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setProduct(null);
    StoreAPI.getProduct(slug)
      .then(setProduct)
      .catch(() => setNotFound(true));
  }, [slug]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-gray-500">Product not found.</p>
        <Link to="/" className="mt-4 inline-block font-semibold text-blue-600">← Back</Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="shimmer aspect-video rounded-2xl" />
        <div className="shimmer mt-4 h-6 w-1/2 rounded" />
      </div>
    );
  }

  const hasDiscount = product.discountPrice != null && product.discountPrice < product.price;
  const price = hasDiscount ? product.discountPrice : product.price;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <Link to="/" className="text-sm font-semibold text-gray-500">← Back to menu</Link>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl bg-gray-100">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-6xl">{t.emoji}</div>
          )}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">{product.name}</h1>
          <p className="mt-1 text-gray-500">{product.shortDescription}</p>
          <div className="mt-3">
            <span className="text-2xl font-bold text-gray-900">₹{price}</span>
            {hasDiscount && (
              <span className="ml-2 text-gray-400 line-through">₹{product.price}</span>
            )}
            <span className="ml-2 text-sm text-gray-500">/ {product.unit}</span>
          </div>
          {product.description && (
            <p className="mt-4 whitespace-pre-line text-gray-700">{product.description}</p>
          )}
          <div className="mt-6 flex gap-3">
            <button
              onClick={() => cart.add(product)}
              className="rounded-xl px-5 py-2.5 font-semibold text-white active:scale-95"
              style={{ backgroundColor: "var(--brand)" }}
            >
              Add to cart
            </button>
            <button
              onClick={() => {
                cart.add(product);
                navigate("/cart");
              }}
              className="rounded-xl border border-gray-300 px-5 py-2.5 font-semibold text-gray-800"
            >
              Buy now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
