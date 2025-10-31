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

    // Create complete CalRecycle 2025 materials catalog (52 materials)
    // Source: CalRecycle 2025 Rates Notice + 14 CCR §2530
    const materialsData = [
      // PLASTIC #1 - PETE (Polyethylene Terephthalate)
      {
        tenantId: tenant.id,
        code: "PETE-SW",
        name: "#1 Plastic (PETE) (SW)",
        rate: "1.60",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PETE-SC-SMALL",
        name: "#1 Plastic (PETE) Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PETE-SC-LARGE",
        name: "#1 Plastic (PETE) Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PETE-SP",
        name: "#1 Plastic (PETE) (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // PLASTIC #2 - HDPE CLEAR (High-Density Polyethylene)
      {
        tenantId: tenant.id,
        code: "HDPE-SW",
        name: "#2 Plastic (HDPE Clear) (SW)",
        rate: "0.68",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "HDPE-SC-SMALL",
        name: "#2 Plastic (HDPE Clear) Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "HDPE-SC-LARGE",
        name: "#2 Plastic (HDPE Clear) Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "HDPE-SP",
        name: "#2 Plastic (HDPE Clear) (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // PLASTIC #3 - PVC (Vinyl)
      {
        tenantId: tenant.id,
        code: "PVC-SW",
        name: "#3 Plastic (PVC) (SW)",
        rate: "0.63",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PVC-SC-SMALL",
        name: "#3 Plastic (PVC) Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PVC-SC-LARGE",
        name: "#3 Plastic (PVC) Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PVC-SP",
        name: "#3 Plastic (PVC) (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // PLASTIC #4 - LDPE (Low-Density Polyethylene)
      {
        tenantId: tenant.id,
        code: "LDPE-SW",
        name: "#4 Plastic (LDPE) (SW)",
        rate: "0.63",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "LDPE-SC-SMALL",
        name: "#4 Plastic (LDPE) Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "LDPE-SC-LARGE",
        name: "#4 Plastic (LDPE) Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "LDPE-SP",
        name: "#4 Plastic (LDPE) (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // PLASTIC #5 - PP (Polypropylene)
      {
        tenantId: tenant.id,
        code: "PP-SW",
        name: "#5 Plastic (PP) (SW)",
        rate: "0.63",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PP-SC-SMALL",
        name: "#5 Plastic (PP) Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PP-SC-LARGE",
        name: "#5 Plastic (PP) Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PP-SP",
        name: "#5 Plastic (PP) (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // PLASTIC #6 - PS (Polystyrene)
      {
        tenantId: tenant.id,
        code: "PS-SW",
        name: "#6 Plastic (PS) (SW)",
        rate: "0.63",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PS-SC-SMALL",
        name: "#6 Plastic (PS) Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PS-SC-LARGE",
        name: "#6 Plastic (PS) Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "PS-SP",
        name: "#6 Plastic (PS) (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // PLASTIC #7 - OTHER (Mixed Resins)
      {
        tenantId: tenant.id,
        code: "OTHER-SW",
        name: "#7 Plastic (Other) (SW)",
        rate: "0.63",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "OTHER-SC-SMALL",
        name: "#7 Plastic (Other) Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "OTHER-SC-LARGE",
        name: "#7 Plastic (Other) Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "OTHER-SP",
        name: "#7 Plastic (Other) (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // METAL: ALUMINUM CANS
      {
        tenantId: tenant.id,
        code: "ALUM-SW",
        name: "Aluminum Cans (SW)",
        rate: "1.69",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "ALUM-SC-SMALL",
        name: "Aluminum Cans Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "ALUM-SC-LARGE",
        name: "Aluminum Cans Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "ALUM-SP",
        name: "Aluminum Cans (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // METAL: BI-METAL CANS
      {
        tenantId: tenant.id,
        code: "BI-METAL-SW",
        name: "Bi-Metal Cans (SW)",
        rate: "1.69",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "BI-METAL-SC-SMALL",
        name: "Bi-Metal Cans Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "BI-METAL-SC-LARGE",
        name: "Bi-Metal Cans Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "BI-METAL-SP",
        name: "Bi-Metal Cans (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // GLASS: CRV GLASS
      {
        tenantId: tenant.id,
        code: "GLASS-SW",
        name: "CRV Glass (SW)",
        rate: "0.091",
        basis: "SW" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "GLASS-SC-SMALL",
        name: "CRV Glass Small (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "GLASS-SC-LARGE",
        name: "CRV Glass Large (SC)",
        rate: "0.00",
        basis: "SC" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "GLASS-SP",
        name: "CRV Glass (SP)",
        rate: "0.00",
        basis: "SP" as const,
        smallContainerCrv: "0.05",
        largeContainerCrv: "0.10",
        isActive: true,
      },

      // WDS (Wine & Distilled Spirits) - Flat $0.25/EA rate
      {
        tenantId: tenant.id,
        code: "WDS-BIBOX",
        name: "WDS Bag-in-Box",
        rate: "0.25",
        basis: "SC" as const,
        smallContainerCrv: "0.25",
        largeContainerCrv: "0.25",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "WDS-CARTON",
        name: "WDS Paperboard Carton",
        rate: "0.25",
        basis: "SC" as const,
        smallContainerCrv: "0.25",
        largeContainerCrv: "0.25",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "WDS-BBP",
        name: "WDS-BBP",
        rate: "0.25",
        basis: "SC" as const,
        smallContainerCrv: "0.25",
        largeContainerCrv: "0.25",
        isActive: true,
      },
      {
        tenantId: tenant.id,
        code: "WDS-POUCH",
        name: "WDS-Multi-Layer Pouch",
        rate: "0.25",
        basis: "SC" as const,
        smallContainerCrv: "0.25",
        largeContainerCrv: "0.25",
        isActive: true,
      },
    ];

    for (const materialData of materialsData) {
      const [material] = await db.insert(materials).values(materialData).returning();
      console.log(`✓ Created material: ${material.code} - ${material.name} @ $${material.rate}/${material.basis === 'SC' ? 'EA' : 'lb'}`);
    }

    console.log(`\n✓ Loaded ${materialsData.length} CalRecycle 2025 materials`);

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
