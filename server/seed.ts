import { db } from "./db";
import { tenants, users, materials, customers } from "@shared/schema";
import bcrypt from "bcrypt";

async function seed() {
  console.log("Seeding database...");

  try {
    // Create default tenant
    const [tenant] = await db.insert(tenants).values({
      name: "Sunset Recycling Center",
      rcNumber: "257758.001",
      subscriptionStatus: "active",
    }).returning();

    console.log("✓ Created tenant:", tenant.name);

    // Create demo users with different roles
    const usersData = [
      {
        username: "admin",
        password: await bcrypt.hash("demo123", 10),
        firstName: "Admin",
        lastName: "User",
        role: "saas_admin" as const,
        tenantId: tenant.id,
      },
      {
        username: "owner",
        password: await bcrypt.hash("demo123", 10),
        firstName: "Carlos",
        lastName: "Martinez",
        role: "rc_owner" as const,
        tenantId: tenant.id,
      },
      {
        username: "manager",
        password: await bcrypt.hash("demo123", 10),
        firstName: "Maria",
        lastName: "Rodriguez",
        role: "rc_manager" as const,
        tenantId: tenant.id,
        managerPin: "1234",
      },
      {
        username: "buyer",
        password: await bcrypt.hash("demo123", 10),
        firstName: "Juan",
        lastName: "Garcia",
        role: "rc_buyer" as const,
        tenantId: tenant.id,
      },
      {
        username: "cashier",
        password: await bcrypt.hash("demo123", 10),
        firstName: "Sofia",
        lastName: "Lopez",
        role: "rc_cashier" as const,
        tenantId: tenant.id,
      },
    ];

    for (const userData of usersData) {
      const [user] = await db.insert(users).values(userData).returning();
      console.log(`✓ Created user: ${user.username} (${user.role})`);
    }

    // Create materials catalog with 2025 CalRecycle rates
    const materialsData = [
      {
        tenantId: tenant.id,
        code: "ALUM",
        name: "Aluminum",
        rate: "1.69",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PET",
        name: "PET Plastic",
        rate: "1.60",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "GLASS",
        name: "Glass",
        rate: "0.10",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "HDPE",
        name: "HDPE Plastic",
        rate: "1.20",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "BI-METAL",
        name: "Bi-Metal",
        rate: "0.59",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
    ];

    for (const materialData of materialsData) {
      const [material] = await db.insert(materials).values(materialData).returning();
      console.log(`✓ Created material: ${material.code} @ $${material.rate}/lb`);
    }

    // Create some sample customers
    const customersData = [
      {
        tenantId: tenant.id,
        firstName: "Tim",
        lastName: "Smith",
        address: "123 Main St",
        city: "Los Angeles",
        state: "CA",
        zip: "90001",
        phone: "555-0101",
        driverLicenseNumber: "X1234567",
        driverLicenseState: "CA",
      },
      {
        tenantId: tenant.id,
        firstName: "Maria",
        lastName: "Garcia",
        address: "456 Oak Ave",
        city: "Los Angeles",
        state: "CA",
        zip: "90002",
        phone: "555-0102",
        driverLicenseNumber: "Y7654321",
        driverLicenseState: "CA",
      },
    ];

    for (const customerData of customersData) {
      const [customer] = await db.insert(customers).values(customerData).returning();
      console.log(`✓ Created customer: ${customer.firstName} ${customer.lastName}`);
    }

    console.log("\n✓ Database seeded successfully!");
    console.log("\nLogin credentials:");
    console.log("  Username: buyer | Password: demo123 (Buyer role)");
    console.log("  Username: cashier | Password: demo123 (Cashier role)");
    console.log("  Username: manager | Password: demo123 (Manager role - PIN: 1234)");
    
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  } finally {
    process.exit(0);
  }
}

seed();
