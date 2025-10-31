import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import { storage } from "./storage";
import { generateAuditResponse } from "./lib/openai";
import { initializeCronJobs } from "./cron";
import { z } from "zod";
import bcrypt from "bcrypt";
import { db } from "./db";
import { 
  tickets, 
  shipments, 
  auditTrail, 
  tenants, 
  invoices,
  insertUserAdminSchema,
  updateUserAdminSchema,
  updateUserPasswordSchema,
  insertLocationSchema,
  insertLocationAdminSchema,
  updateLocationSchema,
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

// Validation schemas
const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const customerSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  driverLicenseNumber: z.string().optional(),
  driverLicenseState: z.string().optional(),
  driverLicenseImage: z.string().optional(),
});

const materialSchema = z.object({
  code: z.string(),
  name: z.string(),
  rate: z.string(),
  basis: z.enum(["SW", "SC", "SP"]),
  smallContainerCrv: z.string().optional(),
  largeContainerCrv: z.string().optional(),
});

const ticketLineSchema = z.object({
  materialId: z.string(),
  grossWeight: z.string(),
  tareWeight: z.string(),
  netWeight: z.string(),
  smallContainers: z.number().optional(),
  largeContainers: z.number().optional(),
  scrapAmount: z.string(),
  containerAmount: z.string(),
  totalAmount: z.string(),
});

const ticketSchema = z.object({
  customerId: z.string(),
  buyerId: z.string(),
  buyerSignature: z.string().optional(),
  lines: z.array(ticketLineSchema),
});

const completePaymentSchema = z.object({
  ticketId: z.string(),
  cashierId: z.string(),
  cashierSignature: z.string(),
  paymentMethod: z.enum(["cash", "check"]),
  paymentAmount: z.string(),
  checkNumber: z.string().optional(),
});

