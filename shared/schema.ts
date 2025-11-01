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
  "check",
  "paypal",
  "venmo"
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
  "user_action",
  "location_action",
  "drawer_open",
  "drawer_close"
]);

export const cashDrawerStatus = pgEnum("cash_drawer_status", [
  "open",
  "closed"
]);

export const timeCardStatus = pgEnum("time_card_status", [
  "clocked_in",
  "on_break",
  "clocked_out"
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
  hasCashDrawerAccess: boolean("has_cash_drawer_access").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  activeSessionId: varchar("active_session_id"), // For concurrent login prevention
  lastActiveAt: timestamp("last_active_at"), // Session heartbeat timestamp
  activeDeviceInfo: text("active_device_info"), // Browser/device fingerprint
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
  paypalTransactionId: text("paypal_transaction_id"), // PayPal payout batch ID
  venmoTransactionId: text("venmo_transaction_id"), // Venmo confirmation reference
  customerPaymentIdentifier: text("customer_payment_identifier"), // Email/phone for e-payment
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

export const cashDrawers = pgTable("cash_drawers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  status: cashDrawerStatus("status").notNull().default("open"),
  startingCash: decimal("starting_cash", { precision: 10, scale: 2 }).notNull().default("0"),
  expectedCash: decimal("expected_cash", { precision: 10, scale: 2 }).notNull().default("0"),
  actualCash: decimal("actual_cash", { precision: 10, scale: 2 }),
  shortage: decimal("shortage", { precision: 10, scale: 2 }),
  notes: text("notes"),
  openedAt: timestamp("opened_at").notNull().defaultNow(),
  closedAt: timestamp("closed_at"),
  closedBy: varchar("closed_by").references(() => users.id),
}, (table) => ({
  tenantIdx: index("cash_drawers_tenant_idx").on(table.tenantId),
  userIdx: index("cash_drawers_user_idx").on(table.userId),
  statusIdx: index("cash_drawers_status_idx").on(table.status),
  openedIdx: index("cash_drawers_opened_idx").on(table.openedAt),
}));

export const cashDrawerTransactions = pgTable("cash_drawer_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  drawerId: varchar("drawer_id").references(() => cashDrawers.id, { onDelete: "cascade" }).notNull(),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  type: text("type").notNull(), // "ticket_payment", "starting_cash", "adjustment", "cash_in", "cash_out"
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  ticketId: varchar("ticket_id").references(() => tickets.id),
  description: text("description"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  drawerIdx: index("cash_drawer_transactions_drawer_idx").on(table.drawerId),
  tenantIdx: index("cash_drawer_transactions_tenant_idx").on(table.tenantId),
  typeIdx: index("cash_drawer_transactions_type_idx").on(table.type),
}));

export const timeCards = pgTable("time_cards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  status: timeCardStatus("status").notNull().default("clocked_in"),
  clockIn: timestamp("clock_in").notNull().defaultNow(),
  clockOut: timestamp("clock_out"),
  breakStart: timestamp("break_start"),
  breakEnd: timestamp("break_end"),
  breakDuration: integer("break_duration").default(0), // Total break time in minutes
  totalHours: decimal("total_hours", { precision: 10, scale: 2 }),
  breakTaken: boolean("break_taken").notNull().default(false), // Whether 30-min break was taken
  breakCompliant: boolean("break_compliant").notNull().default(true), // California law compliance
  breakWarningShown: boolean("break_warning_shown").notNull().default(false), // Warning shown at 4.5 hours
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  tenantIdx: index("time_cards_tenant_idx").on(table.tenantId),
  userIdx: index("time_cards_user_idx").on(table.userId),
  statusIdx: index("time_cards_status_idx").on(table.status),
  clockInIdx: index("time_cards_clock_in_idx").on(table.clockIn),
}));

export const locations = pgTable("locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  name: text("name").notNull(),
  address: text("address"),
  city: text("city"),
  state: text("state").notNull().default("CA"),
  zip: text("zip"),
  rcNumberSuffix: text("rc_number_suffix").notNull(), // e.g., "001", "002" for 257758.001, 257758.002
  active: boolean("active").notNull().default(true),
  monthlyTicketCount: integer("monthly_ticket_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  tenantIdx: index("locations_tenant_idx").on(table.tenantId),
  activeIdx: index("locations_active_idx").on(table.active),
}));

