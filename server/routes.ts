import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Set up authentication
  setupAuth(app);

  // Seed Data
  const existingUser = await storage.getUserByUsername('demo');
  if (!existingUser) {
    const hashedPassword = await hashPassword('demo123');
    const user = await storage.createUser({
      username: 'demo',
      password: hashedPassword,
      businessName: 'My Awesome Shop',
    });

    // Seed some transactions
    await storage.createTransaction(user.id, {
      type: 'sale',
      amount: 5000, // $50.00
      description: 'Morning Sales',
      date: new Date(Date.now() - 86400000), // Yesterday
    });
    await storage.createTransaction(user.id, {
      type: 'expense',
      amount: 1200, // $12.00
      description: 'Lunch',
      date: new Date(Date.now() - 86400000),
    });
    await storage.createTransaction(user.id, {
      type: 'sale',
      amount: 8500, // $85.00
      description: 'Afternoon Sales',
      date: new Date(), // Today
    });
    
    // Seed an invoice
    await storage.createInvoice(user.id, {
      customerName: 'John Doe',
      customerPhone: '555-0123',
      status: 'unpaid',
      dueDate: new Date(Date.now() + 86400000 * 7),
      totalAmount: 15000,
      items: [
        { description: 'Service A', amount: 10000, quantity: 1 },
        { description: 'Product B', amount: 5000, quantity: 1 },
      ],
    });

    console.log('Database seeded with demo user');
  }

  // Middleware to enforce auth
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) {
      return next();
    }
    res.status(401).json({ message: "Unauthorized" });
  };

  // Transactions
  app.get(api.transactions.list.path, requireAuth, async (req, res) => {
    const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;
    
    const transactions = await storage.getTransactions(req.user.id, startDate, endDate);
    res.json(transactions);
  });

  app.post(api.transactions.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.transactions.create.input.parse(req.body);
      // Ensure date is a valid Date object if passed as string, though Zod handles it if configured.
      // Schema uses timestamp(), Zod usually expects Date. Input might be string.
      // Drizzle-zod creates schemas that expect Date objects for timestamp fields.
      // We might need to coerce date strings.
      
      const transaction = await storage.createTransaction(req.user.id, {
        ...input,
        date: input.date ? new Date(input.date) : new Date(),
      });
      res.status(201).json(transaction);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      } else {
        throw err;
      }
    }
  });

  // Invoices
  app.get(api.invoices.list.path, requireAuth, async (req, res) => {
    const invoices = await storage.getInvoices(req.user.id);
    res.json(invoices);
  });

  app.get(api.invoices.get.path, requireAuth, async (req, res) => {
    const invoice = await storage.getInvoice(parseInt(req.params.id));
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    // Check ownership
    if (invoice.userId !== req.user.id) {
       return res.status(403).json({ message: "Forbidden" });
    }
    res.json(invoice);
  });

  app.post(api.invoices.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.invoices.create.input.parse(req.body);
      const invoice = await storage.createInvoice(req.user.id, {
        ...input,
        dueDate: new Date(input.dueDate),
      });
      res.status(201).json(invoice);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      } else {
        throw err;
      }
    }
  });

  app.patch(api.invoices.updateStatus.path, requireAuth, async (req, res) => {
    const status = req.body.status;
    // Check existence and ownership
    const invoice = await storage.getInvoice(parseInt(req.params.id));
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    if (invoice.userId !== req.user.id) return res.status(403).json({ message: "Forbidden" });

    const updated = await storage.updateInvoiceStatus(parseInt(req.params.id), status);
    res.json(updated);
  });

  // Daily Closings
  app.get(api.dailyClosings.list.path, requireAuth, async (req, res) => {
    const closings = await storage.getDailyClosings(req.user.id);
    res.json(closings);
  });

  app.post(api.dailyClosings.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.dailyClosings.create.input.parse(req.body);
      const closing = await storage.createDailyClosing(req.user.id, input);
      res.status(201).json(closing);
    } catch (err) {
       if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      } else {
        throw err;
      }
    }
  });

  // Stats
  app.get(api.stats.get.path, requireAuth, async (req, res) => {
    const stats = await storage.getStats(req.user.id);
    res.json(stats);
  });

  // Inventory APIs
  app.get("/api/inventory", requireAuth, async (req, res) => {
    const items = await storage.getInventory(req.user.id);
    res.json(items);
  });

  app.post("/api/inventory", requireAuth, async (req, res) => {
    try {
      const item = await storage.createInventoryItem(req.user.id, req.body);
      res.status(201).json(item);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.put("/api/inventory/:id", requireAuth, async (req, res) => {
    const updated = await storage.updateInventoryItem(parseInt(req.params.id), req.body);
    if (!updated) return res.status(404).json({ message: "Item not found" });
    res.json(updated);
  });

  app.delete("/api/inventory/:id", requireAuth, async (req, res) => {
    await storage.deleteInventoryItem(parseInt(req.params.id));
    res.status(204).end();
  });

  app.post("/api/inventory/add-stock", requireAuth, async (req, res) => {
    const { itemId, quantity, note } = req.body;
    await storage.updateStock(itemId, quantity, "PURCHASE", note);
    res.status(200).json({ message: "Stock added" });
  });

  app.post("/api/inventory/reduce-stock", requireAuth, async (req, res) => {
    const { itemId, quantity, note } = req.body;
    await storage.updateStock(itemId, -quantity, "SALE", note);
    res.status(200).json({ message: "Stock reduced" });
  });

  app.get("/api/inventory/low-stock", requireAuth, async (req, res) => {
    const items = await storage.getLowStockItems(req.user.id);
    res.json(items);
  });

  return httpServer;
}
