import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import { 
  pgTable, 
  text, 
  varchar, 
  integer, 
  decimal, 
  timestamp, 
  boolean,
  pgEnum,
  index
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const userRole = pgEnum("user_role", [
  "saas_admin",
  "rc_owner", 
  "rc_manager",
  "rc_buyer",
  "rc_cashier"
]);

export const ticketStatus = pgEnum("ticket_status", [
  "parked",
  "completed",
  "voided"
]);

export const paymentMethod = pgEnum("payment_method", [
  "cash",
  "check"
]);

export const materialBasis = pgEnum("material_basis", [
  "SW", // Scrap Weight
  "SC", // Small Container $0.05 / Large Container $0.10
  "SP"  // Special Processing $0
]);

export const auditCategory = pgEnum("audit_category", [
  "ticket_park",
  "ticket_pay",
  "ticket_void",
  "ticket_clone",
  "material_update",
  "shipment_create",
  "user_action"
]);

// Tables
export const subscriptionStatus = pgEnum("subscription_status", [
  "trial",
  "active",
  "past_due",
  "canceled",
  "paused"
]);

export const tenants = pgTable("tenants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  rcNumber: text("rc_number").notNull().unique(), // CalRecycle RC number like "257758.001"
  stripeCustomerId: text("stripe_customer_id").unique(),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
  subscriptionStatus: subscriptionStatus("subscription_status").notNull().default("trial"),
  subscriptionStartDate: timestamp("subscription_start_date").defaultNow(),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  ticketCount: integer("ticket_count").notNull().default(0), // Current month ticket count
  ticketLimit: integer("ticket_limit").notNull().default(1500), // Base plan includes 1500 tickets
  testDataCleared: boolean("test_data_cleared").notNull().default(false), // One-time flag
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  role: userRole("role").notNull(),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  managerPin: text("manager_pin"), // Only for managers
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  zip: text("zip"),
  phone: text("phone"),
  email: text("email"),
  driverLicenseNumber: text("driver_license_number"),
  driverLicenseState: text("driver_license_state").default("CA"),
  driverLicenseImage: text("driver_license_image"), // Base64 or URL
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastVisit: timestamp("last_visit"),
}, (table) => ({
  tenantIdx: index("customers_tenant_idx").on(table.tenantId),
  dlIdx: index("customers_dl_idx").on(table.driverLicenseNumber),
}));

export const materials = pgTable("materials", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  code: text("code").notNull(), // ALUM, PET, GLASS, HDPE, etc.
  name: text("name").notNull(),
  rate: decimal("rate", { precision: 10, scale: 3 }).notNull(), // $/lb for SW (3 decimals for $0.091 glass rate)
  basis: materialBasis("basis").notNull(),
  smallContainerCrv: decimal("small_container_crv", { precision: 4, scale: 3 }).default("0.05"), // $0.05
  largeContainerCrv: decimal("large_container_crv", { precision: 4, scale: 3 }).default("0.10"), // $0.10
  isActive: boolean("is_active").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  tenantIdx: index("materials_tenant_idx").on(table.tenantId),
}));

export const tickets = pgTable("tickets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticketNumber: integer("ticket_number").notNull(), // Auto-incrementing display number
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  customerId: varchar("customer_id").references(() => customers.id).notNull(),
  buyerId: varchar("buyer_id").references(() => users.id).notNull(),
  cashierId: varchar("cashier_id").references(() => users.id),
  status: ticketStatus("status").notNull().default("parked"),
  buyerSignature: text("buyer_signature"), // Base64 PNG image
  cashierSignature: text("cashier_signature"),
  paymentMethod: paymentMethod("payment_method"),
  paymentAmount: decimal("payment_amount", { precision: 10, scale: 2 }),
  checkNumber: text("check_number"),
  voidReason: text("void_reason"),
  voidedBy: varchar("voided_by").references(() => users.id),
  voidedAt: timestamp("voided_at"),
  clonedFrom: varchar("cloned_from"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
}, (table) => ({
  tenantIdx: index("tickets_tenant_idx").on(table.tenantId),
  statusIdx: index("tickets_status_idx").on(table.status),
  createdIdx: index("tickets_created_idx").on(table.createdAt),
  customerIdx: index("tickets_customer_idx").on(table.customerId),
}));

export const ticketLines = pgTable("ticket_lines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticketId: varchar("ticket_id").references(() => tickets.id, { onDelete: "cascade" }).notNull(),
  materialId: varchar("material_id").references(() => materials.id).notNull(),
  grossWeight: decimal("gross_weight", { precision: 10, scale: 2 }).notNull(),
  tareWeight: decimal("tare_weight", { precision: 10, scale: 2 }).notNull(),
  netWeight: decimal("net_weight", { precision: 10, scale: 2 }).notNull(),
  smallContainers: integer("small_containers").default(0),
  largeContainers: integer("large_containers").default(0),
  scrapAmount: decimal("scrap_amount", { precision: 10, scale: 2 }).notNull(), // SW calculation
  containerAmount: decimal("container_amount", { precision: 10, scale: 2 }).notNull(), // SC calculation
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  ticketIdx: index("ticket_lines_ticket_idx").on(table.ticketId),
}));

export const shipments = pgTable("shipments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  materialId: varchar("material_id").references(() => materials.id).notNull(),
  totalWeight: decimal("total_weight", { precision: 10, scale: 2 }).notNull(),
  contaminationPercent: decimal("contamination_percent", { precision: 5, scale: 2 }).default("0"),
  moisturePercent: decimal("moisture_percent", { precision: 5, scale: 2 }).default("0"),
  netWeight: decimal("net_weight", { precision: 10, scale: 2 }).notNull(), // After contamination/moisture
  reimbursementAmount: decimal("reimbursement_amount", { precision: 10, scale: 2 }).notNull(),
  shipmentDate: timestamp("shipment_date").notNull(),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  tenantIdx: index("shipments_tenant_idx").on(table.tenantId),
  dateIdx: index("shipments_date_idx").on(table.shipmentDate),
}));

