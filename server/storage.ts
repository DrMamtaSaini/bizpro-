import { db } from "./db";
import {
  users, transactions, invoices, invoiceItems, dailyClosings,
  type User, type InsertUser, type Transaction, type InsertTransaction,
  type Invoice, type InvoiceItem, type DailyClosing, type InsertDailyClosing,
  type InsertTransaction as InsertTransactionType,
  createInvoiceSchema
} from "@shared/schema";
import { eq, and, sql, desc, gte, lte } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import { z } from "zod";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // Auth
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Transactions
  getTransactions(userId: number, startDate?: string, endDate?: string): Promise<Transaction[]>;
  createTransaction(userId: number, transaction: InsertTransaction): Promise<Transaction>;

  // Invoices
  getInvoices(userId: number): Promise<(Invoice & { items: InvoiceItem[] })[]>;
  getInvoice(id: number): Promise<(Invoice & { items: InvoiceItem[] }) | undefined>;
  createInvoice(userId: number, invoice: z.infer<typeof createInvoiceSchema>): Promise<Invoice & { items: InvoiceItem[] }>;
  updateInvoiceStatus(id: number, status: string): Promise<Invoice | undefined>;

  // Daily Closings
  getDailyClosings(userId: number): Promise<DailyClosing[]>;
  createDailyClosing(userId: number, closing: InsertDailyClosing): Promise<DailyClosing>;

  // Stats
  getStats(userId: number): Promise<{
    todaySales: number;
    todayExpenses: number;
    todayProfit: number;
    pendingPayments: number;
  }>;

  // Inventory
  getInventory(userId: number): Promise<InventoryItem[]>;
  getInventoryItem(id: number): Promise<InventoryItem | undefined>;
  createInventoryItem(userId: number, item: any): Promise<InventoryItem>;
  updateInventoryItem(id: number, item: any): Promise<InventoryItem | undefined>;
  deleteInventoryItem(id: number): Promise<void>;
  updateStock(itemId: number, quantityChange: number, type: string, note?: string): Promise<void>;
  getLowStockItems(userId: number): Promise<InventoryItem[]>;

  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
  }

  // Auth
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Transactions
  async getTransactions(userId: number, startDate?: string, endDate?: string): Promise<Transaction[]> {
    const conditions = [eq(transactions.userId, userId)];
    
    if (startDate) {
      conditions.push(gte(transactions.date, new Date(startDate)));
    }
    if (endDate) {
      // End of the day
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      conditions.push(lte(transactions.date, end));
    }

    return await db.select()
      .from(transactions)
      .where(and(...conditions))
      .orderBy(desc(transactions.date));
  }

  async createTransaction(userId: number, transaction: InsertTransaction): Promise<Transaction> {
    const [txn] = await db.insert(transactions).values({ ...transaction, userId }).returning();
    
    // Auto-stock deduction if inventoryItemId is present in metadata/description or if we match by description
    // For now, let's look for inventoryItemId in the request if we were to extend it.
    // The requirement says "Automatically find matching item".
    // We'll implement a simple name matching for now or expect ID if passed.
    const items = await this.getInventory(userId);
    const matchingItem = items.find(i => transaction.description.toLowerCase().includes(i.name.toLowerCase()));
    if (matchingItem && transaction.type === 'sale') {
      await this.updateStock(matchingItem.id, -1, 'SALE', `Auto-deduct from sale: ${transaction.description}`);
    }

    return txn;
  }

  // Invoices
  async getInvoices(userId: number): Promise<(Invoice & { items: InvoiceItem[] })[]> {
    const rows = await db.select().from(invoices).where(eq(invoices.userId, userId)).orderBy(desc(invoices.createdAt));
    
    const results = [];
    for (const invoice of rows) {
      const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoice.id));
      results.push({ ...invoice, items });
    }
    return results;
  }

  async getInvoice(id: number): Promise<(Invoice & { items: InvoiceItem[] }) | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    if (!invoice) return undefined;
    
    const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
    return { ...invoice, items };
  }

  async createInvoice(userId: number, invoiceData: z.infer<typeof createInvoiceSchema>): Promise<Invoice & { items: InvoiceItem[] }> {
    const { items, ...invoiceFields } = invoiceData;
    
    // Generate simple invoice number if not provided (could use a sequence or date)
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
    
    const [invoice] = await db.insert(invoices).values({
      ...invoiceFields,
      userId,
      invoiceNumber,
      paidAmount: invoiceFields.status === 'paid' ? invoiceFields.totalAmount : 0,
    }).returning();

    const createdItems = [];
    for (const item of items) {
      const [createdItem] = await db.insert(invoiceItems).values({
        ...item,
        invoiceId: invoice.id,
      }).returning();
      createdItems.push(createdItem);

      // Auto-stock deduction for invoice items
      if (item.inventoryItemId) {
        await this.updateStock(item.inventoryItemId, -item.quantity, 'SALE', `Invoice ${invoice.invoiceNumber}`);
      } else {
        // Fallback to name matching
        const invItems = await this.getInventory(userId);
        const matchingItem = invItems.find(i => item.description.toLowerCase().includes(i.name.toLowerCase()));
        if (matchingItem) {
          await this.updateStock(matchingItem.id, -item.quantity, 'SALE', `Invoice ${invoice.invoiceNumber} (Auto-match)`);
        }
      }
    }

    // If paid, also create a sales transaction automatically?
    // User requirement: "Invoice + Payment Module... mark paid/unpaid".
    // If created as paid, we should probably record it as a sale transaction for the day.
    // However, the "Add Sale" button is separate. Let's keep them separate to avoid double counting if user does both.
    // Or we can add logic later. For now, strict separation.

    return { ...invoice, items: createdItems };
  }

  async updateInvoiceStatus(id: number, status: string): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    if (!invoice) return undefined;

    const [updated] = await db.update(invoices)
      .set({ 
        status, 
        paidAmount: status === 'paid' ? invoice.totalAmount : (status === 'unpaid' ? 0 : invoice.paidAmount) 
      })
      .where(eq(invoices.id, id))
      .returning();
      
    return updated;
  }

  // Daily Closings
  async getDailyClosings(userId: number): Promise<DailyClosing[]> {
    return await db.select()
      .from(dailyClosings)
      .where(eq(dailyClosings.userId, userId))
      .orderBy(desc(dailyClosings.date));
  }

  async createDailyClosing(userId: number, closing: InsertDailyClosing): Promise<DailyClosing> {
    const [record] = await db.insert(dailyClosings).values({ ...closing, userId }).returning();
    return record;
  }

  // Stats
  async getStats(userId: number): Promise<{
    todaySales: number;
    todayExpenses: number;
    todayProfit: number;
    pendingPayments: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Today's transactions
    const todayTxns = await db.select()
      .from(transactions)
      .where(and(
        eq(transactions.userId, userId),
        gte(transactions.date, today)
      ));

    let todaySales = 0;
    let todayExpenses = 0;

    for (const txn of todayTxns) {
      if (txn.type === 'sale') todaySales += txn.amount;
      if (txn.type === 'expense') todayExpenses += txn.amount;
    }

    // Pending Payments (Unpaid Invoices)
    const unpaidInvoices = await db.select()
      .from(invoices)
      .where(and(
        eq(invoices.userId, userId),
        eq(invoices.status, 'unpaid')
      ));
    
    // Also partial
    const partialInvoices = await db.select()
      .from(invoices)
      .where(and(
        eq(invoices.userId, userId),
        eq(invoices.status, 'partial')
      ));

    let pendingPayments = 0;
    for (const inv of unpaidInvoices) {
      pendingPayments += inv.totalAmount; // Assuming 0 paid
    }
    for (const inv of partialInvoices) {
      pendingPayments += (inv.totalAmount - inv.paidAmount);
    }

    return {
      todaySales,
      todayExpenses,
      todayProfit: todaySales - todayExpenses,
      pendingPayments,
    };
  }

  // Inventory Implementation
  async getInventory(userId: number): Promise<InventoryItem[]> {
    return await db.select().from(inventoryItems).where(eq(inventoryItems.userId, userId));
  }

  async getInventoryItem(id: number): Promise<InventoryItem | undefined> {
    const [item] = await db.select().from(inventoryItems).where(eq(inventoryItems.id, id));
    return item;
  }

  async createInventoryItem(userId: number, item: any): Promise<InventoryItem> {
    const [newItem] = await db.insert(inventoryItems).values({ ...item, userId }).returning();
    return newItem;
  }

  async updateInventoryItem(id: number, item: any): Promise<InventoryItem | undefined> {
    const [updated] = await db.update(inventoryItems).set(item).where(eq(inventoryItems.id, id)).returning();
    return updated;
  }

  async deleteInventoryItem(id: number): Promise<void> {
    await db.delete(inventoryItems).where(eq(inventoryItems.id, id));
  }

  async updateStock(itemId: number, quantityChange: number, type: string, note?: string): Promise<void> {
    const [item] = await db.select().from(inventoryItems).where(eq(inventoryItems.id, itemId));
    if (!item) return;

    await db.update(inventoryItems)
      .set({ quantity: item.quantity + quantityChange })
      .where(eq(inventoryItems.id, itemId));

    await db.insert(stockMovements).values({
      itemId,
      type,
      quantityChange,
      note,
    });
  }

  async getLowStockItems(userId: number): Promise<InventoryItem[]> {
    return await db.select()
      .from(inventoryItems)
      .where(and(
        eq(inventoryItems.userId, userId),
        sql`${inventoryItems.quantity} <= ${inventoryItems.lowStockLimit}`
      ));
  }
}

export const storage = new DatabaseStorage();
