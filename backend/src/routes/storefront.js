import { prisma } from "../db.js";
import { cached } from "../cache.js";
import { tenantMiddleware } from "../tenant.js";

// Public storefront API (read-heavy, aggressively cached + CDN-friendly).
export default async function storefrontRoutes(fastify) {
  // All routes here require a resolved tenant.
  fastify.addHook("preHandler", tenantMiddleware);

  const publicCache = { "cache-control": "public, max-age=30, s-maxage=120, stale-while-revalidate=300" };

  // Store info (branding/theme)
  fastify.get("/store", async (req, reply) => {
    const s = req.store;
    reply.headers(publicCache);
    return {
      store: {
        slug: s.slug,
        name: s.name,
        description: s.description,
        logoUrl: s.logoUrl,
        themeColor: s.themeColor,
        currency: s.currency,
        template: s.template,
        whatsappNumber: s.whatsappNumber,
      },
    };
  });

  // Banners
  fastify.get("/banners", async (req, reply) => {
    const storeId = req.store.id;
    const banners = await cached(`t:${storeId}:banners`, 60, () =>
      prisma.banner.findMany({
        where: { storeId, isActive: true },
        orderBy: { displayOrder: "asc" },
        select: { id: true, title: true, imageUrl: true, link: true },
      })
    );
    reply.headers(publicCache);
    return { banners };
  });

  // Categories
  fastify.get("/categories", async (req, reply) => {
    const storeId = req.store.id;
    const categories = await cached(`t:${storeId}:categories`, 60, () =>
      prisma.category.findMany({
        where: { storeId, isActive: true },
        orderBy: { displayOrder: "asc" },
        select: { id: true, name: true, slug: true, imageUrl: true, displayOrder: true },
      })
    );
    reply.headers(publicCache);
    return { categories };
  });

  // Products (optional ?category=slug & ?featured=1 & ?popular=1)
  fastify.get("/products", async (req, reply) => {
    const storeId = req.store.id;
    const { category, featured, popular } = req.query;
    const cacheKey = `t:${storeId}:products:${category || "all"}:${featured || 0}:${popular || 0}`;

    const products = await cached(cacheKey, 45, async () => {
      const where = { storeId, isActive: true };
      if (category) {
        const cat = await prisma.category.findFirst({
          where: { storeId, slug: String(category) },
          select: { id: true },
        });
        where.categoryId = cat ? cat.id : -1;
      }
      if (featured === "1") where.isFeatured = true;
      if (popular === "1") where.isPopular = true;

      return prisma.product.findMany({
        where,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        select: {
          id: true, name: true, slug: true, shortDescription: true,
          price: true, discountPrice: true, unit: true, imageUrl: true,
          stockQuantity: true, isFeatured: true, isPopular: true, isNew: true,
          categoryId: true,
        },
      });
    });

    reply.headers(publicCache);
    return { products };
  });

  // Single product by slug
  fastify.get("/products/:slug", async (req, reply) => {
    const storeId = req.store.id;
    const { slug } = req.params;
    const product = await cached(`t:${storeId}:product:${slug}`, 60, () =>
      prisma.product.findFirst({
        where: { storeId, slug, isActive: true },
      })
    );
    if (!product) return reply.code(404).send({ error: "Product not found" });
    reply.headers(publicCache);
    return { product };
  });
}