export const paymentSettings = pgTable("payment_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull().unique(), // One settings record per tenant
  paypalEnabled: boolean("paypal_enabled").notNull().default(false),
  paypalAccountEmail: text("paypal_account_email"),
  paypalClientId: text("paypal_client_id"),
  paypalSecretKey: text("paypal_secret_key"),
  venmoEnabled: boolean("venmo_enabled").notNull().default(false),
  venmoAccountUsername: text("venmo_account_username"),
  epayThreshold: decimal("epay_threshold", { precision: 10, scale: 2 }).notNull().default("20.00"), // Tickets over this amount show e-pay options
  defaultCash: boolean("default_cash").notNull().default(true), // Always show cash option first
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  tenantIdx: index("payment_settings_tenant_idx").on(table.tenantId),
}));

export const printerSettings = pgTable("printer_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  userId: varchar("user_id").references(() => users.id), // Optional: printer can be user-specific or tenant-wide
  printerName: text("printer_name").notNull(),
  printerMacAddress: text("printer_mac_address"), // For Bluetooth pairing
  printerIpAddress: text("printer_ip_address"), // For network printers
  printerType: text("printer_type").notNull().default("star_mc3"), // star_mc3, star_tsp, etc.
  connectionMethod: text("connection_method").notNull().default("webprnt"), // webprnt, cloudprnt, bluetooth
  isPaired: boolean("is_paired").notNull().default(false),
  isDefault: boolean("is_default").notNull().default(false), // Default printer for this tenant/user
  lastPrintedAt: timestamp("last_printed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  tenantIdx: index("printer_settings_tenant_idx").on(table.tenantId),
  userIdx: index("printer_settings_user_idx").on(table.userId),
}));

export const paymentTransactions = pgTable("payment_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  ticketId: varchar("ticket_id").references(() => tickets.id).notNull(),
  paymentMethod: paymentMethod("payment_method").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  paypalPayoutId: text("paypal_payout_id"), // PayPal batch payout item ID
  paypalPayoutBatchId: text("paypal_payout_batch_id"), // PayPal batch ID
  paypalFee: decimal("paypal_fee", { precision: 10, scale: 2 }).default("0.25"), // Always $0.25 for US domestic
  paypalRecipientEmail: text("paypal_recipient_email"),
  venmoUsername: text("venmo_username"),
  venmoConfirmedBy: varchar("venmo_confirmed_by").references(() => users.id), // User who manually confirmed Venmo payment
  status: text("status").notNull().default("pending"), // pending, completed, failed, refunded
  errorMessage: text("error_message"),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
}, (table) => ({
  tenantIdx: index("payment_transactions_tenant_idx").on(table.tenantId),
  ticketIdx: index("payment_transactions_ticket_idx").on(table.ticketId),
  statusIdx: index("payment_transactions_status_idx").on(table.status),
  createdIdx: index("payment_transactions_created_idx").on(table.createdAt),
}));

