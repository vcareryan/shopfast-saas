import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import { adminTenant, requireAuth } from "../auth.js";

const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR || "uploads");
const ALLOWED = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };

// Image upload for store owners. Stored on local disk under uploads/<storeId>/.
// In production, swap the disk write for an S3/GCS upload — this route is the single seam.
export default async function uploadRoutes(fastify) {
  const auth = requireAuth(fastify);

  fastify.post("/upload", { preHandler: [adminTenant, auth] }, async (req, reply) => {
    const file = await req.file();
    if (!file) return reply.code(400).send({ error: "No file uploaded" });

    const ext = ALLOWED[file.mimetype];
    if (!ext) return reply.code(415).send({ error: "Only JPG, PNG, WEBP or GIF images allowed" });

    const storeId = req.store.id;
    const dir = path.join(UPLOAD_ROOT, String(storeId));
    await mkdir(dir, { recursive: true });

    const filename = `${randomUUID()}${ext}`;
    const dest = path.join(dir, filename);

    try {
      await pipeline(file.file, createWriteStream(dest));
    } catch (err) {
      return reply.code(500).send({ error: "Upload failed" });
    }

    // @fastify/multipart flags this when the file exceeds the size limit.
    if (file.file.truncated) {
      return reply.code(413).send({ error: "File too large (max 5MB)" });
    }

    const url = `/uploads/${storeId}/${filename}`;
    return reply.code(201).send({ url });
  });
}
