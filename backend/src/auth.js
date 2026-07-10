import { prisma } from "./db.js";
import { cached } from "./cache.js";
import { verifyPassword } from "./password.js";

// Resolve the tenant for an ADMIN request. Unlike the storefront, admin requests
// always carry an explicit store slug (the admin app knows which store it manages).
export async function adminTenant(req, reply) {
  const slug =
    (req.query?.store && String(req.query.store).toLowerCase()) ||
    (req.headers["x-store-slug"] && String(req.headers["x-store-slug"]).toLowerCase());
  if (!slug) return reply.code(400).send({ error: "store slug required" });

  const store = await cached(`store:slug:${slug}`, 60, () =>
    prisma.store.findUnique({ where: { slug } })
  );
  if (!store) return reply.code(404).send({ error: `Store '${slug}' not found` });
  req.store = store;
}

// Verify a store owner's credentials and return the store on success.
export async function authenticate(slug, email, password) {
  const store = await prisma.store.findUnique({ where: { slug } });
  if (!store) return null;
  if (store.adminEmail.toLowerCase() !== String(email).toLowerCase()) return null;
  if (!verifyPassword(password, store.adminPasswordHash)) return null;
  return store;
}

// preHandler that requires a valid JWT whose storeId matches the resolved tenant.
export function requireAuth(fastify) {
  return async function (req, reply) {
    try {
      await req.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Unauthorized" });
    }
    if (!req.store || req.user?.storeId !== req.store.id) {
      return reply.code(403).send({ error: "Token does not match this store" });
    }
  };
}