export const auditTrail = pgTable("audit_trail", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  category: auditCategory("category").notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(), // "ticket", "material", "shipment"
  entityId: varchar("entity_id").notNull(),
  details: text("details"), // JSON string with additional context
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  tenantIdx: index("audit_trail_tenant_idx").on(table.tenantId),
  createdIdx: index("audit_trail_created_idx").on(table.createdAt),
  categoryIdx: index("audit_trail_category_idx").on(table.category),
}));

export const invoices = pgTable("invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  stripeInvoiceId: text("stripe_invoice_id").unique().notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("usd"),
  status: text("status").notNull(), // draft, open, paid, void
  description: text("description"),
  periodStart: timestamp("period_start"),
  periodEnd: timestamp("period_end"),
  dueDate: timestamp("due_date"),
  paidAt: timestamp("paid_at"),
  invoiceUrl: text("invoice_url"),
  invoicePdf: text("invoice_pdf"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  tenantIdx: index("invoices_tenant_idx").on(table.tenantId),
  createdIdx: index("invoices_created_idx").on(table.createdAt),
}));

// Relations
export const tenantsRelations = relations(tenants, ({ many }) => ({
  users: many(users),
  customers: many(customers),
  materials: many(materials),
  tickets: many(tickets),
  shipments: many(shipments),
  auditTrail: many(auditTrail),
  invoices: many(invoices),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [users.tenantId],
    references: [tenants.id],
  }),
  ticketsAsBuyer: many(tickets, { relationName: "buyer" }),
  ticketsAsCashier: many(tickets, { relationName: "cashier" }),
  voidedTickets: many(tickets, { relationName: "voider" }),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [customers.tenantId],
    references: [tenants.id],
  }),
  tickets: many(tickets),
}));

export const materialsRelations = relations(materials, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [materials.tenantId],
    references: [tenants.id],
  }),
  ticketLines: many(ticketLines),
  shipments: many(shipments),
}));

export const ticketsRelations = relations(tickets, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [tickets.tenantId],
    references: [tenants.id],
  }),
  customer: one(customers, {
    fields: [tickets.customerId],
    references: [customers.id],
  }),
  buyer: one(users, {
    fields: [tickets.buyerId],
    references: [users.id],
    relationName: "buyer",
  }),
  cashier: one(users, {
    fields: [tickets.cashierId],
    references: [users.id],
    relationName: "cashier",
  }),
  voidedByUser: one(users, {
    fields: [tickets.voidedBy],
    references: [users.id],
    relationName: "voider",
  }),
  lines: many(ticketLines),
}));

export const ticketLinesRelations = relations(ticketLines, ({ one }) => ({
  ticket: one(tickets, {
    fields: [ticketLines.ticketId],
    references: [tickets.id],
  }),
  material: one(materials, {
    fields: [ticketLines.materialId],
    references: [materials.id],
  }),
}));

export const shipmentsRelations = relations(shipments, ({ one }) => ({
  tenant: one(tenants, {
    fields: [shipments.tenantId],
    references: [tenants.id],
  }),
  material: one(materials, {
    fields: [shipments.materialId],
    references: [materials.id],
  }),
  createdByUser: one(users, {
    fields: [shipments.createdBy],
    references: [users.id],
  }),
}));

export const auditTrailRelations = relations(auditTrail, ({ one }) => ({
  tenant: one(tenants, {
    fields: [auditTrail.tenantId],
    references: [tenants.id],
  }),
  user: one(users, {
    fields: [auditTrail.userId],
    references: [users.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  tenant: one(tenants, {
    fields: [invoices.tenantId],
    references: [tenants.id],
  }),
}));

// Zod Schemas
export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true, lastVisit: true });
export const insertMaterialSchema = createInsertSchema(materials).omit({ id: true, updatedAt: true });
export const insertTicketSchema = createInsertSchema(tickets).omit({ 
  id: true, 
  ticketNumber: true, 
  createdAt: true, 
  completedAt: true,
  voidedAt: true
});
export const insertTicketLineSchema = createInsertSchema(ticketLines).omit({ id: true, createdAt: true });
export const insertShipmentSchema = createInsertSchema(shipments).omit({ id: true, createdAt: true });
export const insertAuditTrailSchema = createInsertSchema(auditTrail).omit({ id: true, createdAt: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, createdAt: true });

// Types
export type Tenant = typeof tenants.$inferSelect;
export type InsertTenant = z.infer<typeof insertTenantSchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;

export type Material = typeof materials.$inferSelect;
export type InsertMaterial = z.infer<typeof insertMaterialSchema>;

export type Ticket = typeof tickets.$inferSelect;
export type InsertTicket = z.infer<typeof insertTicketSchema>;

export type TicketLine = typeof ticketLines.$inferSelect;
export type InsertTicketLine = z.infer<typeof insertTicketLineSchema>;

export type Shipment = typeof shipments.$inferSelect;
export type InsertShipment = z.infer<typeof insertShipmentSchema>;

export type AuditTrail = typeof auditTrail.$inferSelect;
export type InsertAuditTrail = z.infer<typeof insertAuditTrailSchema>;

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;

// Extended types for frontend use
export type TicketWithDetails = Ticket & {
  customer: Customer;
  buyer: User;
  cashier?: User | null;
  lines: (TicketLine & { material: Material })[];
};
