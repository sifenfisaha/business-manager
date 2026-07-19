/**
 * Seeds a demo leather-goods business so the dashboard has real data.
 * Run with: pnpm db:seed
 *
 * NOTE: this replicates the same costing logic as the app's server actions
 * (weighted-average cost, recipe-based production, COGS on sale).
 */
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { round2, round3, round4, weightedAverageCost } from "../money";
import * as schema from "./schema";

process.loadEnvFile?.(".env");

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set. See .env.example.");
}

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema, casing: "snake_case" });

// A date `monthsBack` months before now, on the given day.
function monthDay(monthsBack: number, day = 12): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() - monthsBack, day);
}

async function main() {
  console.log("Clearing existing data…");
  await client`
    TRUNCATE users, sessions, suppliers, materials, products, recipe_items,
      purchases, purchase_items, productions, production_consumption,
      sales, sale_items, expenses
    RESTART IDENTITY CASCADE;
  `;

  // --- Owner account ---------------------------------------------------------
  const ownerEmail = "owner@example.com";
  const ownerPassword = "demo1234";
  const [owner] = await db
    .insert(schema.users)
    .values({
      name: "Demo Owner",
      email: ownerEmail,
      passwordHash: await bcrypt.hash(ownerPassword, 10),
      role: "owner",
    })
    .returning();

  // --- Suppliers -------------------------------------------------------------
  const [leatherSupplier, hardwareSupplier] = await db
    .insert(schema.suppliers)
    .values([
      {
        name: "Addis Leather Supply",
        phone: "+251 911 223344",
        email: "sales@addisleather.et",
        address: "Bole, Addis Ababa",
      },
      {
        name: "Merkato Hardware",
        phone: "+251 912 556677",
        address: "Merkato, Addis Ababa",
      },
    ])
    .returning();

  // --- Materials -------------------------------------------------------------
  const [leather, lining, buckle, zipper, thread] = await db
    .insert(schema.materials)
    .values([
      { name: "Vegetable-tanned leather", unit: "m", reorderLevel: 8 },
      { name: "Cotton lining fabric", unit: "m", reorderLevel: 10 },
      { name: "Metal buckle", unit: "pcs", reorderLevel: 25 },
      { name: "Brass zipper", unit: "pcs", reorderLevel: 20 },
      { name: "Waxed thread", unit: "roll", reorderLevel: 4 },
    ])
    .returning();

  // Helper: record a purchase that stocks up a single material.
  async function purchase(
    supplierId: string,
    material: typeof leather,
    qty: number,
    unitCost: number,
    monthsBack: number,
  ) {
    const q = round3(qty);
    const uc = round4(unitCost);
    const lineTotal = round2(q * uc);
    const [p] = await db
      .insert(schema.purchases)
      .values({
        supplierId,
        purchasedAt: monthDay(monthsBack, 3),
        totalCost: lineTotal,
        reference: `INV-${1000 + Math.floor(monthsBack * 7 + qty)}`,
        createdBy: owner.id,
      })
      .returning();
    await db.insert(schema.purchaseItems).values({
      purchaseId: p.id,
      materialId: material.id,
      qty: q,
      unitCost: uc,
      lineTotal,
    });
    const newAvg = weightedAverageCost(material.stockQty, material.avgCost, q, uc);
    material.stockQty = round3(material.stockQty + q);
    material.avgCost = newAvg;
    await db
      .update(schema.materials)
      .set({ stockQty: material.stockQty, avgCost: material.avgCost })
      .where(eq(schema.materials.id, material.id));
  }

  console.log("Recording purchases…");
  await purchase(leatherSupplier.id, leather, 60, 220, 5);
  await purchase(leatherSupplier.id, lining, 70, 60, 5);
  await purchase(hardwareSupplier.id, buckle, 200, 15, 5);
  await purchase(hardwareSupplier.id, zipper, 120, 8, 4);
  await purchase(leatherSupplier.id, thread, 25, 45, 4);
  // A later top-up at a higher price — proves weighted-average costing.
  await purchase(leatherSupplier.id, leather, 30, 245, 2);

  // --- Products + recipes ----------------------------------------------------
  type Rec = { material: typeof leather; qtyPerUnit: number };
  async function createProduct(
    name: string,
    unit: string,
    sellingPrice: number,
    recipe: Rec[],
  ) {
    const [prod] = await db
      .insert(schema.products)
      .values({ name, unit, sellingPrice: round2(sellingPrice) })
      .returning();
    await db.insert(schema.recipeItems).values(
      recipe.map((r) => ({
        productId: prod.id,
        materialId: r.material.id,
        qtyPerUnit: round4(r.qtyPerUnit),
      })),
    );
    return { prod, recipe };
  }

  console.log("Creating products & recipes…");
  const tote = await createProduct("Leather tote bag", "pcs", 1800, [
    { material: leather, qtyPerUnit: 1.2 },
    { material: lining, qtyPerUnit: 0.8 },
    { material: zipper, qtyPerUnit: 1 },
    { material: thread, qtyPerUnit: 0.1 },
  ]);
  const wallet = await createProduct("Card wallet", "pcs", 650, [
    { material: leather, qtyPerUnit: 0.3 },
    { material: thread, qtyPerUnit: 0.05 },
  ]);
  const belt = await createProduct("Leather belt", "pcs", 900, [
    { material: leather, qtyPerUnit: 0.5 },
    { material: buckle, qtyPerUnit: 1 },
    { material: thread, qtyPerUnit: 0.05 },
  ]);

  // Helper: record a production run using current material costs.
  async function produce(
    p: Awaited<ReturnType<typeof createProduct>>,
    qtyProduced: number,
    labor: number,
    overhead: number,
    monthsBack: number,
  ) {
    const qty = round3(qtyProduced);
    let materialCost = 0;
    const consumption = [];
    for (const r of p.recipe) {
      const needed = round3(r.qtyPerUnit * qty);
      const lineTotal = round2(needed * r.material.avgCost);
      materialCost += lineTotal;
      consumption.push({ material: r.material, needed, unitCost: r.material.avgCost, lineTotal });
    }
    materialCost = round2(materialCost);
    const totalCost = round2(materialCost + labor + overhead);
    const unitCost = round4(totalCost / qty);

    const [run] = await db
      .insert(schema.productions)
      .values({
        productId: p.prod.id,
        qtyProduced: qty,
        materialCost,
        laborCost: round2(labor),
        overheadCost: round2(overhead),
        totalCost,
        unitCost,
        producedAt: monthDay(monthsBack, 8),
        createdBy: owner.id,
      })
      .returning();

    for (const c of consumption) {
      await db.insert(schema.productionConsumption).values({
        productionId: run.id,
        materialId: c.material.id,
        qty: c.needed,
        unitCost: c.unitCost,
        lineTotal: c.lineTotal,
      });
      c.material.stockQty = round3(c.material.stockQty - c.needed);
      await db
        .update(schema.materials)
        .set({ stockQty: c.material.stockQty })
        .where(eq(schema.materials.id, c.material.id));
    }

    const newAvg = weightedAverageCost(
      p.prod.stockQty,
      p.prod.avgCost,
      qty,
      unitCost,
    );
    p.prod.stockQty = round3(p.prod.stockQty + qty);
    p.prod.avgCost = newAvg;
    await db
      .update(schema.products)
      .set({ stockQty: p.prod.stockQty, avgCost: p.prod.avgCost })
      .where(eq(schema.products.id, p.prod.id));
  }

  console.log("Recording production runs…");
  await produce(tote, 20, 4000, 1500, 4);
  await produce(wallet, 50, 2500, 600, 4);
  await produce(belt, 30, 2000, 700, 3);

  // Helper: record a sale (reduces finished stock, computes profit).
  async function sale(
    customerName: string | null,
    monthsBack: number,
    day: number,
    items: { p: Awaited<ReturnType<typeof createProduct>>; qty: number; price?: number }[],
  ) {
    const [s] = await db
      .insert(schema.sales)
      .values({
        customerName,
        soldAt: monthDay(monthsBack, day),
        totalRevenue: 0,
        totalCogs: 0,
        profit: 0,
        createdBy: owner.id,
      })
      .returning();
    let revenue = 0;
    let cogs = 0;
    for (const it of items) {
      const qty = round3(it.qty);
      const unitPrice = round2(it.price ?? it.p.prod.sellingPrice);
      const lineRevenue = round2(qty * unitPrice);
      const unitCost = it.p.prod.avgCost;
      const lineCogs = round2(qty * unitCost);
      revenue += lineRevenue;
      cogs += lineCogs;
      await db.insert(schema.saleItems).values({
        saleId: s.id,
        productId: it.p.prod.id,
        qty,
        unitPrice,
        lineRevenue,
        unitCost,
        lineCogs,
      });
      it.p.prod.stockQty = round3(it.p.prod.stockQty - qty);
      await db
        .update(schema.products)
        .set({ stockQty: it.p.prod.stockQty })
        .where(eq(schema.products.id, it.p.prod.id));
    }
    revenue = round2(revenue);
    cogs = round2(cogs);
    await db
      .update(schema.sales)
      .set({ totalRevenue: revenue, totalCogs: cogs, profit: round2(revenue - cogs) })
      .where(eq(schema.sales.id, s.id));
  }

  console.log("Recording sales…");
  await sale("Selam G.", 3, 15, [{ p: tote, qty: 2 }, { p: wallet, qty: 3 }]);
  await sale(null, 3, 22, [{ p: belt, qty: 2 }]);
  await sale("Dawit M.", 2, 6, [{ p: tote, qty: 3 }, { p: belt, qty: 2 }]);
  await sale("Hanna T.", 2, 18, [{ p: wallet, qty: 6 }]);
  await sale(null, 1, 4, [{ p: tote, qty: 2 }, { p: wallet, qty: 4 }, { p: belt, qty: 3 }]);
  await sale("Bethel Boutique", 1, 20, [{ p: tote, qty: 4, price: 1750 }]);
  await sale("Yonas K.", 0, 5, [{ p: belt, qty: 3 }, { p: wallet, qty: 5 }]);
  await sale(null, 0, 12, [{ p: tote, qty: 2 }]);

  // --- Expenses --------------------------------------------------------------
  console.log("Recording expenses…");
  const expenseRows = [];
  for (let m = 4; m >= 0; m--) {
    expenseRows.push(
      { category: "Rent", amount: 6000, spentAt: monthDay(m, 1), createdBy: owner.id },
      { category: "Utilities", amount: round2(900 + m * 40), spentAt: monthDay(m, 2), createdBy: owner.id },
    );
  }
  expenseRows.push(
    { category: "Marketing", amount: 2500, spentAt: monthDay(1, 10), createdBy: owner.id },
    { category: "Transport", amount: 1200, spentAt: monthDay(0, 8), createdBy: owner.id },
  );
  await db.insert(schema.expenses).values(expenseRows);

  console.log("\n✅ Seed complete!");
  console.log("   Sign in with:");
  console.log(`   Email:    ${ownerEmail}`);
  console.log(`   Password: ${ownerPassword}\n`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.end();
  });
