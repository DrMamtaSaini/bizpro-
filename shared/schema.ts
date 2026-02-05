import { pgTable, text, serial, integer, boolean, timestamp, decimal, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  businessName: text("business_name").notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(), // 'sale' | 'expense'
  amount: integer("amount").notNull(), // Store as cents/lowest unit to avoid float issues, or use decimal? User asked for simple. Integer cents is safer.
  description: text("description").notNull(),
  date: timestamp("date").defaultNow().notNull(),
});

export const dailyClosings = pgTable("daily_closings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  totalSales: integer("total_sales").notNull(),
  totalExpenses: integer("total_expenses").notNull(),
  cashInHand: integer("cash_in_hand").notNull(),
  expectedCash: integer("expected_cash").notNull(),
  discrepancy: integer("discrepancy").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  invoiceNumber: text("invoice_number").notNull(),
  totalAmount: integer("total_amount").notNull(),
  paidAmount: integer("paid_amount").default(0).notNull(),
  status: text("status").notNull(), // 'paid' | 'unpaid' | 'partial'
  dueDate: timestamp("due_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invoiceItems = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id").notNull(),
  description: text("description").notNull(),
  amount: integer("amount").notNull(),
  quantity: integer("quantity").default(1).notNull(),
  inventoryItemId: integer("inventory_item_id"), // Optional: link to inventory
});

export const inventoryItems = pgTable("inventory_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  name: text("name").notNull(),
  sku: text("sku"),
  category: text("category").notNull(),
  costPrice: integer("cost_price").notNull(),
  sellingPrice: integer("selling_price").notNull(),
  quantity: integer("quantity").notNull().default(0),
  lowStockLimit: integer("low_stock_limit").notNull().default(5),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").notNull(),
  type: text("type").notNull(), // "SALE" | "PURCHASE" | "MANUAL"
  quantityChange: integer("quantity_change").notNull(),
  note: text("note"),
  date: timestamp("date").defaultNow().notNull(),
});

// Relations
export const inventoryItemsRelations = relations(inventoryItems, ({ many }) => ({
  movements: many(stockMovements),
}));

export const stockMovementsRelations = relations(stockMovements, ({ one }) => ({
  item: one(inventoryItems, {
    fields: [stockMovements.itemId],
    references: [inventoryItems.id],
  }),
}));

export const insertInventoryItemSchema = createInsertSchema(inventoryItems).omit({ id: true, userId: true, createdAt: true, updatedAt: true });
export const insertStockMovementSchema = createInsertSchema(stockMovements).omit({ id: true, date: true });

export type InventoryItem = typeof inventoryItems.$inferSelect;
export type StockMovement = typeof stockMovements.$inferSelect;
export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  user: one(users, {
    fields: [invoices.userId],
    references: [users.id],
  }),
  items: many(invoiceItems),
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceItems.invoiceId],
    references: [invoices.id],
  }),
}));

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true, userId: true, date: true });
export const insertDailyClosingSchema = createInsertSchema(dailyClosings).omit({ id: true, userId: true, createdAt: true });
export const insertInvoiceSchema = createInsertSchema(invoices, {
  dueDate: z.coerce.date()
}).omit({ id: true, userId: true, invoiceNumber: true, paidAmount: true, createdAt: true });
export const insertInvoiceItemSchema = createInsertSchema(invoiceItems).omit({ id: true, invoiceId: true });
export const insertInventoryItemSchema = createInsertSchema(inventoryItems).omit({ id: true, userId: true, createdAt: true, updatedAt: true });
export const insertStockMovementSchema = createInsertSchema(stockMovements).omit({ id: true, date: true });

// Combined schema for creating an invoice with items
export const createInvoiceSchema = insertInvoiceSchema.extend({
  items: z.array(insertInvoiceItemSchema),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type DailyClosing = typeof dailyClosings.$inferSelect;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type StockMovement = typeof stockMovements.$inferSelect;
export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;
export type InsertStockMovement = z.infer<typeof insertStockMovementSchema>;
