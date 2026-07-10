import { Link } from "react-router-dom";
import { useCart } from "../cart.jsx";
import { getTemplate } from "../templates.js";

export default function ProductCard({ product, template }) {
  const cart = useCart();
  const t = getTemplate(template);
  const hasDiscount = product.discountPrice != null && product.discountPrice < product.price;
  const price = hasDiscount ? product.discountPrice : product.price;

  return (
    <div className="group rounded-2xl border border-gray-100 bg-white p-3 shadow-sm transition hover:shadow-md">
      <Link to={`/product/${product.slug}`} className="block">
        <div className={`relative ${t.cardAspect} overflow-hidden rounded-xl bg-gray-100`}>
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-4xl">{t.emoji}</div>
          )}
          {product.isNew && (
            <span className="absolute left-2 top-2 rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-semibold text-white">
              New
            </span>
          )}
          {hasDiscount && (
            <span className="absolute right-2 top-2 rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">
              {Math.round(((product.price - price) / product.price) * 100)}% off
            </span>
          )}
        </div>
        <h3 className="mt-3 line-clamp-1 font-semibold text-gray-900">{product.name}</h3>
        <p className="line-clamp-1 text-sm text-gray-500">{product.shortDescription}</p>
      </Link>
      <div className="mt-2 flex items-center justify-between">
        <div>
          <span className="font-bold text-gray-900">₹{price}</span>
          {hasDiscount && (
            <span className="ml-1 text-sm text-gray-400 line-through">₹{product.price}</span>
          )}
        </div>
        <button
          onClick={() => cart.add(product)}
          className="rounded-lg px-3 py-1.5 text-sm font-semibold text-white transition active:scale-95"
          style={{ backgroundColor: "var(--brand)" }}
        >
          {t.addLabel} +
        </button>
      </div>
    </div>
  );
}
