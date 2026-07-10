import { useEffect, useState } from "react";
import { Admin } from "../api.js";
import { PageTitle, Card, Button, Input, Modal, Empty } from "../components/ui.jsx";
import ImageUpload from "../components/ImageUpload.jsx";

const blank = {
  name: "", price: "", discountPrice: "", stockQuantity: "0",
  categoryId: "", shortDescription: "", unit: "piece", imageUrl: "",
  isPopular: false, isNew: true,
};

export default function Products() {
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function load() {
    const [p, c] = await Promise.all([Admin.listProducts(), Admin.listCategories()]);
    setProducts(p.products);
    setCategories(c.categories);
  }
  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  function openNew() {
    setEditing(null);
    setForm(blank);
    setOpen(true);
  }
  function openEdit(p) {
    setEditing(p);
    setForm({
      name: p.name, price: String(p.price),
      discountPrice: p.discountPrice != null ? String(p.discountPrice) : "",
      stockQuantity: String(p.stockQuantity), categoryId: p.categoryId ? String(p.categoryId) : "",
      shortDescription: p.shortDescription, unit: p.unit, imageUrl: p.imageUrl,
      isPopular: p.isPopular, isNew: p.isNew,
    });
    setOpen(true);
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        discountPrice: form.discountPrice === "" ? null : Number(form.discountPrice),
        stockQuantity: Number(form.stockQuantity),
        categoryId: form.categoryId === "" ? null : Number(form.categoryId),
      };
      if (editing) await Admin.updateProduct(editing.id, payload);
      else await Admin.createProduct(payload);
      setOpen(false);
      await load();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(p) {
    if (!confirm(`Delete "${p.name}"?`)) return;
    await Admin.deleteProduct(p.id);
    await load();
  }

  return (
    <div>
      <PageTitle action={<Button onClick={openNew}>+ Add Product</Button>}>Products</PageTitle>
      {err && <p className="mb-4 text-sm text-red-500">{err}</p>}

      {products === null ? (
        <Empty>Loading…</Empty>
      ) : products.length === 0 ? (
        <Empty>No products yet. Add your first one!</Empty>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-gray-400">
                  <th className="pb-2 font-semibold">Name</th>
                  <th className="pb-2 font-semibold">Price</th>
                  <th className="pb-2 font-semibold">Stock</th>
                  <th className="pb-2 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-gray-50">
                    <td className="py-3">
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-xs text-gray-400">{p.shortDescription}</p>
                    </td>
                    <td className="py-3">
                      ₹{p.discountPrice ?? p.price}
                      {p.discountPrice != null && <span className="ml-1 text-xs text-gray-400 line-through">₹{p.price}</span>}
                    </td>
                    <td className="py-3">
                      <span className={p.stockQuantity <= p.lowStockThreshold ? "font-semibold text-red-600" : ""}>
                        {p.stockQuantity}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button onClick={() => openEdit(p)} className="mr-3 text-indigo-600 hover:underline">Edit</button>
                      <button onClick={() => remove(p)} className="text-red-500 hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit Product" : "Add Product"}>
        <form onSubmit={save} className="space-y-3">
          <Input required placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input placeholder="Short description" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input required type="number" step="0.01" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            <Input type="number" step="0.01" placeholder="Discount price (optional)" value={form.discountPrice} onChange={(e) => setForm({ ...form, discountPrice: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input type="number" placeholder="Stock qty" value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })} />
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
            >
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <ImageUpload label="Product image" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} />
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isPopular} onChange={(e) => setForm({ ...form, isPopular: e.target.checked })} /> Popular
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isNew} onChange={(e) => setForm({ ...form, isNew: e.target.checked })} /> New
            </label>
          </div>
          {err && <p className="text-sm text-red-500">{err}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
