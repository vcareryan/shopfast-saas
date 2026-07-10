import { prisma } from "./db.js";
import { cached } from "./cache.js";

// Resolve which store (tenant) a request belongs to.
// Priority:
//   1. explicit header/query (handy for dev + admin panel)
//   2. custom domain match on Host header (e.g. hotel.nokkoo.in)
//   3. subdomain of the platform host (e.g. biryanihub.myshop.com)
// Domains we own. A subdomain of any of these = a store slug.
// Anything else is treated as a store's own custom domain.
const PLATFORM_DOMAINS = (process.env.PLATFORM_DOMAINS || "localhost,myshop.com")
  .split(",")
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);

export function resolveTenant(req) {
  const q = req.query?.store;
  if (q) return { by: "slug", value: String(q).toLowerCase() };
  const header = req.headers["x-store-slug"];
  if (header) return { by: "slug", value: String(header).toLowerCase() };

  const host = (req.headers.host || "").split(":")[0].toLowerCase(); // strip port
  if (!host) return null;

  // Is this a subdomain of one of OUR platform domains?
  for (const pd of PLATFORM_DOMAINS) {
    if (host === pd) return null; // bare platform domain, no tenant
    if (host.endsWith("." + pd)) {
      const sub = host.slice(0, -(pd.length + 1)).split(".")[0]; // left-most label
      if (sub && sub !== "www") return { by: "slug", value: sub };
      return null;
    }
  }

  // Not our domain -> the whole host is a store's custom domain.
  return { by: "customDomain", value: host };
}

async function findStore(target) {
  const where = target.by === "customDomain" ? { customDomain: target.value } : { slug: target.value };
  return prisma.store.findUnique({ where });
}

// Fastify preHandler that attaches req.store, cached for 60s.
export async function tenantMiddleware(req, reply) {
  const target = resolveTenant(req);
  if (!target) {
    return reply.code(400).send({ error: "No store specified. Use custom domain, subdomain, or ?store=slug." });
  }
  const cacheKey = `store:${target.by}:${target.value}`;
  const store = await cached(cacheKey, 60, () => findStore(target));
  if (!store || !store.isActive) {
    return reply.code(404).send({ error: `Store '${target.value}' not found.` });
  }
  req.store = store;
}
