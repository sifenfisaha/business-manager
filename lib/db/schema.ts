import { relations } from "drizzle-orm";
import {
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Column helpers.
 *
 * We store money and quantities as SQL `numeric` (fixed precision) so we never
 * hit floating-point rounding errors on currency. `mode: "number"` makes Drizzle
 * hand us plain JS numbers, which are safe at small-business scale.
 *
 *  - money  → amounts shown to the user (2 decimals, e.g. Br 1,250.00)
 *  - qty    → physical quantities (3 decimals, e.g. 2.500 kg)
 *  - cost   → per-unit costs (4 decimals, so weighted-average costing stays precise)
 */
const money = () => numeric({ precision: 14, scale: 2, mode: "number" });
const qty = () => numeric({ precision: 14, scale: 3, mode: "number" });
const cost = () => numeric({ precision: 14, scale: 4, mode: "number" });

const createdAt = () =>
  timestamp({ withTimezone: true }).notNull().defaultNow();

// ---------------------------------------------------------------------------
// Auth: users & sessions
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text().notNull(),
  // "owner" can manage staff and see everything; "staff" runs day-to-day ops.
  role: text().notNull().default("staff"),
  createdAt: createdAt(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text().primaryKey(), // opaque random token stored in an httpOnly cookie
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Suppliers
// ---------------------------------------------------------------------------

export const suppliers = pgTable("suppliers", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  phone: text(),
  email: text(),
  address: text(),
  notes: text(),
  createdAt: createdAt(),
});

// ---------------------------------------------------------------------------
// Raw materials (things you buy)
// ---------------------------------------------------------------------------

export const materials = pgTable("materials", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  sku: text(),
  unit: text().notNull(), // kg, g, m, pcs, L, ml, ...
  // Live inventory, maintained by purchases (in) and production (out).
  stockQty: qty().notNull().default(0),
  // Weighted-average cost per unit — the accurate cost used when consuming.
  avgCost: cost().notNull().default(0),
  // Alert threshold for the low-stock widget.
  reorderLevel: qty().notNull().default(0),
  notes: text(),
  createdAt: createdAt(),
});

// ---------------------------------------------------------------------------
// Products (finished goods you make and sell)
// ---------------------------------------------------------------------------

export const products = pgTable("products", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  sku: text(),
  unit: text().notNull().default("pcs"),
  // Default selling price (can be overridden per sale line).
  sellingPrice: money().notNull().default(0),
  // Finished-goods inventory, maintained by production (in) and sales (out).
  stockQty: qty().notNull().default(0),
  // Weighted-average cost of finished units — the basis for COGS on a sale.
  avgCost: cost().notNull().default(0),
  notes: text(),
  createdAt: createdAt(),
});

// Recipe / Bill of Materials: how much of each material makes ONE product unit.
export const recipeItems = pgTable(
  "recipe_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    materialId: uuid()
      .notNull()
      .references(() => materials.id, { onDelete: "restrict" }),
    qtyPerUnit: cost().notNull(), // material quantity per one finished unit
  },
  (t) => [unique("recipe_items_product_material_uq").on(t.productId, t.materialId)],
);

// ---------------------------------------------------------------------------
// Purchases (raw materials in)
// ---------------------------------------------------------------------------

