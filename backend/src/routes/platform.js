import { timingSafeEqual } from "node:crypto";
import { prisma } from "../db.js";
import { delByPrefix } from "../cache.js";
import { hashPassword } from "../password.js";

function slugify(s) {
  return String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const SUPER_EMAIL = (process.env.PLATFORM_ADMIN_EMAIL || "owner@shopfast.com").toLowerCase();
const SUPER_PASSWORD = process.env.PLATFORM_ADMIN_PASSWORD || "super123";

function safeEqual(a, b) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

// Platform (super-admin) routes: manage ALL stores on the SaaS.
export default async function platformRoutes(fastify) {
  // ---- SUPER-ADMIN LOGIN ----
  fastify.post("/login", async (req, reply) => {
    const { email, password } = req.body || {};
    if (
      !email ||
      String(email).toLowerCase() !== SUPER_EMAIL ||
      !password ||
      !safeEqual(String(password), SUPER_PASSWORD)
    ) {
      return reply.code(401).send({ error: "Invalid credentials" });
    }
    const token = fastify.jwt.sign({ role: "platform", email: SUPER_EMAIL }, { expiresIn: "7d" });
    return { token, email: SUPER_EMAIL };
  });

  // Everything below requires a valid platform token.
  fastify.register(async (secured) => {
    secured.addHook("preHandler", async (req, reply) => {
      try {
        await req.jwtVerify();
      } catch {
        return reply.code(401).send({ error: "Unauthorized" });
      }
      if (req.user?.role !== "platform") {
        return reply.code(403).send({ error: "Platform access required" });
      }
    });

    // ---- AGGREGATE STATS ----
    secured.get("/stats", async () => {
      const [stores, activeStores, products, orders, customers, revenue] = await Promise.all([
        prisma.store.count(),
        prisma.store.count({ where: { isActive: true } }),
        prisma.product.count(),
        prisma.order.count(),
        prisma.customer.count(),
        prisma.order.aggregate({ _sum: { total: true } }),
      ]);
      return {
        stats: {
          stores,
          activeStores,
          products,
          orders,
          customers,
          revenue: revenue._sum.total ?? 0,
        },
      };
    });

    // ---- LIST ALL STORES (with counts) ----
    secured.get("/stores", async () => {
      const stores = await prisma.store.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true, slug: true, name: true, template: true, customDomain: true,
          isActive: true, adminEmail: true, createdAt: true,
          _count: { select: { products: true, orders: true, customers: true } },
        },
      });
      return {
        stores: stores.map((s) => ({
          id: s.id, slug: s.slug, name: s.name, template: s.template,
          customDomain: s.customDomain, isActive: s.isActive, adminEmail: s.adminEmail,
          createdAt: s.createdAt,
          products: s._count.products, orders: s._count.orders, customers: s._count.customers,
        })),
      };
    });

    // ---- CREATE STORE (onboard a business) ----
    secured.post("/stores", async (req, reply) => {
      const b = req.body || {};
      if (!b.name) return reply.code(400).send({ error: "name required" });
      if (!b.adminEmail || !b.adminPassword)
        return reply.code(400).send({ error: "adminEmail and adminPassword required" });

      const slug = b.slug ? slugify(b.slug) : slugify(b.name);
      const exists = await prisma.store.findUnique({ where: { slug } });
      if (exists) return reply.code(409).send({ error: `Slug '${slug}' is taken.` });

      const store = await prisma.store.create({
        data: {
          slug,
          name: b.name,
          description: b.description ?? "",
          themeColor: b.themeColor ?? "#1C1C1C",
          currency: b.currency ?? "INR",
          template: b.template ?? "general",
          adminEmail: String(b.adminEmail).toLowerCase(),
          adminPasswordHash: hashPassword(b.adminPassword),
        },
      });
      return reply.code(201).send({
        store: { id: store.id, slug: store.slug, name: store.name, template: store.template },
        storefrontUrl: `http://${slug}.localhost:5173`,
      });
    });

    // ---- ACTIVATE / DEACTIVATE / EDIT ----
    secured.patch("/stores/:id", async (req, reply) => {
      const id = Number(req.params.id);
      const found = await prisma.store.findUnique({ where: { id } });
      if (!found) return reply.code(404).send({ error: "Store not found" });
      const b = req.body || {};
      const data = {};
      if (b.isActive != null) data.isActive = !!b.isActive;
      if (b.name != null) data.name = b.name;
      if (b.template != null) data.template = b.template;
      const store = await prisma.store.update({ where: { id }, data });
      delByPrefix("store:");
      return { store: { id: store.id, slug: store.slug, isActive: store.isActive, template: store.template } };
    });

    // ---- RESET A STORE'S ADMIN PASSWORD ----
    secured.patch("/stores/:id/password", async (req, reply) => {
      const id = Number(req.params.id);
      const found = await prisma.store.findUnique({ where: { id } });
      if (!found) return reply.code(404).send({ error: "Store not found" });
      const { password } = req.body || {};
      if (!password) return reply.code(400).send({ error: "password required" });
      await prisma.store.update({ where: { id }, data: { adminPasswordHash: hashPassword(password) } });
      return { ok: true };
    });

    // ---- DELETE STORE ----
    secured.delete("/stores/:id", async (req, reply) => {
      const id = Number(req.params.id);
      const found = await prisma.store.findUnique({ where: { id } });
      if (!found) return reply.code(404).send({ error: "Store not found" });
      await prisma.store.delete({ where: { id } });
      delByPrefix("store:");
      return { ok: true };
    });
  });
}