export const stripeUsageCharges = pgTable("stripe_usage_charges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  chargeDate: timestamp("charge_date").notNull(), // Date of the daily charge
  payoutCount: integer("payout_count").notNull().default(0), // Number of PayPal payouts that day
  totalFee: decimal("total_fee", { precision: 10, scale: 2 }).notNull(), // $0.10 * payoutCount
  stripeChargeId: text("stripe_charge_id"), // Stripe charge/invoice ID
  status: text("status").notNull().default("pending"), // pending, charged, failed
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  processedAt: timestamp("processed_at"),
}, (table) => ({
  tenantIdx: index("stripe_usage_charges_tenant_idx").on(table.tenantId),
  chargeDateIdx: index("stripe_usage_charges_charge_date_idx").on(table.chargeDate),
  statusIdx: index("stripe_usage_charges_status_idx").on(table.status),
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
  locations: many(locations),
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

export const cashDrawersRelations = relations(cashDrawers, ({ one, many }) => ({
  tenant: one(tenants, {
    fields: [cashDrawers.tenantId],
    references: [tenants.id],
  }),
  user: one(users, {
    fields: [cashDrawers.userId],
    references: [users.id],
  }),
  closedByUser: one(users, {
    fields: [cashDrawers.closedBy],
    references: [users.id],
  }),
  transactions: many(cashDrawerTransactions),
}));

export const cashDrawerTransactionsRelations = relations(cashDrawerTransactions, ({ one }) => ({
  drawer: one(cashDrawers, {
    fields: [cashDrawerTransactions.drawerId],
    references: [cashDrawers.id],
  }),
  tenant: one(tenants, {
    fields: [cashDrawerTransactions.tenantId],
    references: [tenants.id],
  }),
  ticket: one(tickets, {
    fields: [cashDrawerTransactions.ticketId],
    references: [tickets.id],
  }),
  createdByUser: one(users, {
    fields: [cashDrawerTransactions.createdBy],
    references: [users.id],
  }),
}));

export const timeCardsRelations = relations(timeCards, ({ one }) => ({
  tenant: one(tenants, {
    fields: [timeCards.tenantId],
    references: [tenants.id],
  }),
  user: one(users, {
    fields: [timeCards.userId],
    references: [users.id],
  }),
}));

export const locationsRelations = relations(locations, ({ one }) => ({
  tenant: one(tenants, {
    fields: [locations.tenantId],
    references: [tenants.id],
  }),
}));

export const paymentSettingsRelations = relations(paymentSettings, ({ one }) => ({
  tenant: one(tenants, {
    fields: [paymentSettings.tenantId],
    references: [tenants.id],
  }),
}));

export const printerSettingsRelations = relations(printerSettings, ({ one }) => ({
  tenant: one(tenants, {
    fields: [printerSettings.tenantId],
    references: [tenants.id],
  }),
  user: one(users, {
    fields: [printerSettings.userId],
    references: [users.id],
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
export const insertCashDrawerSchema = createInsertSchema(cashDrawers).omit({ id: true, openedAt: true, closedAt: true });
export const insertCashDrawerTransactionSchema = createInsertSchema(cashDrawerTransactions).omit({ id: true, createdAt: true });
export const insertTimeCardSchema = createInsertSchema(timeCards).omit({ id: true, createdAt: true, clockIn: true });
export const insertLocationSchema = createInsertSchema(locations).omit({ id: true, createdAt: true });
export const insertPaymentSettingsSchema = createInsertSchema(paymentSettings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPrinterSettingsSchema = createInsertSchema(printerSettings).omit({ id: true, createdAt: true, updatedAt: true, lastPrintedAt: true });
export const insertPaymentTransactionSchema = createInsertSchema(paymentTransactions).omit({ id: true, createdAt: true, completedAt: true });
export const insertStripeUsageChargeSchema = createInsertSchema(stripeUsageCharges).omit({ id: true, createdAt: true, processedAt: true });

// Admin-specific schemas for user/location management
export const insertUserAdminSchema = z.object({
  username: z.string().min(3).max(50),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  role: z.enum(["rc_owner", "rc_manager", "rc_buyer", "rc_cashier"]),
  managerPin: z.string().length(4).optional(),
  hasCashDrawerAccess: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateUserAdminSchema = z.object({
  username: z.string().min(3).max(50).optional(),
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  role: z.enum(["rc_owner", "rc_manager", "rc_buyer", "rc_cashier"]).optional(),
  managerPin: z.string().length(4).nullable().optional(),
  hasCashDrawerAccess: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const updateUserPasswordSchema = z.object({
  newPassword: z.string().min(8),
});

export const insertLocationAdminSchema = z.object({
  name: z.string().min(1),
  address: z.string().default(""),
  city: z.string().default(""),
  state: z.string().default("CA"),
  zip: z.string().default(""),
  rcNumberSuffix: z.string().min(1),
  active: z.boolean().default(true),
});

export const updateLocationSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  rcNumberSuffix: z.string().optional(),
  active: z.boolean().optional(),
});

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

export type CashDrawer = typeof cashDrawers.$inferSelect;
export type InsertCashDrawer = z.infer<typeof insertCashDrawerSchema>;

export type CashDrawerTransaction = typeof cashDrawerTransactions.$inferSelect;
export type InsertCashDrawerTransaction = z.infer<typeof insertCashDrawerTransactionSchema>;

export type TimeCard = typeof timeCards.$inferSelect;
export type InsertTimeCard = z.infer<typeof insertTimeCardSchema>;

export type Location = typeof locations.$inferSelect;
export type InsertLocation = z.infer<typeof insertLocationSchema>;

export type PaymentSettings = typeof paymentSettings.$inferSelect;
export type InsertPaymentSettings = z.infer<typeof insertPaymentSettingsSchema>;

export type PrinterSettings = typeof printerSettings.$inferSelect;
export type InsertPrinterSettings = z.infer<typeof insertPrinterSettingsSchema>;

export type PaymentTransaction = typeof paymentTransactions.$inferSelect;
export type InsertPaymentTransaction = z.infer<typeof insertPaymentTransactionSchema>;

export type StripeUsageCharge = typeof stripeUsageCharges.$inferSelect;
export type InsertStripeUsageCharge = z.infer<typeof insertStripeUsageChargeSchema>;

// Extended types for frontend use
export type TicketWithDetails = Ticket & {
  customer: Customer;
  buyer: User;
  cashier?: User | null;
  lines: (TicketLine & { material: Material })[];
};