const voidTicketSchema = z.object({
  ticketId: z.string(),
  voidedBy: z.string(),
  voidReason: z.string(),
  managerPin: z.string(),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize cron jobs
  initializeCronJobs(storage);
  
  // Middleware to get tenantId from user session
  const getTenantId = (req: any) => {
    // Get tenant from authenticated user session
    const user = req.session?.user;
    if (user?.tenantId) {
      return user.tenantId;
    }
    // Fallback for unauthenticated requests or missing tenant
    return "c550f031-9eec-4eb9-a20e-a4b1f4ac1ba4"; // Default tenant UUID
  };

  // Auth Routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      console.log("[AUTH] Login attempt - req.body:", JSON.stringify(req.body));
      const { username, password } = loginSchema.parse(req.body);
      console.log("[AUTH] Validation passed - username:", username);
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        console.log("[AUTH] User not found:", username);
        return res.status(401).json({ error: "Invalid credentials" });
      }

      console.log("[AUTH] User found:", username, "hashed password length:", user.password.length);

      // Verify password with bcrypt
      const isValidPassword = await bcrypt.compare(password, user.password);
      console.log("[AUTH] Password validation result:", isValidPassword);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Store user in session for authentication
      (req as any).session.user = {
        id: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        tenantId: user.tenantId,
        hasCashDrawerAccess: user.hasCashDrawerAccess,
      };
      
      res.json({
        user: {
          id: user.id,
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          tenantId: user.tenantId,
          hasCashDrawerAccess: user.hasCashDrawerAccess,
        },
      });
    } catch (error) {
      console.log("[AUTH] Error during login:", error);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      // Destroy the session
      (req as any).session.destroy((err: any) => {
        if (err) {
          console.log("[AUTH] Error destroying session:", err);
          return res.status(500).json({ error: "Failed to logout" });
        }
        console.log("[AUTH] User logged out successfully");
        res.json({ success: true });
      });
    } catch (error) {
      console.log("[AUTH] Error during logout:", error);
      res.status(500).json({ error: "Failed to logout" });
    }
  });

  // Customer Routes
  app.post("/api/customers", async (req, res) => {
    try {
      const customerData = customerSchema.parse(req.body);
      const tenantId = getTenantId(req);

      // Check if customer exists by driver license
      if (customerData.driverLicenseNumber) {
        const existing = await storage.getCustomerByDL(
          customerData.driverLicenseNumber,
          tenantId
        );
        if (existing) {
          // Update last visit
          const updated = await storage.updateCustomer(existing.id, {});
          return res.json(updated);
        }
      }

      const customer = await storage.createCustomer({
        ...customerData,
        tenantId,
      });
      res.json(customer);
    } catch (error) {
      res.status(400).json({ error: "Invalid request" });
    }
  });

  app.get("/api/customers/:id", async (req, res) => {
    try {
      const customer = await storage.getCustomer(req.params.id);
      if (!customer) {
        return res.status(404).json({ error: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Material Routes
  app.get("/api/materials", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const materials = await storage.getMaterials(tenantId);
      res.json(materials);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/materials", async (req, res) => {
    try {
      // Only rc_owner and rc_manager can create materials
      const user = (req as any).session?.user;
      if (!user || (user.role !== "rc_owner" && user.role !== "rc_manager")) {
        return res.status(403).json({ error: "Only owners and managers can manage materials" });
      }

      const materialData = materialSchema.parse(req.body);
      const tenantId = getTenantId(req);

      const material = await storage.createMaterial({
        ...materialData,
        tenantId,
      });
      
      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: user.id,
        category: "material_update",
        action: "Material created",
        entityType: "material",
        entityId: material.id,
        details: JSON.stringify({ code: material.code, rate: material.rate }),
      });
      
      res.json(material);
    } catch (error) {
      res.status(400).json({ error: "Invalid request" });
    }
  });

  app.patch("/api/materials/:id", async (req, res) => {
    try {
      // Only rc_owner and rc_manager can edit material prices
      const user = (req as any).session?.user;
      if (!user || (user.role !== "rc_owner" && user.role !== "rc_manager")) {
        return res.status(403).json({ error: "Only owners and managers can edit material prices" });
      }

      const materialData = materialSchema.partial().parse(req.body);
      const material = await storage.updateMaterial(req.params.id, materialData);
      
      if (!material) {
        return res.status(404).json({ error: "Material not found" });
      }

      // Audit log
      const tenantId = getTenantId(req);
      await storage.createAuditLog({
        tenantId,
        userId: user.id,
        category: "material_update",
        action: "Material updated",
        entityType: "material",
        entityId: material.id,
        details: JSON.stringify(materialData),
      });
      
      res.json(material);
    } catch (error) {
      res.status(400).json({ error: "Invalid request" });
    }
  });

  // Cash Drawer Routes
  app.get("/api/cash-drawer/active", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const user = (req as any).session?.user;
      if (!user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const drawer = await storage.getActiveCashDrawer(tenantId, user.id);
      res.json(drawer || null);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.get("/api/cash-drawer/:id/transactions", async (req, res) => {
    try {
      const transactions = await storage.getCashDrawerTransactions(req.params.id);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/cash-drawer/open", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const user = (req as any).session?.user;
      
      if (!user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      // Check if user has cash drawer access
      if (!user.hasCashDrawerAccess) {
        return res.status(403).json({ error: "No cash drawer access" });
      }

      // Check if drawer already open
      const existingDrawer = await storage.getActiveCashDrawer(tenantId, user.id);
      if (existingDrawer) {
        return res.status(400).json({ error: "Drawer already open" });
      }

      const { startingCash, notes } = req.body;

      // Create new drawer
      const drawer = await storage.createCashDrawer({
        tenantId,
        userId: user.id,
        status: "open",
        startingCash: parseFloat(startingCash || "0").toFixed(2),
        expectedCash: parseFloat(startingCash || "0").toFixed(2),
      });

      // Log starting cash transaction
      if (parseFloat(startingCash) > 0) {
        await storage.createCashDrawerTransaction({
          drawerId: drawer.id,
          tenantId,
          type: "starting_cash",
          amount: parseFloat(startingCash).toFixed(2),
          description: notes || "Starting cash",
          createdBy: user.id,
        });
      }

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: user.id,
        category: "drawer_open",
        action: "Cash drawer opened",
        entityType: "cash_drawer",
        entityId: drawer.id,
        details: JSON.stringify({ startingCash, notes }),
      });

      res.json(drawer);
    } catch (error) {
      console.error("Error opening cash drawer:", error);
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/cash-drawer/close", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const user = (req as any).session?.user;
      
      if (!user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { drawerId, actualCash, notes } = req.body;

      const drawer = await storage.getCashDrawer(drawerId);
      if (!drawer) {
        return res.status(404).json({ error: "Drawer not found" });
      }

      if (drawer.status !== "open") {
        return res.status(400).json({ error: "Drawer already closed" });
      }

      // Calculate shortage
      const expected = parseFloat(drawer.expectedCash);
      const actual = parseFloat(actualCash);
      const shortage = (expected - actual).toFixed(2);

      // Update drawer
      const updatedDrawer = await storage.updateCashDrawer(drawerId, {
        status: "closed",
        actualCash: actual.toFixed(2),
        shortage,
        notes,
        closedAt: new Date(),
        closedBy: user.id,
      });

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: user.id,
        category: "drawer_close",
        action: "Cash drawer closed",
        entityType: "cash_drawer",
        entityId: drawerId,
        details: JSON.stringify({ 
          expectedCash: expected, 
          actualCash: actual, 
          shortage,
          notes 
        }),
      });

      res.json(updatedDrawer);
    } catch (error) {
      console.error("Error closing cash drawer:", error);
      res.status(500).json({ error: "Server error" });
    }
  });

  app.get("/api/cash-drawer/history", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const { from, to } = req.query;
      
      const fromDate = from ? new Date(from as string) : undefined;
      const toDate = to ? new Date(to as string) : undefined;
      
      const drawers = await storage.getCashDrawerHistory(tenantId, fromDate, toDate);
      res.json(drawers);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Time Card Routes
  app.get("/api/timecards/active", async (req, res) => {
    try {
      const user = (req as any).session?.user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });
      const tenantId = getTenantId(req);
      const timeCard = await storage.getActiveTimeCard(user.id, tenantId);
      res.json(timeCard || null);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/timecards/clock-in", async (req, res) => {
    try {
      const user = (req as any).session?.user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });
      const tenantId = getTenantId(req);
      
      const existing = await storage.getActiveTimeCard(user.id, tenantId);
      if (existing) {
        return res.status(400).json({ error: "Already clocked in" });
      }
      
      const timeCard = await storage.createTimeCard({
        userId: user.id,
        tenantId,
        status: "clocked_in" as any,
      });
      
      res.json(timeCard);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/timecards/clock-out", async (req, res) => {
    try {
      const user = (req as any).session?.user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });
      const tenantId = getTenantId(req);
      
      const timeCard = await storage.getActiveTimeCard(user.id, tenantId);
      if (!timeCard) {
        return res.status(400).json({ error: "Not clocked in" });
      }
      
      const clockOut = new Date();
      const totalMinutes = Math.floor((clockOut.getTime() - new Date(timeCard.clockIn).getTime()) / 60000);
      const breakDuration = timeCard.breakDuration || 0;
      const workedMinutes = totalMinutes - breakDuration;
      const totalHours = (workedMinutes / 60).toFixed(2);
      
      // California break law compliance check: worked >5 hours without 30-min break
      const breakCompliant = workedMinutes < 300 || (timeCard.breakTaken || false);
      
      const updated = await storage.updateTimeCard(timeCard.id, {
        clockOut,
        status: "clocked_out" as any,
        totalHours,
        breakCompliant,
      });
      
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/timecards/break-start", async (req, res) => {
    try {
      const user = (req as any).session?.user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });
      const tenantId = getTenantId(req);
      
      const timeCard = await storage.getActiveTimeCard(user.id, tenantId);
      if (!timeCard) {
        return res.status(400).json({ error: "Not clocked in" });
      }
      
      const updated = await storage.updateTimeCard(timeCard.id, {
        breakStart: new Date(),
        status: "on_break" as any,
      });
      
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/timecards/break-end", async (req, res) => {
    try {
      const user = (req as any).session?.user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });
      const tenantId = getTenantId(req);
      
      const timeCard = await storage.getActiveTimeCard(user.id, tenantId);
      if (!timeCard || !timeCard.breakStart || timeCard.status !== "on_break") {
        return res.status(400).json({ error: "Not on break" });
      }
      
      const breakEnd = new Date();
      const breakMinutes = Math.floor((breakEnd.getTime() - new Date(timeCard.breakStart).getTime()) / 60000);
      const totalBreakDuration = (timeCard.breakDuration || 0) + breakMinutes;
      const breakTaken = totalBreakDuration >= 30;
      
      const updated = await storage.updateTimeCard(timeCard.id, {
        breakEnd,
        breakDuration: totalBreakDuration,
        breakTaken,
        status: "clocked_in" as any,
      });
      
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.get("/api/timecards/history", async (req, res) => {
    try {
      const user = (req as any).session?.user;
      if (!user) return res.status(401).json({ error: "Unauthorized" });
      const tenantId = getTenantId(req);
      const { from, to } = req.query;
      
      const fromDate = from ? new Date(from as string) : undefined;
      const toDate = to ? new Date(to as string) : undefined;
      
      const history = await storage.getTimeCardHistory(user.id, tenantId, fromDate, toDate);
      res.json(history);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Ticket Routes
  app.get("/api/tickets/parked", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const tickets = await storage.getTicketsByStatus(tenantId, "parked");
      res.json(tickets);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.get("/api/tickets/:id", async (req, res) => {
    try {
      const ticket = await storage.getTicketWithDetails(req.params.id);
      if (!ticket) {
        return res.status(404).json({ error: "Ticket not found" });
      }
      res.json(ticket);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/tickets/park", async (req, res) => {
    try {
      const ticketData = ticketSchema.parse(req.body);
      const tenantId = getTenantId(req);

      // Check if active cash drawer exists
      const activeDrawer = await storage.getActiveCashDrawerForTenant(tenantId);
      if (!activeDrawer) {
        return res.status(400).json({ error: "No active cash drawer. Please open a cash drawer first." });
      }

      // Calculate total payment amount
      const totalAmount = ticketData.lines.reduce(
        (sum, line) => sum + parseFloat(line.totalAmount),
        0
      );

      // Create ticket
      const ticket = await storage.createTicket({
        tenantId,
        customerId: ticketData.customerId,
        buyerId: ticketData.buyerId,
        buyerSignature: ticketData.buyerSignature,
        status: "parked",
        paymentAmount: totalAmount.toFixed(2),
      });

      // Create ticket lines
      for (const lineData of ticketData.lines) {
        await storage.createTicketLine({
          ticketId: ticket.id,
          ...lineData,
        });
      }

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: ticketData.buyerId,
        category: "ticket_park",
        action: "Ticket parked",
        entityType: "ticket",
        entityId: ticket.id,
        details: JSON.stringify({
          ticketNumber: ticket.ticketNumber,
          amount: totalAmount.toFixed(2),
          linesCount: ticketData.lines.length,
        }),
      });

      const fullTicket = await storage.getTicketWithDetails(ticket.id);
      res.json(fullTicket);
    } catch (error) {
      console.error("Error parking ticket:", error);
      res.status(400).json({ error: "Invalid request" });
    }
  });

  app.post("/api/tickets/complete", async (req, res) => {
    try {
      const paymentData = completePaymentSchema.parse(req.body);
      const tenantId = getTenantId(req);

      const ticket = await storage.updateTicket(paymentData.ticketId, {
        cashierId: paymentData.cashierId,
        cashierSignature: paymentData.cashierSignature,
        paymentMethod: paymentData.paymentMethod,
        paymentAmount: paymentData.paymentAmount,
        checkNumber: paymentData.checkNumber,
        status: "completed",
        completedAt: new Date(),
      });

      if (!ticket) {
        return res.status(404).json({ error: "Ticket not found" });
      }

      // If cash payment, update active cash drawer
      if (paymentData.paymentMethod === "cash") {
        const activeDrawer = await storage.getActiveCashDrawerForTenant(tenantId);
        if (activeDrawer) {
          // Log cash drawer transaction
          await storage.createCashDrawerTransaction({
            drawerId: activeDrawer.id,
            tenantId,
            type: "ticket_payment",
            amount: paymentData.paymentAmount,
            ticketId: ticket.id,
            description: `Ticket #${ticket.ticketNumber} payment`,
            createdBy: paymentData.cashierId,
          });

          // Update expected cash
          const newExpected = (parseFloat(activeDrawer.expectedCash) + parseFloat(paymentData.paymentAmount)).toFixed(2);
          await storage.updateDrawerExpectedCash(activeDrawer.id, newExpected);
        }
      }

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: paymentData.cashierId,
        category: "ticket_pay",
        action: "Payment completed",
        entityType: "ticket",
        entityId: ticket.id,
        details: JSON.stringify({
          ticketNumber: ticket.ticketNumber,
          amount: paymentData.paymentAmount,
          method: paymentData.paymentMethod,
        }),
      });

      const fullTicket = await storage.getTicketWithDetails(ticket.id);
      res.json(fullTicket);
    } catch (error) {
      res.status(400).json({ error: "Invalid request" });
    }
  });

  app.post("/api/tickets/void", async (req, res) => {
    try {
      const voidData = voidTicketSchema.parse(req.body);
      const tenantId = getTenantId(req);

      // Verify manager PIN (in production, check against user's stored PIN)
      if (voidData.managerPin !== "1234") {
        return res.status(403).json({ error: "Invalid manager PIN" });
      }

      const ticket = await storage.updateTicket(voidData.ticketId, {
        status: "voided",
        voidReason: voidData.voidReason,
        voidedBy: voidData.voidedBy,
        voidedAt: new Date(),
      });

      if (!ticket) {
        return res.status(404).json({ error: "Ticket not found" });
      }

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: voidData.voidedBy,
        category: "ticket_void",
        action: "Ticket voided",
        entityType: "ticket",
        entityId: ticket.id,
        details: JSON.stringify({
          ticketNumber: ticket.ticketNumber,
          reason: voidData.voidReason,
        }),
      });

      const fullTicket = await storage.getTicketWithDetails(ticket.id);
      res.json(fullTicket);
    } catch (error) {
      res.status(400).json({ error: "Invalid request" });
    }
  });

  // Report Routes
  app.get("/api/reports/tickets", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const from = req.query.from ? new Date(req.query.from as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const to = req.query.to ? new Date(req.query.to as string) : new Date();

      const tickets = await storage.getTicketsByDateRange(tenantId, from, to);
      res.json(tickets);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.get("/api/reports/audit-logs", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const from = req.query.from ? new Date(req.query.from as string) : new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
      const to = req.query.to ? new Date(req.query.to as string) : new Date();

      const logs = await storage.getAuditLogs(tenantId, from, to);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // DR-6 Scrap Material Report
  app.get("/api/reports/dr6", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const from = req.query.from ? new Date(req.query.from as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const to = req.query.to ? new Date(req.query.to as string) : new Date();
      const method = req.query.method === "gross" ? "gross" : "net";

      const tickets = await storage.getTicketsByDateRange(tenantId, from, to);
      const materials = await storage.getMaterials(tenantId);
      
      const materialTotals = new Map();
      
      for (const ticket of tickets) {
        if (ticket.status !== "completed") continue;
        
        const ticketLines = await storage.getTicketLines(ticket.id);
        for (const line of ticketLines) {
          const material = materials.find((m: any) => m.id === line.materialId);
          if (!material) continue;
          
          const key = material.code;
          const weight = method === "gross" 
            ? parseFloat(line.grossWeight) 
            : parseFloat(line.netWeight);
          
          if (!materialTotals.has(key)) {
            materialTotals.set(key, {
              code: material.code,
              name: material.name,
              basis: material.basis,
              weight: 0,
              containers: 0,
              crvAmount: 0,
              scrapAmount: 0,
            });
          }
          
          const totals = materialTotals.get(key);
          totals.weight += weight;
          totals.containers += (line.smallContainers || 0) + (line.largeContainers || 0);
          totals.crvAmount += parseFloat(line.containerAmount);
          totals.scrapAmount += parseFloat(line.scrapAmount);
        }
      }
      
      res.json({
        dateFrom: from,
        dateTo: to,
        calculationMethod: method,
        materials: Array.from(materialTotals.values()),
        totalWeight: Array.from(materialTotals.values()).reduce((sum, m) => sum + m.weight, 0),
        totalCRV: Array.from(materialTotals.values()).reduce((sum, m) => sum + m.crvAmount, 0),
        totalScrap: Array.from(materialTotals.values()).reduce((sum, m) => sum + m.scrapAmount, 0),
      });
    } catch (error) {
      console.error("DR-6 report error:", error);
      res.status(500).json({ error: "Server error" });
    }
  });

  // DR-14 Recycling Center Activity Report
  app.get("/api/reports/dr14", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const from = req.query.from ? new Date(req.query.from as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const to = req.query.to ? new Date(req.query.to as string) : new Date();

      const tickets = await storage.getTicketsByDateRange(tenantId, from, to);
      const completedTickets = tickets.filter(t => t.status === "completed");
      
      const dailyTotals = new Map();
      const uniqueCustomers = new Set();
      
      for (const ticket of completedTickets) {
        const date = new Date(ticket.completedAt || ticket.createdAt).toISOString().split("T")[0];
        
        if (!dailyTotals.has(date)) {
          dailyTotals.set(date, {
            date,
            ticketCount: 0,
            totalAmount: 0,
            customerCount: 0,
            customers: new Set(),
          });
        }
        
        const daily = dailyTotals.get(date);
        daily.ticketCount++;
        daily.totalAmount += parseFloat(ticket.paymentAmount || "0");
        daily.customers.add(ticket.customerId);
        uniqueCustomers.add(ticket.customerId);
      }
      
      const dailyData = Array.from(dailyTotals.values()).map(d => ({
        date: d.date,
        ticketCount: d.ticketCount,
        totalAmount: d.totalAmount,
        customerCount: d.customers.size,
      }));
      
      res.json({
        dateFrom: from,
        dateTo: to,
        dailyActivity: dailyData,
        totalTickets: completedTickets.length,
        totalAmount: completedTickets.reduce((sum, t) => sum + parseFloat(t.paymentAmount || "0"), 0),
        uniqueCustomers: uniqueCustomers.size,
      });
    } catch (error) {
      console.error("DR-14 report error:", error);
      res.status(500).json({ error: "Server error" });
    }
  });

  // AI Chatbot Route
  app.post("/api/chatbot", async (req, res) => {
    try {
      const { message } = req.body;
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      const response = await generateAuditResponse(message);
      res.json({ response });
    } catch (error) {
      console.error("Chatbot error:", error);
      res.status(500).json({ error: "Failed to generate response" });
    }
  });

  // Dashboard Stats
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayTickets = await storage.getTicketsByDateRange(tenantId, today, tomorrow);
      const parkedTickets = await storage.getTicketsByStatus(tenantId, "parked");
      
      const completedToday = todayTickets.filter(t => t.status === "completed");
      const totalToday = completedToday.reduce((sum, t) => sum + parseFloat(t.paymentAmount || "0"), 0);

      res.json({
        todayTotal: totalToday.toFixed(2),
        ticketsToday: todayTickets.length,
        parkedTickets: parkedTickets.length,
        completedTickets: completedToday.length,
      });
    } catch (error) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Multi-location Tiered Billing Calculation
  app.get("/api/billing/calculate", async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      
      // Get all active locations for this tenant
      const allTickets = await storage.getTicketsByDateRange(
        tenantId,
        new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        new Date()
      );
      const completedTickets = allTickets.filter(t => t.status === "completed");
      const ticketCount = completedTickets.length;
      
      // Tiered billing: $50 base + $25 per 1,500 tickets
      const baseFee = 50;
      const tierSize = 1500;
      const tierRate = 25;
      const additionalTiers = Math.floor(ticketCount / tierSize);
      const totalCost = baseFee + (additionalTiers * tierRate);
      
      res.json({
        ticketCount,
        baseFee,
        tierSize,
        tierRate,
        additionalTiers,
        totalCost,
        breakdown: {
          base: `$${baseFee} (base fee)`,
          tiers: `$${additionalTiers * tierRate} (${additionalTiers} tiers × $${tierRate})`,
        },
      });
    } catch (error) {
      console.error("Billing calculation error:", error);
      res.status(500).json({ error: "Server error" });
    }
  });

  // Billing: Get Current Usage
  app.get("/api/billing/usage", async (req, res) => {
    try {
      const tenantId = getTenantId(req);

      // Get tenant billing data
      const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId));
      if (!tenant) {
        return res.status(404).json({ error: "Tenant not found" });
      }

      const ticketCount = tenant.ticketCount || 0;
      const ticketLimit = tenant.ticketLimit || 1500;
      const includedTickets = ticketLimit; // Use tenant's ticket limit as included amount
      const percentUsed = Math.min(100, (ticketCount / ticketLimit) * 100); // Clamp to 100%

      // Calculate estimated charge
      const baseCharge = 50;
      const overage = Math.max(0, ticketCount - includedTickets);
      const extraPackages = Math.ceil(overage / 1500);
      const usageCharge = extraPackages * 25;
      const estimatedCharge = baseCharge + usageCharge;

      // Calculate next billing date (first day of next month)
      const now = new Date();
      const nextBillingDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      const daysLeft = Math.ceil((nextBillingDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      res.json({
        ticketCount,
        ticketLimit,
        percentUsed,
        estimatedCharge,
        daysLeftInCycle: daysLeft,
        nextBillingDate: nextBillingDate.toISOString(),
      });
    } catch (error) {
      console.error("Get billing usage error:", error);
      res.status(500).json({ error: "Failed to fetch usage data" });
    }
  });

  // Billing: Get Invoice History
  app.get("/api/billing/invoices", async (req, res) => {
    try {
      const tenantId = getTenantId(req);

      // Get all invoices for this tenant, ordered by most recent first
      const tenantInvoices = await db
        .select()
        .from(invoices)
        .where(eq(invoices.tenantId, tenantId))
        .orderBy(desc(invoices.createdAt));

      res.json(tenantInvoices);
    } catch (error) {
      console.error("Get invoices error:", error);
      res.status(500).json({ error: "Failed to fetch invoices" });
    }
  });

  // Owner-only middleware helper
  const requireOwner = (req: any, res: any) => {
    const user = req.session?.user;
    if (!user || user.role !== "rc_owner") {
      res.status(403).json({ error: "Unauthorized. Owner role required." });
      return false;
    }
    return true;
  };

  // Admin: User Management
  app.get("/api/admin/users", async (req, res) => {
    try {
      if (!requireOwner(req, res)) return;
      
      const tenantId = getTenantId(req);
      const users = await storage.getAllUsers(tenantId);
      
      // Remove password hashes from response
      const sanitizedUsers = users.map(({ password, ...user }) => user);
      res.json(sanitizedUsers);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/admin/users", async (req, res) => {
    try {
      if (!requireOwner(req, res)) return;
      
      const userData = insertUserAdminSchema.parse(req.body);
      const tenantId = getTenantId(req);
      const user = (req as any).session?.user;

      // Hash password before storing
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
      // Hash manager PIN if provided
      let hashedPin = null;
      if (userData.managerPin) {
        hashedPin = await bcrypt.hash(userData.managerPin, 10);
      }

      const newUser = await storage.createUser({
        ...userData,
        password: hashedPassword,
        managerPin: hashedPin,
        tenantId,
      });

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: user.id,
        category: "user_action",
        action: "User created",
        entityType: "user",
        entityId: newUser.id,
        details: JSON.stringify({ username: newUser.username, role: newUser.role }),
      });

      // Remove password from response
      const { password, ...sanitizedUser } = newUser;
      res.json(sanitizedUser);
    } catch (error) {
      console.error("Create user error:", error);
      res.status(400).json({ error: "Failed to create user" });
    }
  });

  app.patch("/api/admin/users/:id", async (req, res) => {
    try {
      if (!requireOwner(req, res)) return;
      
      const userData = updateUserAdminSchema.parse(req.body);
      const tenantId = getTenantId(req);
      const sessionUser = (req as any).session?.user;

      // Hash manager PIN if being updated
      let updateData: any = { ...userData };
      if (userData.managerPin !== undefined) {
        if (userData.managerPin === null) {
          updateData.managerPin = null;
        } else {
          updateData.managerPin = await bcrypt.hash(userData.managerPin, 10);
        }
      }

      const updatedUser = await storage.updateUser(req.params.id, updateData);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: sessionUser.id,
        category: "user_action",
        action: "User updated",
        entityType: "user",
        entityId: updatedUser.id,
        details: JSON.stringify({ changes: userData }),
      });

      // Remove password from response
      const { password, ...sanitizedUser } = updatedUser;
      res.json(sanitizedUser);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(400).json({ error: "Failed to update user" });
    }
  });

  app.post("/api/admin/users/:id/password-reset", async (req, res) => {
    try {
      if (!requireOwner(req, res)) return;
      
      const { newPassword } = updateUserPasswordSchema.parse(req.body);
      const tenantId = getTenantId(req);
      const sessionUser = (req as any).session?.user;

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const updatedUser = await storage.updateUserPassword(req.params.id, hashedPassword);
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: sessionUser.id,
        category: "user_action",
        action: "Password reset",
        entityType: "user",
        entityId: updatedUser.id,
        details: JSON.stringify({ username: updatedUser.username }),
      });

      res.json({ success: true, message: "Password reset successfully" });
    } catch (error) {
      console.error("Password reset error:", error);
      res.status(400).json({ error: "Failed to reset password" });
    }
  });

  app.post("/api/admin/users/:id/toggle-status", async (req, res) => {
    try {
      if (!requireOwner(req, res)) return;
      
      const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
      const tenantId = getTenantId(req);
      const sessionUser = (req as any).session?.user;

      const updatedUser = await storage.updateUser(req.params.id, { isActive });
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: sessionUser.id,
        category: "user_action",
        action: isActive ? "User enabled" : "User disabled",
        entityType: "user",
        entityId: updatedUser.id,
        details: JSON.stringify({ username: updatedUser.username, isActive }),
      });

      // Remove password from response
      const { password, ...sanitizedUser } = updatedUser;
      res.json(sanitizedUser);
    } catch (error) {
      console.error("Toggle user status error:", error);
      res.status(400).json({ error: "Failed to toggle user status" });
    }
  });

  // Admin: Location Management
  app.get("/api/admin/locations", async (req, res) => {
    try {
      if (!requireOwner(req, res)) return;
      
      const tenantId = getTenantId(req);
      const locations = await storage.getAllLocations(tenantId);
      res.json(locations);
    } catch (error) {
      console.error("Get locations error:", error);
      res.status(500).json({ error: "Failed to fetch locations" });
    }
  });

  app.post("/api/admin/locations", async (req, res) => {
    try {
      if (!requireOwner(req, res)) return;
      
      const locationData = insertLocationAdminSchema.parse(req.body);
      const tenantId = getTenantId(req);
      const user = (req as any).session?.user;

      const newLocation = await storage.createLocation({
        ...locationData,
        tenantId,
      });

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: user.id,
        category: "location_action",
        action: "Location created",
        entityType: "location",
        entityId: newLocation.id,
        details: JSON.stringify({ name: newLocation.name, rcNumberSuffix: newLocation.rcNumberSuffix }),
      });

      res.json(newLocation);
    } catch (error) {
      console.error("Create location error:", error);
      res.status(400).json({ error: "Failed to create location" });
    }
  });

  app.patch("/api/admin/locations/:id", async (req, res) => {
    try {
      if (!requireOwner(req, res)) return;
      
      const locationData = updateLocationSchema.parse(req.body);
      const tenantId = getTenantId(req);
      const user = (req as any).session?.user;

      const updatedLocation = await storage.updateLocation(req.params.id, locationData);
      
      if (!updatedLocation) {
        return res.status(404).json({ error: "Location not found" });
      }

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: user.id,
        category: "location_action",
        action: "Location updated",
        entityType: "location",
        entityId: updatedLocation.id,
        details: JSON.stringify({ changes: locationData }),
      });

      res.json(updatedLocation);
    } catch (error) {
      console.error("Update location error:", error);
      res.status(400).json({ error: "Failed to update location" });
    }
  });

  app.post("/api/admin/locations/:id/toggle-status", async (req, res) => {
    try {
      if (!requireOwner(req, res)) return;
      
      const { active } = z.object({ active: z.boolean() }).parse(req.body);
      const tenantId = getTenantId(req);
      const user = (req as any).session?.user;

      const updatedLocation = await storage.updateLocation(req.params.id, { active });
      
      if (!updatedLocation) {
        return res.status(404).json({ error: "Location not found" });
      }

      // Audit log
      await storage.createAuditLog({
        tenantId,
        userId: user.id,
        category: "location_action",
        action: active ? "Location activated" : "Location deactivated",
        entityType: "location",
        entityId: updatedLocation.id,
        details: JSON.stringify({ name: updatedLocation.name, active }),
      });

      res.json(updatedLocation);
    } catch (error) {
      console.error("Toggle location status error:", error);
      res.status(400).json({ error: "Failed to toggle location status" });
    }
  });

  // Admin: Remove Test Data (One-time use for trial-to-live transition)
  app.delete("/api/admin/test-data", async (req, res) => {
    try {
      const user = (req as any).session?.user;
      const tenantId = getTenantId(req);

      // Check authorization: owner or manager only
      if (!user || (user.role !== "rc_owner" && user.role !== "rc_manager")) {
        return res.status(403).json({ error: "Unauthorized. Owner or Manager role required." });
      }

      // Check if test data has already been cleared (one-time use)
      const [tenant] = await db.select().from(tenants).where(eq(tenants.id, tenantId));
      if (!tenant) {
        return res.status(404).json({ error: "Tenant not found" });
      }

      if (tenant.testDataCleared) {
        return res.status(400).json({ 
          error: "Test data has already been cleared for this tenant. This operation can only be performed once." 
        });
      }

      // Delete test data (ticketLines cascade automatically via FK)
      // 1. Tickets (ticketLines will cascade delete)
      const deletedTickets = await db.delete(tickets)
        .where(eq(tickets.tenantId, tenantId));

      // 2. Shipments
      const deletedShipments = await db.delete(shipments)
        .where(eq(shipments.tenantId, tenantId));

      // 3. Audit trail
      const deletedAuditLogs = await db.delete(auditTrail)
        .where(eq(auditTrail.tenantId, tenantId));

      // 4. Mark tenant as cleared (one-time flag)
      await db.update(tenants)
        .set({ testDataCleared: true })
        .where(eq(tenants.id, tenantId));

      res.json({
        success: true,
        message: "Test data successfully removed. Your account is now ready for live operations.",
        deletedRecords: {
          tickets: deletedTickets.rowCount || 0,
          shipments: deletedShipments.rowCount || 0,
          auditLogs: deletedAuditLogs.rowCount || 0,
        },
      });
    } catch (error) {
      console.error("Remove test data error:", error);
      res.status(500).json({ error: "Failed to remove test data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
