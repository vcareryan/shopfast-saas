import { prisma } from "../db.js";
import { delByPrefix } from "../cache.js";
import { adminTenant, authenticate, requireAuth } from "../auth.js";

function slugify(s) {
  return String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Admin API for a store owner. All routes are scoped to one tenant (store).
export default async function adminRoutes(fastify) {
  const auth = requireAuth(fastify);

  // ---- LOGIN (public, but store must be resolved) ----
  fastify.post("/login", { preHandler: adminTenant }, async (req, reply) => {
    const { email, password } = req.body || {};
    if (!email || !password) return reply.code(400).send({ error: "email and password required" });
    const store = await authenticate(req.store.slug, email, password);
    if (!store) return reply.code(401).send({ error: "Invalid credentials" });
    const token = fastify.jwt.sign(
      { storeId: store.id, email: store.adminEmail },
      { expiresIn: "7d" }
    );
    return {
      token,
      store: { slug: store.slug, name: store.name, template: store.template, themeColor: store.themeColor },
    };
  });

  // Everything below requires: resolved tenant + valid JWT for that tenant.
  fastify.register(async (secured) => {
    secured.addHook("preHandler", adminTenant);
    secured.addHook("preHandler", auth);

    // ---- DASHBOARD STATS ----
    secured.get("/stats", async (req) => {
      const storeId = req.store.id;
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const [products, categories, orders, customers, lowStock, todays, monthly, recent] =
        await Promise.all([
          prisma.product.count({ where: { storeId } }),
          prisma.category.count({ where: { storeId } }),
          prisma.order.count({ where: { storeId } }),
          prisma.customer.count({ where: { storeId } }),
          prisma.$queryRaw`SELECT COUNT(*) as c FROM Product WHERE storeId = ${storeId} AND stockQuantity <= lowStockThreshold`,
          prisma.order.aggregate({ where: { storeId, createdAt: { gte: startOfDay } }, _count: true, _sum: { total: true } }),
          prisma.order.aggregate({ where: { storeId, createdAt: { gte: startOfMonth } }, _count: true, _sum: { total: true } }),
          prisma.order.findMany({ where: { storeId }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, customerName: true, total: true, status: true, createdAt: true } }),
        ]);

      return {
        stats: {
          products,
          categories,
          orders,
          customers,
          lowStock: Number(lowStock?.[0]?.c ?? 0),
          todaysOrders: todays._count,
          todaysRevenue: todays._sum.total ?? 0,
          monthlyOrders: monthly._count,
          monthlyRevenue: monthly._sum.total ?? 0,
        },
        recentOrders: recent,
      };
    });

    // ---- CATEGORIES ----
    secured.get("/categories", async (req) => ({
      categories: await prisma.category.findMany({ where: { storeId: req.store.id }, orderBy: { displayOrder: "asc" } }),
    }));
    secured.post("/categories", async (req, reply) => {
      const storeId = req.store.id;
      const { name, imageUrl = "", displayOrder = 0 } = req.body || {};
      if (!name) return reply.code(400).send({ error: "name required" });
      const category = await prisma.category.create({ data: { storeId, name, slug: slugify(name), imageUrl, displayOrder } });
      delByPrefix(`t:${storeId}:`);
      return reply.code(201).send({ category });
    });
    secured.patch("/categories/:id", async (req, reply) => {
      const storeId = req.store.id;
      const id = Number(req.params.id);
      const found = await prisma.category.findFirst({ where: { id, storeId } });
      if (!found) return reply.code(404).send({ error: "Not found" });
      const category = await prisma.category.update({ where: { id }, data: req.body || {} });
      delByPrefix(`t:${storeId}:`);
      return { category };
    });
    secured.delete("/categories/:id", async (req, reply) => {
      const storeId = req.store.id;
      const id = Number(req.params.id);
      const found = await prisma.category.findFirst({ where: { id, storeId } });
      if (!found) return reply.code(404).send({ error: "Not found" });
      await prisma.category.delete({ where: { id } });
      delByPrefix(`t:${storeId}:`);
      return { ok: true };
    });

    // ---- PRODUCTS ----
    secured.get("/products", async (req) => ({
      products: await prisma.product.findMany({ where: { storeId: req.store.id }, orderBy: { createdAt: "desc" } }),
    }));
    secured.post("/products", async (req, reply) => {
      const storeId = req.store.id;
      const b = req.body || {};
      if (!b.name || b.price == null) return reply.code(400).send({ error: "name and price required" });
      const product = await prisma.product.create({
        data: {
          storeId,
          categoryId: b.categoryId ?? null,
          name: b.name,
          slug: slugify(b.name) + "-" + Math.random().toString(36).slice(2, 7),
          description: b.description ?? "",
          shortDescription: b.shortDescription ?? "",
          sku: b.sku ?? "",
          price: Number(b.price),
          discountPrice: b.discountPrice != null && b.discountPrice !== "" ? Number(b.discountPrice) : null,
          stockQuantity: Number(b.stockQuantity ?? 0),
          lowStockThreshold: Number(b.lowStockThreshold ?? 5),
          unit: b.unit ?? "piece",
          imageUrl: b.imageUrl ?? "",
          isFeatured: !!b.isFeatured,
          isPopular: !!b.isPopular,
          isNew: b.isNew ?? true,
        },
      });
      delByPrefix(`t:${storeId}:`);
      return reply.code(201).send({ product });
    });
    secured.patch("/products/:id", async (req, reply) => {
      const storeId = req.store.id;
      const id = Number(req.params.id);
      const existing = await prisma.product.findFirst({ where: { id, storeId } });
      if (!existing) return reply.code(404).send({ error: "Product not found" });
      const b = { ...req.body };
      ["price", "discountPrice", "stockQuantity", "lowStockThreshold", "categoryId"].forEach((k) => {
        if (b[k] === "" ) b[k] = null;
        else if (b[k] != null) b[k] = Number(b[k]);
      });
      const product = await prisma.product.update({ where: { id }, data: b });
      delByPrefix(`t:${storeId}:`);
      return { product };
    });
    secured.delete("/products/:id", async (req, reply) => {
      const storeId = req.store.id;
      const id = Number(req.params.id);
      const existing = await prisma.product.findFirst({ where: { id, storeId } });
      if (!existing) return reply.code(404).send({ error: "Product not found" });
      await prisma.product.delete({ where: { id } });
      delByPrefix(`t:${storeId}:`);
      return { ok: true };
    });

    // ---- INVENTORY (quick stock update) ----
    secured.patch("/inventory/:id", async (req, reply) => {
      const storeId = req.store.id;
      const id = Number(req.params.id);
      const existing = await prisma.product.findFirst({ where: { id, storeId } });
      if (!existing) return reply.code(404).send({ error: "Product not found" });
      const product = await prisma.product.update({
        where: { id },
        data: {
          stockQuantity: Number(req.body?.stockQuantity ?? existing.stockQuantity),
          lowStockThreshold: Number(req.body?.lowStockThreshold ?? existing.lowStockThreshold),
        },
      });
      delByPrefix(`t:${storeId}:`);
      return { product };
    });

    // ---- ORDERS ----
    secured.get("/orders", async (req) => ({
      orders: await prisma.order.findMany({
        where: { storeId: req.store.id },
        orderBy: { createdAt: "desc" },
        include: { items: true },
        take: 200,
      }),
    }));
    secured.patch("/orders/:id", async (req, reply) => {
      const storeId = req.store.id;
      const id = Number(req.params.id);
      const allowed = ["pending", "confirmed", "delivered", "cancelled"];
      const status = req.body?.status;
      if (!allowed.includes(status)) return reply.code(400).send({ error: "invalid status" });
      const found = await prisma.order.findFirst({ where: { id, storeId } });
      if (!found) return reply.code(404).send({ error: "Not found" });
      const order = await prisma.order.update({ where: { id }, data: { status } });
      return { order };
    });

    // ---- CUSTOMERS ----
    secured.get("/customers", async (req) => {
      const customers = await prisma.customer.findMany({
        where: { storeId: req.store.id },
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { orders: true } } },
      });
      return {
        customers: customers.map((c) => ({
          id: c.id, name: c.name, phone: c.phone, email: c.email,
          address: c.address, orderCount: c._count.orders, createdAt: c.createdAt,
        })),
      };
    });

    // ---- BANNERS ----
    secured.get("/banners", async (req) => ({
      banners: await prisma.banner.findMany({ where: { storeId: req.store.id }, orderBy: { displayOrder: "asc" } }),
    }));
    secured.post("/banners", async (req, reply) => {
      const storeId = req.store.id;
      const b = req.body || {};
      const banner = await prisma.banner.create({
        data: { storeId, title: b.title ?? "", imageUrl: b.imageUrl ?? "", link: b.link ?? "", displayOrder: Number(b.displayOrder ?? 0) },
      });
      delByPrefix(`t:${storeId}:`);
      return reply.code(201).send({ banner });
    });
    secured.delete("/banners/:id", async (req, reply) => {
      const storeId = req.store.id;
      const id = Number(req.params.id);
      const found = await prisma.banner.findFirst({ where: { id, storeId } });
      if (!found) return reply.code(404).send({ error: "Not found" });
      await prisma.banner.delete({ where: { id } });
      delByPrefix(`t:${storeId}:`);
      return { ok: true };
    });

    // ---- SETTINGS (store info, template, custom domain) ----
    secured.get("/settings", async (req) => {
      const s = req.store;
      return {
        settings: {
          slug: s.slug, name: s.name, description: s.description, logoUrl: s.logoUrl,
          themeColor: s.themeColor, currency: s.currency, template: s.template,
          whatsappNumber: s.whatsappNumber,
          customDomain: s.customDomain, adminEmail: s.adminEmail,
        },
      };
    });
    secured.patch("/settings", async (req, reply) => {
      const storeId = req.store.id;
      const b = req.body || {};
      const data = {};
      for (const k of ["name", "description", "logoUrl", "themeColor", "currency", "template", "whatsappNumber"]) {
        if (b[k] != null) data[k] = b[k];
      }
      // custom domain: allow set/clear, enforce uniqueness
      if (b.customDomain !== undefined) {
        const domain = b.customDomain ? String(b.customDomain).toLowerCase().trim() : null;
        if (domain) {
          const clash = await prisma.store.findFirst({ where: { customDomain: domain, NOT: { id: storeId } } });
          if (clash) return reply.code(409).send({ error: "That domain is already in use." });
        }
        data.customDomain = domain;
      }
      const store = await prisma.store.update({ where: { id: storeId }, data });
      // invalidate tenant caches
      delByPrefix("store:");
      delByPrefix(`t:${storeId}:`);
      return { settings: { ...data, slug: store.slug, customDomain: store.customDomain } };
    });
  });
}
