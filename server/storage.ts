// Following blueprint:javascript_database integration
import { db } from "./db";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";
import {
  users,
  tenants,
  customers,
  materials,
  tickets,
  ticketLines,
  shipments,
  auditTrail,
  cashDrawers,
  cashDrawerTransactions,
  timeCards,
  locations,
  type User,
  type InsertUser,
  type Tenant,
  type InsertTenant,
  type Customer,
  type InsertCustomer,
  type Material,
  type InsertMaterial,
  type Ticket,
  type InsertTicket,
  type TicketLine,
  type InsertTicketLine,
  type Shipment,
  type InsertShipment,
  type AuditTrail,
  type InsertAuditTrail,
  type TicketWithDetails,
  type CashDrawer,
  type InsertCashDrawer,
  type CashDrawerTransaction,
  type InsertCashDrawerTransaction,
  type TimeCard,
  type InsertTimeCard,
  type Location,
  type InsertLocation,
} from "@shared/schema";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(tenantId: string): Promise<User[]>;
  updateUser(id: string, user: Partial<User>): Promise<User | undefined>;
  updateUserPassword(id: string, hashedPassword: string): Promise<User | undefined>;
  
  // Customers
  getCustomer(id: string): Promise<Customer | undefined>;
  getCustomerByDL(dlNumber: string, tenantId: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<Customer>): Promise<Customer | undefined>;
  
  // Materials
  getMaterials(tenantId: string): Promise<Material[]>;
  getMaterial(id: string): Promise<Material | undefined>;
  createMaterial(material: InsertMaterial): Promise<Material>;
  updateMaterial(id: string, material: Partial<Material>): Promise<Material | undefined>;
  
  // Tickets
  getTicket(id: string): Promise<Ticket | undefined>;
  getTicketWithDetails(id: string): Promise<TicketWithDetails | undefined>;
  getTicketsByStatus(tenantId: string, status: string): Promise<TicketWithDetails[]>;
  getTicketsByDateRange(tenantId: string, from: Date, to: Date): Promise<TicketWithDetails[]>;
  createTicket(ticket: InsertTicket): Promise<Ticket>;
  updateTicket(id: string, ticket: Partial<Ticket>): Promise<Ticket | undefined>;
  getNextTicketNumber(tenantId: string): Promise<number>;
  
  // Ticket Lines
  createTicketLine(line: InsertTicketLine): Promise<TicketLine>;
  getTicketLines(ticketId: string): Promise<TicketLine[]>;
  
  // Shipments
  getShipments(tenantId: string, from?: Date, to?: Date): Promise<Shipment[]>;
  createShipment(shipment: InsertShipment): Promise<Shipment>;
  
  // Audit Trail
  createAuditLog(log: InsertAuditTrail): Promise<AuditTrail>;
  getAuditLogs(tenantId: string, from?: Date, to?: Date): Promise<AuditTrail[]>;
  
  // Cash Drawers
  getActiveCashDrawer(tenantId: string, userId: string): Promise<CashDrawer | undefined>;
  getActiveCashDrawerForTenant(tenantId: string): Promise<CashDrawer | undefined>;
  getCashDrawer(id: string): Promise<CashDrawer | undefined>;
  createCashDrawer(drawer: InsertCashDrawer): Promise<CashDrawer>;
  updateCashDrawer(id: string, drawer: Partial<CashDrawer>): Promise<CashDrawer | undefined>;
  getCashDrawerHistory(tenantId: string, from?: Date, to?: Date): Promise<CashDrawer[]>;
  
  // Cash Drawer Transactions
  createCashDrawerTransaction(transaction: InsertCashDrawerTransaction): Promise<CashDrawerTransaction>;
  getCashDrawerTransactions(drawerId: string): Promise<CashDrawerTransaction[]>;
  updateDrawerExpectedCash(drawerId: string, amount: string): Promise<void>;
  
  // Time Cards
  getActiveTimeCard(userId: string, tenantId: string): Promise<TimeCard | undefined>;
  getTimeCard(id: string): Promise<TimeCard | undefined>;
  createTimeCard(timeCard: InsertTimeCard): Promise<TimeCard>;
  updateTimeCard(id: string, timeCard: Partial<TimeCard>): Promise<TimeCard | undefined>;
  getTimeCardHistory(userId: string, tenantId: string, from?: Date, to?: Date): Promise<TimeCard[]>;
  getAllActiveTimeCards(tenantId: string): Promise<TimeCard[]>;
  
  // Locations
  getAllLocations(tenantId: string): Promise<Location[]>;
  getLocation(id: string): Promise<Location | undefined>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: string, location: Partial<Location>): Promise<Location | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getAllUsers(tenantId: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(eq(users.tenantId, tenantId))
      .orderBy(users.createdAt);
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(userData)
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async updateUserPassword(id: string, hashedPassword: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ password: hashedPassword })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  // Customers
  async getCustomer(id: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer || undefined;
  }

  async getCustomerByDL(dlNumber: string, tenantId: string): Promise<Customer | undefined> {
    const [customer] = await db
      .select()
      .from(customers)
      .where(and(
        eq(customers.driverLicenseNumber, dlNumber),
        eq(customers.tenantId, tenantId)
      ));
    return customer || undefined;
  }

  async createCustomer(insertCustomer: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values(insertCustomer).returning();
    return customer;
  }

  async updateCustomer(id: string, customerData: Partial<Customer>): Promise<Customer | undefined> {
    const [customer] = await db
      .update(customers)
      .set({ ...customerData, lastVisit: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return customer || undefined;
  }

  // Materials
  async getMaterials(tenantId: string): Promise<Material[]> {
    return await db
      .select()
      .from(materials)
      .where(and(
        eq(materials.tenantId, tenantId),
        eq(materials.isActive, true)
      ));
  }

  async getMaterial(id: string): Promise<Material | undefined> {
    const [material] = await db.select().from(materials).where(eq(materials.id, id));
    return material || undefined;
  }

  async createMaterial(insertMaterial: InsertMaterial): Promise<Material> {
    const [material] = await db.insert(materials).values(insertMaterial).returning();
    return material;
  }

  async updateMaterial(id: string, materialData: Partial<Material>): Promise<Material | undefined> {
    const [material] = await db
      .update(materials)
      .set({ ...materialData, updatedAt: new Date() })
      .where(eq(materials.id, id))
      .returning();
    return material || undefined;
  }

  // Tickets
  async getTicket(id: string): Promise<Ticket | undefined> {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));
    return ticket || undefined;
  }

  async getTicketWithDetails(id: string): Promise<TicketWithDetails | undefined> {
    const result = await db.query.tickets.findFirst({
      where: eq(tickets.id, id),
      with: {
        customer: true,
        buyer: true,
        cashier: true,
        lines: {
          with: {
            material: true,
          },
        },
      },
    });
    return result as TicketWithDetails | undefined;
  }

  async getTicketsByStatus(tenantId: string, status: string): Promise<TicketWithDetails[]> {
    const result = await db.query.tickets.findMany({
      where: and(
        eq(tickets.tenantId, tenantId),
        eq(tickets.status, status as any)
      ),
      with: {
        customer: true,
        buyer: true,
        cashier: true,
        lines: {
          with: {
            material: true,
          },
        },
      },
      orderBy: desc(tickets.createdAt),
    });
    return result as TicketWithDetails[];
  }

  async getTicketsByDateRange(tenantId: string, from: Date, to: Date): Promise<TicketWithDetails[]> {
    const result = await db.query.tickets.findMany({
      where: and(
        eq(tickets.tenantId, tenantId),
        gte(tickets.createdAt, from),
        lte(tickets.createdAt, to)
      ),
      with: {
        customer: true,
        buyer: true,
        cashier: true,
        lines: {
          with: {
            material: true,
          },
        },
      },
      orderBy: desc(tickets.createdAt),
    });
    return result as TicketWithDetails[];
  }

  async createTicket(insertTicket: InsertTicket): Promise<Ticket> {
    const ticketNumber = await this.getNextTicketNumber(insertTicket.tenantId);
    const [ticket] = await db
      .insert(tickets)
      .values({ ...insertTicket, ticketNumber })
      .returning();
    return ticket;
  }

  async updateTicket(id: string, ticketData: Partial<Ticket>): Promise<Ticket | undefined> {
    const [ticket] = await db
      .update(tickets)
      .set(ticketData)
      .where(eq(tickets.id, id))
      .returning();
    return ticket || undefined;
  }

  async getNextTicketNumber(tenantId: string): Promise<number> {
    const result = await db
      .select({ max: sql<number>`COALESCE(MAX(${tickets.ticketNumber}), 189000)` })
      .from(tickets)
      .where(eq(tickets.tenantId, tenantId));
    return (result[0]?.max || 189000) + 1;
  }

  // Ticket Lines
  async createTicketLine(insertLine: InsertTicketLine): Promise<TicketLine> {
    const [line] = await db.insert(ticketLines).values(insertLine).returning();
    return line;
  }

  async getTicketLines(ticketId: string): Promise<TicketLine[]> {
    return await db
      .select()
      .from(ticketLines)
      .where(eq(ticketLines.ticketId, ticketId));
  }

  // Shipments
  async getShipments(tenantId: string, from?: Date, to?: Date): Promise<Shipment[]> {
    let query = db.select().from(shipments).where(eq(shipments.tenantId, tenantId));
    
    if (from && to) {
      query = query.where(and(
        eq(shipments.tenantId, tenantId),
        gte(shipments.shipmentDate, from),
        lte(shipments.shipmentDate, to)
      )) as any;
    }
    
    return await query.orderBy(desc(shipments.shipmentDate));
  }

  async createShipment(insertShipment: InsertShipment): Promise<Shipment> {
    const [shipment] = await db.insert(shipments).values(insertShipment).returning();
    return shipment;
  }

  // Audit Trail
  async createAuditLog(insertLog: InsertAuditTrail): Promise<AuditTrail> {
    const [log] = await db.insert(auditTrail).values(insertLog).returning();
    return log;
  }

  async getAuditLogs(tenantId: string, from?: Date, to?: Date): Promise<AuditTrail[]> {
    let query = db.select().from(auditTrail).where(eq(auditTrail.tenantId, tenantId));
    
    if (from && to) {
      query = query.where(and(
        eq(auditTrail.tenantId, tenantId),
        gte(auditTrail.createdAt, from),
        lte(auditTrail.createdAt, to)
      )) as any;
    }
    
    return await query.orderBy(desc(auditTrail.createdAt));
  }

  // Cash Drawers
  async getActiveCashDrawer(tenantId: string, userId: string): Promise<CashDrawer | undefined> {
    const [drawer] = await db
      .select()
      .from(cashDrawers)
      .where(and(
        eq(cashDrawers.tenantId, tenantId),
        eq(cashDrawers.userId, userId),
        eq(cashDrawers.status, "open")
      ))
      .orderBy(desc(cashDrawers.openedAt))
      .limit(1);
    return drawer || undefined;
  }

  async getActiveCashDrawerForTenant(tenantId: string): Promise<CashDrawer | undefined> {
    const [drawer] = await db
      .select()
      .from(cashDrawers)
      .where(and(
        eq(cashDrawers.tenantId, tenantId),
        eq(cashDrawers.status, "open")
      ))
      .orderBy(desc(cashDrawers.openedAt))
      .limit(1);
    return drawer || undefined;
  }

  async getCashDrawer(id: string): Promise<CashDrawer | undefined> {
    const [drawer] = await db
      .select()
      .from(cashDrawers)
      .where(eq(cashDrawers.id, id));
    return drawer || undefined;
  }

  async createCashDrawer(insertDrawer: InsertCashDrawer): Promise<CashDrawer> {
    const [drawer] = await db.insert(cashDrawers).values(insertDrawer).returning();
    return drawer;
  }

  async updateCashDrawer(id: string, drawerData: Partial<CashDrawer>): Promise<CashDrawer | undefined> {
    const [drawer] = await db
      .update(cashDrawers)
      .set(drawerData)
      .where(eq(cashDrawers.id, id))
      .returning();
    return drawer || undefined;
  }

  async getCashDrawerHistory(tenantId: string, from?: Date, to?: Date): Promise<CashDrawer[]> {
    let query = db.select().from(cashDrawers).where(eq(cashDrawers.tenantId, tenantId));
    
    if (from && to) {
      query = query.where(and(
        eq(cashDrawers.tenantId, tenantId),
        gte(cashDrawers.openedAt, from),
        lte(cashDrawers.openedAt, to)
      )) as any;
    }
    
    return await query.orderBy(desc(cashDrawers.openedAt));
  }

  // Cash Drawer Transactions
  async createCashDrawerTransaction(insertTransaction: InsertCashDrawerTransaction): Promise<CashDrawerTransaction> {
    const [transaction] = await db.insert(cashDrawerTransactions).values(insertTransaction).returning();
    return transaction;
  }

  async getCashDrawerTransactions(drawerId: string): Promise<CashDrawerTransaction[]> {
    return await db
      .select()
      .from(cashDrawerTransactions)
      .where(eq(cashDrawerTransactions.drawerId, drawerId))
      .orderBy(desc(cashDrawerTransactions.createdAt));
  }

  async updateDrawerExpectedCash(drawerId: string, amount: string): Promise<void> {
    await db
      .update(cashDrawers)
      .set({ expectedCash: amount })
      .where(eq(cashDrawers.id, drawerId));
  }

  // Time Cards
  async getActiveTimeCard(userId: string, tenantId: string): Promise<TimeCard | undefined> {
    const [timeCard] = await db
      .select()
      .from(timeCards)
      .where(and(
        eq(timeCards.userId, userId),
        eq(timeCards.tenantId, tenantId),
        or(
          eq(timeCards.status, "clocked_in" as any),
          eq(timeCards.status, "on_break" as any)
        )
      ))
      .orderBy(desc(timeCards.clockIn))
      .limit(1);
    return timeCard || undefined;
  }

  async getTimeCard(id: string): Promise<TimeCard | undefined> {
    const [timeCard] = await db
      .select()
      .from(timeCards)
      .where(eq(timeCards.id, id));
    return timeCard || undefined;
  }

  async createTimeCard(insertTimeCard: InsertTimeCard): Promise<TimeCard> {
    const [timeCard] = await db.insert(timeCards).values(insertTimeCard).returning();
    return timeCard;
  }

  async updateTimeCard(id: string, timeCardData: Partial<TimeCard>): Promise<TimeCard | undefined> {
    const [timeCard] = await db
      .update(timeCards)
      .set(timeCardData)
      .where(eq(timeCards.id, id))
      .returning();
    return timeCard || undefined;
  }

  async getTimeCardHistory(userId: string, tenantId: string, from?: Date, to?: Date): Promise<TimeCard[]> {
    let query = db.select().from(timeCards).where(and(
      eq(timeCards.userId, userId),
      eq(timeCards.tenantId, tenantId)
    ));
    
    if (from && to) {
      query = query.where(and(
        eq(timeCards.userId, userId),
        eq(timeCards.tenantId, tenantId),
        gte(timeCards.clockIn, from),
        lte(timeCards.clockIn, to)
      )) as any;
    }
    
    return await query.orderBy(desc(timeCards.clockIn));
  }

  async getAllActiveTimeCards(tenantId: string): Promise<TimeCard[]> {
    return await db
      .select()
      .from(timeCards)
      .where(and(
        eq(timeCards.tenantId, tenantId),
        eq(timeCards.status, "clocked_in" as any)
      ))
      .orderBy(desc(timeCards.clockIn));
  }

  // Locations
  async getAllLocations(tenantId: string): Promise<Location[]> {
    return await db
      .select()
      .from(locations)
      .where(eq(locations.tenantId, tenantId))
      .orderBy(locations.createdAt);
  }

  async getLocation(id: string): Promise<Location | undefined> {
    const [location] = await db.select().from(locations).where(eq(locations.id, id));
    return location || undefined;
  }

  async createLocation(insertLocation: InsertLocation): Promise<Location> {
    const [location] = await db.insert(locations).values(insertLocation).returning();
    return location;
  }

  async updateLocation(id: string, locationData: Partial<Location>): Promise<Location | undefined> {
    const [location] = await db
      .update(locations)
      .set(locationData)
      .where(eq(locations.id, id))
      .returning();
    return location || undefined;
  }
}

export const storage = new DatabaseStorage();
