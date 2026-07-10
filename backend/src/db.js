import { PrismaClient } from "@prisma/client";

// Single shared Prisma instance (connection pooling handled by Prisma).
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "production" ? ["warn", "error"] : ["warn", "error"],
});
