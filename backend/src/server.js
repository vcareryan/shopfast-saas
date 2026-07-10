import Fastify from "fastify";
import compress from "@fastify/compress";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import path from "node:path";

import { prisma } from "./db.js";
import storefrontRoutes from "./routes/storefront.js";
import orderRoutes from "./routes/orders.js";
import adminRoutes from "./routes/admin.js";
import uploadRoutes from "./routes/upload.js";
import platformRoutes from "./routes/platform.js";

const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR || "uploads");

// Domains we own; a subdomain of any of these is always allowed.
const PLATFORM_DOMAINS = (process.env.PLATFORM_DOMAINS || "localhost,myshop.com")
  .split(",")
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);

function isPlatformHost(host) {
  return PLATFORM_DOMAINS.some((pd) => host === pd || host.endsWith("." + pd));
}

const PORT = Number(process.env.PORT || 4000);
const ORIGINS = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim());

// Fastify: fast JSON serialization + low overhead. ETag/logger on.
const app = Fastify({
  logger: { level: "info" },
  // Weak ETag so conditional GETs (304) work behind a CDN.
  // (Provided by the reply.etag via @fastify — we set it manually per-route where useful.)
});

await app.register(helmet, {
  contentSecurityPolicy: false, // storefront is served separately; API is JSON only
  crossOriginResourcePolicy: { policy: "cross-origin" },
});

await app.register(cors, {
  origin: (origin, cb) => {
    // allow same-origin/no-origin (curl) and any *.localhost subdomain in dev
    if (!origin) return cb(null, true);
    const ok =
      ORIGINS.includes(origin) ||
      /^https?:\/\/[a-z0-9-]+\.localhost(:\d+)?$/i.test(origin);
    cb(null, ok);
  },
  credentials: true,
});

await app.register(compress, { global: true, encodings: ["br", "gzip"] });

await app.register(rateLimit, {
  max: 100,
  timeWindow: "1 minute",
});

await app.register(jwt, {
  secret: process.env.JWT_SECRET || "dev-secret-change-me-in-production",
});

// Multipart for image uploads (5MB cap).
await app.register(multipart, {
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

// Serve uploaded images at /uploads/*
await app.register(fastifyStatic, {
  root: UPLOAD_ROOT,
  prefix: "/uploads/",
  decorateReply: false,
  cacheControl: true,
  maxAge: "7d",
});

// --- Health check (like the one on hotel.nokkoo.in) ---
app.get("/api/health", async () => ({ status: "ok", timestamp: new Date().toISOString() }));

// --- Domain authorization for Caddy on-demand TLS ---
// Caddy calls this before issuing a cert for a host. We only allow our own
// (sub)domains and domains that belong to an active store, so attackers can't
// trick the server into requesting certs for arbitrary hostnames.
app.get("/api/domain-check", async (req, reply) => {
  const host = String(req.query?.domain || "").toLowerCase().trim();
  if (!host) return reply.code(400).send("missing domain");
  if (isPlatformHost(host)) return reply.send("ok");
  const store = await prisma.store.findFirst({
    where: { customDomain: host, isActive: true },
    select: { id: true },
  });
  if (store) return reply.send("ok");
  return reply.code(404).send("unknown domain");
});

// --- Route groups ---
await app.register(storefrontRoutes, { prefix: "/api" });
await app.register(orderRoutes, { prefix: "/api" });
await app.register(adminRoutes, { prefix: "/api/admin" });
await app.register(uploadRoutes, { prefix: "/api/admin" });
await app.register(platformRoutes, { prefix: "/api/platform" });

app.setNotFoundHandler((req, reply) => {
  reply.code(404).send({ error: "Not found", path: req.url });
});

try {
  await app.listen({ port: PORT, host: "0.0.0.0" });
  app.log.info(`⚡ ShopFast API on http://localhost:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
