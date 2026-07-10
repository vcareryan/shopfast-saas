import { prisma } from "../db.js";
import { tenantMiddleware } from "../tenant.js";

// Order creation (checkout). Writes are never cached.
export default async function orderRoutes(fastify) {
  fastify.addHook("preHandler", tenantMiddleware);

  const bodySchema = {
    body: {
      type: "object",
      required: ["customerName", "customerPhone", "items"],
      properties: {
        customerName: { type: "string", minLength: 1 },
        customerPhone: { type: "string", minLength: 4 },
        address: { type: "string" },
        items: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            required: ["productId", "quantity"],
            properties: {
              productId: { type: "integer" },
              quantity: { type: "integer", minimum: 1 },
            },
          },
        },
      },
    },
  };

  fastify.post("/orders", { schema: bodySchema }, async (req, reply) => {
    const storeId = req.store.id;
    const { customerName, customerPhone, address = "", items } = req.body;

    // Load real prices server-side (never trust client prices).
    const ids = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { storeId, id: { in: ids }, isActive: true },
      select: { id: true, name: true, price: true, discountPrice: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));

    let total = 0;
    const orderItems = [];
    for (const line of items) {
      const p = byId.get(line.productId);
      if (!p) return reply.code(400).send({ error: `Invalid product ${line.productId}` });
      const unitPrice = p.discountPrice ?? p.price;
      total += unitPrice * line.quantity;
      orderItems.push({ productId: p.id, name: p.name, price: unitPrice, quantity: line.quantity });
    }

    // upsert the customer for this store (unique by storeId+phone)
    const customer = await prisma.customer.upsert({
      where: { storeId_phone: { storeId, phone: customerPhone } },
      update: { name: customerName, address: address || undefined },
      create: { storeId, name: customerName, phone: customerPhone, address },
    });

    const order = await prisma.order.create({
      data: {
        storeId,
        customerId: customer.id,
        customerName,
        customerPhone,
        address,
        total,
        items: { create: orderItems },
      },
      include: { items: true },
    });

    return reply.code(201).send({ order });
  });
}
