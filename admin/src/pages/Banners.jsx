import { useEffect, useState } from "react";
import { Admin } from "../api.js";
import { PageTitle, Card, Button, Input, Modal, Empty } from "../components/ui.jsx";
import ImageUpload from "../components/ImageUpload.jsx";

export default function Banners() {
  const [banners, setBanners] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", imageUrl: "", link: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function load() {
    const r = await Admin.listBanners();
    setBanners(r.banners);
  }
  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await Admin.createBanner(form);
      setForm({ title: "", imageUrl: "", link: "" });
      setOpen(false);
      await load();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(b) {
    if (!confirm("Delete this banner?")) return;
    await Admin.deleteBanner(b.id);
    await load();
  }

  return (
    <div>
      <PageTitle action={<Button onClick={() => setOpen(true)}>+ Add Banner</Button>}>Banners</PageTitle>
      {err && <p className="mb-4 text-sm text-red-500">{err}</p>}

      {banners === null ? (
        <Empty>Loading…</Empty>
      ) : banners.length === 0 ? (
        <Empty>No banners yet.</Empty>
      ) : (
        <div className="space-y-3">
          {banners.map((b) => (
            <Card key={b.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {b.imageUrl ? (
                  <img src={b.imageUrl} alt="" className="h-12 w-20 rounded-lg object-cover" />
                ) : (
                  <div className="grid h-12 w-20 place-items-center rounded-lg bg-gray-100 text-gray-400">🖼️</div>
                )}
                <div>
                  <p className="font-semibold">{b.title || "(untitled)"}</p>
                  {b.link && <p className="text-xs text-gray-400">{b.link}</p>}
                </div>
              </div>
              <button onClick={() => remove(b)} className="text-sm text-red-500 hover:underline">Delete</button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add Banner">
        <form onSubmit={save} className="space-y-3">
          <Input placeholder="Title / caption" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <ImageUpload label="Banner image" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} />
          <Input placeholder="Link (optional)" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
