import { useEffect, useState } from "react";
import { Admin } from "../api.js";
import { PageTitle, Card, Button, Input, Modal, Empty } from "../components/ui.jsx";

export default function Categories() {
  const [categories, setCategories] = useState(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function load() {
    const c = await Admin.listCategories();
    setCategories(c.categories);
  }
  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await Admin.createCategory({ name });
      setName("");
      setOpen(false);
      await load();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(c) {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    await Admin.deleteCategory(c.id);
    await load();
  }

  return (
    <div>
      <PageTitle action={<Button onClick={() => setOpen(true)}>+ Add Category</Button>}>Categories</PageTitle>
      {err && <p className="mb-4 text-sm text-red-500">{err}</p>}

      {categories === null ? (
        <Empty>Loading…</Empty>
      ) : categories.length === 0 ? (
        <Empty>No categories yet.</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <Card key={c.id} className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-xs text-gray-400">/{c.slug}</p>
              </div>
              <button onClick={() => remove(c)} className="text-sm text-red-500 hover:underline">Delete</button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add Category">
        <form onSubmit={save} className="space-y-3">
          <Input required placeholder="Category name" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