export const purchases = pgTable("purchases", {
  id: uuid().primaryKey().defaultRandom(),
  supplierId: uuid().references(() => suppliers.id, { onDelete: "set null" }),
  reference: text(), // invoice / receipt number
  purchasedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  totalCost: money().notNull().default(0),
  notes: text(),
  createdBy: uuid().references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const purchaseItems = pgTable("purchase_items", {
  id: uuid().primaryKey().defaultRandom(),
  purchaseId: uuid()
    .notNull()
    .references(() => purchases.id, { onDelete: "cascade" }),
  materialId: uuid()
    .notNull()
    .references(() => materials.id, { onDelete: "restrict" }),
  qty: qty().notNull(),
  unitCost: cost().notNull(),
  lineTotal: money().notNull(),
});

// ---------------------------------------------------------------------------
// Production (materials out, finished goods in)
// ---------------------------------------------------------------------------

export const productions = pgTable("productions", {
  id: uuid().primaryKey().defaultRandom(),
  productId: uuid()
    .notNull()
    .references(() => products.id, { onDelete: "restrict" }),
  qtyProduced: qty().notNull(),
  materialCost: money().notNull(), // sum of consumed materials at their real cost
  laborCost: money().notNull().default(0),
  overheadCost: money().notNull().default(0),
  totalCost: money().notNull(), // material + labor + overhead
  unitCost: cost().notNull(), // totalCost / qtyProduced
  producedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  notes: text(),
  createdBy: uuid().references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const productionConsumption = pgTable("production_consumption", {
  id: uuid().primaryKey().defaultRandom(),
  productionId: uuid()
    .notNull()
    .references(() => productions.id, { onDelete: "cascade" }),
  materialId: uuid()
    .notNull()
    .references(() => materials.id, { onDelete: "restrict" }),
  qty: qty().notNull(),
  unitCost: cost().notNull(), // snapshot of material avg cost at consumption time
  lineTotal: money().notNull(),
});

// ---------------------------------------------------------------------------
// Sales (finished goods out, revenue + profit in)
// ---------------------------------------------------------------------------

export const sales = pgTable("sales", {
  id: uuid().primaryKey().defaultRandom(),
  customerName: text(),
  soldAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  totalRevenue: money().notNull(),
  totalCogs: money().notNull(), // cost of goods sold
  profit: money().notNull(), // totalRevenue - totalCogs (gross profit)
  notes: text(),
  createdBy: uuid().references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const saleItems = pgTable("sale_items", {
  id: uuid().primaryKey().defaultRandom(),
  saleId: uuid()
    .notNull()
    .references(() => sales.id, { onDelete: "cascade" }),
  productId: uuid()
    .notNull()
    .references(() => products.id, { onDelete: "restrict" }),
  qty: qty().notNull(),
  unitPrice: money().notNull(),
  lineRevenue: money().notNull(),
  unitCost: cost().notNull(), // snapshot of product avg cost at sale time
  lineCogs: money().notNull(),
});

// ---------------------------------------------------------------------------
// Operating expenses (not tied to a specific product — rent, utilities, etc.)
// ---------------------------------------------------------------------------

export const expenses = pgTable("expenses", {
  id: uuid().primaryKey().defaultRandom(),
  category: text().notNull(), // rent, utilities, salary, transport, marketing, other
  amount: money().notNull(),
  spentAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  notes: text(),
  createdBy: uuid().references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

// ---------------------------------------------------------------------------
// Relations (for Drizzle's relational query API)
// ---------------------------------------------------------------------------

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  purchases: many(purchases),
}));

export const materialsRelations = relations(materials, ({ many }) => ({
  recipeItems: many(recipeItems),
  purchaseItems: many(purchaseItems),
  consumption: many(productionConsumption),
}));

export const productsRelations = relations(products, ({ many }) => ({
  recipeItems: many(recipeItems),
  productions: many(productions),
  saleItems: many(saleItems),
}));

export const recipeItemsRelations = relations(recipeItems, ({ one }) => ({
  product: one(products, {
    fields: [recipeItems.productId],
    references: [products.id],
  }),
  material: one(materials, {
    fields: [recipeItems.materialId],
    references: [materials.id],
  }),
}));

export const purchasesRelations = relations(purchases, ({ one, many }) => ({
  supplier: one(suppliers, {
    fields: [purchases.supplierId],
    references: [suppliers.id],
  }),
  createdByUser: one(users, {
    fields: [purchases.createdBy],
    references: [users.id],
  }),
  items: many(purchaseItems),
}));

export const purchaseItemsRelations = relations(purchaseItems, ({ one }) => ({
  purchase: one(purchases, {
    fields: [purchaseItems.purchaseId],
    references: [purchases.id],
  }),
  material: one(materials, {
    fields: [purchaseItems.materialId],
    references: [materials.id],
  }),
}));

export const productionsRelations = relations(productions, ({ one, many }) => ({
  product: one(products, {
    fields: [productions.productId],
    references: [products.id],
  }),
  createdByUser: one(users, {
    fields: [productions.createdBy],
    references: [users.id],
  }),
  consumption: many(productionConsumption),
}));

export const productionConsumptionRelations = relations(
  productionConsumption,
  ({ one }) => ({
    production: one(productions, {
      fields: [productionConsumption.productionId],
      references: [productions.id],
    }),
    material: one(materials, {
      fields: [productionConsumption.materialId],
      references: [materials.id],
    }),
  }),
);

export const salesRelations = relations(sales, ({ one, many }) => ({
  createdByUser: one(users, {
    fields: [sales.createdBy],
    references: [users.id],
  }),
  items: many(saleItems),
}));

export const saleItemsRelations = relations(saleItems, ({ one }) => ({
  sale: one(sales, { fields: [saleItems.saleId], references: [sales.id] }),
  product: one(products, {
    fields: [saleItems.productId],
    references: [products.id],
  }),
}));

export const expensesRelations = relations(expenses, ({ one }) => ({
  createdByUser: one(users, {
    fields: [expenses.createdBy],
    references: [users.id],
  }),
}));

// Convenience types
export type User = typeof users.$inferSelect;
export type Material = typeof materials.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
export type Purchase = typeof purchases.$inferSelect;
export type Production = typeof productions.$inferSelect;
export type Sale = typeof sales.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type RecipeItem = typeof recipeItems.$inferSelect;
export type UserRole = "owner" | "staff";
