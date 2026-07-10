import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/password.js";

const prisma = new PrismaClient();

function slugify(s) {
  return String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function main() {
  console.log("🌱 Seeding ShopFast...");

  // Clean slate
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.store.deleteMany();

  // --- Sample tenant: a restaurant (inspired by hotel.nokkoo.in) ---
  const store = await prisma.store.create({
    data: {
      slug: "biryanihub",
      customDomain: "hotel.biryanihub.example", // demo custom domain
      name: "Biryani Hub",
      description: "Authentic biryani, dosa & more — delivered hot.",
      themeColor: "#C2410C",
      currency: "INR",
      template: "hotel",
      whatsappNumber: "919876543210",
      adminEmail: "admin@store.com",
      adminPasswordHash: hashPassword("admin123"),
    },
  });

  const catData = [
    { name: "Chicken Biryani", displayOrder: 1 },
    { name: "Dosa", displayOrder: 2 },
    { name: "Beverages", displayOrder: 3 },
  ];
  const categories = {};
  for (const c of catData) {
    const cat = await prisma.category.create({
      data: { storeId: store.id, name: c.name, slug: slugify(c.name), displayOrder: c.displayOrder },
    });
    categories[c.name] = cat;
  }

  const productData = [
    { cat: "Chicken Biryani", name: "Chicken Biryani (Full)", price: 220, discountPrice: 190, short: "Serves 2, dum-cooked", featured: true, popular: true, stock: 40 },
    { cat: "Chicken Biryani", name: "Chicken Biryani (Half)", price: 130, short: "Single serving", popular: true, stock: 3 },
    { cat: "Dosa", name: "Masala Dosa", price: 90, discountPrice: 60, short: "Crispy dosa with potato masala", popular: true, isNew: true, stock: 99 },
    { cat: "Dosa", name: "Ghee Roast Dosa", price: 110, short: "Extra crispy, loads of ghee", stock: 2 },
    { cat: "Beverages", name: "Sulaimani Tea", price: 20, short: "Spiced black tea", stock: 99 },
    { cat: "Beverages", name: "Fresh Lime Soda", price: 40, short: "Sweet & salted", isNew: true, stock: 99 },
  ];

  const productsByName = {};
  for (const p of productData) {
    const created = await prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: categories[p.cat].id,
        name: p.name,
        slug: slugify(p.name),
        shortDescription: p.short ?? "",
        price: p.price,
        discountPrice: p.discountPrice ?? null,
        stockQuantity: p.stock ?? 50,
        lowStockThreshold: 5,
        unit: "plate",
        isFeatured: !!p.featured,
        isPopular: !!p.popular,
        isNew: !!p.isNew,
      },
    });
    productsByName[p.name] = created;
  }

  // Banners
  await prisma.banner.createMany({
    data: [
      { storeId: store.id, title: "Flat 30% off on Biryani", displayOrder: 1 },
      { storeId: store.id, title: "Free delivery above ₹299", displayOrder: 2 },
    ],
  });

  // Customers + a couple of orders
  const customerData = [
    { name: "Anish K N", phone: "9876500001", email: "anish@example.com" },
    { name: "Rahul", phone: "9876500002" },
    { name: "Fathima", phone: "9876500003" },
  ];
  const customers = [];
  for (const c of customerData) {
    customers.push(await prisma.customer.create({ data: { storeId: store.id, ...c } }));
  }

  // Two orders today
  await prisma.order.create({
    data: {
      storeId: store.id,
      customerId: customers[0].id,
      customerName: customers[0].name,
      customerPhone: customers[0].phone,
      address: "MG Road, Kochi",
      total: 262,
      items: {
        create: [
          { productId: productsByName["Chicken Biryani (Full)"].id, name: "Chicken Biryani (Full)", price: 190, quantity: 1 },
          { productId: productsByName["Ghee Roast Dosa"].id, name: "Ghee Roast Dosa", price: 110, quantity: 1 },
        ],
      },
    },
  });
  await prisma.order.create({
    data: {
      storeId: store.id,
      customerId: customers[1].id,
      customerName: customers[1].name,
      customerPhone: customers[1].phone,
      total: 180,
      items: {
        create: [
          { productId: productsByName["Masala Dosa"].id, name: "Masala Dosa", price: 60, quantity: 3 },
        ],
      },
    },
  });

  // --- More demo stores to showcase all 5 layout templates ---
  async function quickStore({ slug, name, description, themeColor, template, whatsappNumber, cats, products }) {
    const s = await prisma.store.create({
      data: {
        slug, name, description, themeColor, template, currency: "INR",
        whatsappNumber: whatsappNumber || "919000000000",
        adminEmail: `admin@${slug}.com`,
        adminPasswordHash: hashPassword("admin123"),
      },
    });
    const catMap = {};
    let order = 1;
    for (const c of cats) {
      catMap[c] = await prisma.category.create({
        data: { storeId: s.id, name: c, slug: slugify(c), displayOrder: order++ },
      });
    }
    for (const p of products) {
      await prisma.product.create({
        data: {
          storeId: s.id,
          categoryId: catMap[p.cat].id,
          name: p.name,
          slug: slugify(p.name),
          shortDescription: p.short ?? "",
          price: p.price,
          discountPrice: p.discountPrice ?? null,
          stockQuantity: p.stock ?? 50,
          unit: p.unit ?? "piece",
          isPopular: !!p.popular,
          isNew: !!p.isNew,
        },
      });
    }
    return s;
  }

  await quickStore({
    slug: "freshmart", name: "FreshMart Grocery", description: "Daily groceries at your door.",
    themeColor: "#15803D", template: "grocery",
    cats: ["Vegetables", "Fruits", "Dairy"],
    products: [
      { cat: "Vegetables", name: "Tomato 1kg", price: 30, popular: true, unit: "kg", stock: 120 },
      { cat: "Vegetables", name: "Onion 1kg", price: 40, unit: "kg", stock: 90 },
      { cat: "Fruits", name: "Banana 1 dozen", price: 60, popular: true, unit: "dozen", stock: 50 },
      { cat: "Dairy", name: "Milk 1L", price: 28, unit: "litre", isNew: true, stock: 200 },
    ],
  });

  await quickStore({
    slug: "seafresh", name: "SeaFresh Fish Market", description: "Fresh catch delivered daily.",
    themeColor: "#0E7490", template: "fish",
    cats: ["Fish", "Prawns", "Crab"],
    products: [
      { cat: "Fish", name: "Seer Fish (Neymeen) 1kg", price: 900, discountPrice: 820, popular: true, unit: "kg", stock: 15 },
      { cat: "Fish", name: "Sardine (Mathi) 1kg", price: 180, unit: "kg", stock: 40 },
      { cat: "Prawns", name: "Tiger Prawns 1kg", price: 650, popular: true, unit: "kg", stock: 20 },
      { cat: "Crab", name: "Mud Crab 1kg", price: 750, unit: "kg", isNew: true, stock: 8 },
    ],
  });

  await quickStore({
    slug: "vastra", name: "Vastra Textiles", description: "Handpicked fashion & fabrics.",
    themeColor: "#7C3AED", template: "textiles",
    cats: ["Sarees", "Shirts", "Kids"],
    products: [
      { cat: "Sarees", name: "Kanchipuram Silk Saree", price: 4500, discountPrice: 3999, popular: true, unit: "piece", stock: 12 },
      { cat: "Shirts", name: "Cotton Formal Shirt", price: 899, unit: "piece", stock: 60 },
      { cat: "Kids", name: "Kids Party Frock", price: 1200, unit: "piece", isNew: true, stock: 25 },
    ],
  });

  await quickStore({
    slug: "generalstore", name: "The General Store", description: "A bit of everything.",
    themeColor: "#1C1C1C", template: "general",
    cats: ["Essentials", "Gadgets"],
    products: [
      { cat: "Essentials", name: "Notebook Pack", price: 120, popular: true, stock: 100 },
      { cat: "Gadgets", name: "USB-C Cable", price: 199, isNew: true, stock: 80 },
    ],
  });

  console.log("✅ Done. All 5 templates seeded.");
  console.log("   hotel     -> ?store=biryanihub   (admin@store.com / admin123)");
  console.log("   grocery   -> ?store=freshmart     (admin@freshmart.com / admin123)");
  console.log("   fish      -> ?store=seafresh      (admin@seafresh.com / admin123)");
  console.log("   textiles  -> ?store=vastra        (admin@vastra.com / admin123)");
  console.log("   general   -> ?store=generalstore  (admin@generalstore.com / admin123)");
  console.log("   Storefront :5173  ·  Admin :5174");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
