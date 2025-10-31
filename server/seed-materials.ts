import { db } from "./db";
import { tenants, materials } from "@shared/schema";
import { eq } from "drizzle-orm";

async function seedMaterials() {
  console.log("Loading CalRecycle 2025 Materials Catalog...\n");

  try {
    // Get existing tenant
    const [tenant] = await db.select().from(tenants).where(eq(tenants.rcNumber, "257758.001"));
    
    if (!tenant) {
      console.error("❌ No tenant found with RC number 257758.001");
      console.log("Please run the main seed script first: tsx server/seed.ts");
      process.exit(1);
    }

    console.log(`✓ Found tenant: ${tenant.name}`);
    
    // Get existing materials
    const existingMaterials = await db.select().from(materials).where(eq(materials.tenantId, tenant.id));
    console.log(`✓ Found ${existingMaterials.length} existing materials\n`);

    // Create complete CalRecycle 2025 materials catalog (44 materials)
    // Source: CalRecycle 2025 Rates Notice + 14 CCR §2530
    const materialsData = [
      // PLASTIC #1 - PETE (Polyethylene Terephthalate)
      { code: "PETE-SW", name: "#1 Plastic (PETE) (SW)", rate: "1.60", basis: "SW" as const },
      { code: "PETE-SC-SMALL", name: "#1 Plastic (PETE) Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "PETE-SC-LARGE", name: "#1 Plastic (PETE) Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "PETE-SP", name: "#1 Plastic (PETE) (SP)", rate: "0.00", basis: "SP" as const },

      // PLASTIC #2 - HDPE CLEAR
      { code: "HDPE-SW", name: "#2 Plastic (HDPE Clear) (SW)", rate: "0.68", basis: "SW" as const },
      { code: "HDPE-SC-SMALL", name: "#2 Plastic (HDPE Clear) Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "HDPE-SC-LARGE", name: "#2 Plastic (HDPE Clear) Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "HDPE-SP", name: "#2 Plastic (HDPE Clear) (SP)", rate: "0.00", basis: "SP" as const },

      // PLASTIC #3 - PVC
      { code: "PVC-SW", name: "#3 Plastic (PVC) (SW)", rate: "0.63", basis: "SW" as const },
      { code: "PVC-SC-SMALL", name: "#3 Plastic (PVC) Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "PVC-SC-LARGE", name: "#3 Plastic (PVC) Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "PVC-SP", name: "#3 Plastic (PVC) (SP)", rate: "0.00", basis: "SP" as const },

      // PLASTIC #4 - LDPE
      { code: "LDPE-SW", name: "#4 Plastic (LDPE) (SW)", rate: "0.63", basis: "SW" as const },
      { code: "LDPE-SC-SMALL", name: "#4 Plastic (LDPE) Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "LDPE-SC-LARGE", name: "#4 Plastic (LDPE) Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "LDPE-SP", name: "#4 Plastic (LDPE) (SP)", rate: "0.00", basis: "SP" as const },

      // PLASTIC #5 - PP
      { code: "PP-SW", name: "#5 Plastic (PP) (SW)", rate: "0.63", basis: "SW" as const },
      { code: "PP-SC-SMALL", name: "#5 Plastic (PP) Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "PP-SC-LARGE", name: "#5 Plastic (PP) Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "PP-SP", name: "#5 Plastic (PP) (SP)", rate: "0.00", basis: "SP" as const },

      // PLASTIC #6 - PS
      { code: "PS-SW", name: "#6 Plastic (PS) (SW)", rate: "0.63", basis: "SW" as const },
      { code: "PS-SC-SMALL", name: "#6 Plastic (PS) Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "PS-SC-LARGE", name: "#6 Plastic (PS) Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "PS-SP", name: "#6 Plastic (PS) (SP)", rate: "0.00", basis: "SP" as const },

      // PLASTIC #7 - OTHER
      { code: "OTHER-SW", name: "#7 Plastic (Other) (SW)", rate: "0.63", basis: "SW" as const },
      { code: "OTHER-SC-SMALL", name: "#7 Plastic (Other) Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "OTHER-SC-LARGE", name: "#7 Plastic (Other) Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "OTHER-SP", name: "#7 Plastic (Other) (SP)", rate: "0.00", basis: "SP" as const },

      // METAL: ALUMINUM
      { code: "ALUM-SW", name: "Aluminum Cans (SW)", rate: "1.69", basis: "SW" as const },
      { code: "ALUM-SC-SMALL", name: "Aluminum Cans Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "ALUM-SC-LARGE", name: "Aluminum Cans Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "ALUM-SP", name: "Aluminum Cans (SP)", rate: "0.00", basis: "SP" as const },

      // METAL: BI-METAL
      { code: "BI-METAL-SW", name: "Bi-Metal Cans (SW)", rate: "1.69", basis: "SW" as const },
      { code: "BI-METAL-SC-SMALL", name: "Bi-Metal Cans Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "BI-METAL-SC-LARGE", name: "Bi-Metal Cans Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "BI-METAL-SP", name: "Bi-Metal Cans (SP)", rate: "0.00", basis: "SP" as const },

      // GLASS
      { code: "GLASS-SW", name: "CRV Glass (SW)", rate: "0.091", basis: "SW" as const },
      { code: "GLASS-SC-SMALL", name: "CRV Glass Small (SC)", rate: "0.00", basis: "SC" as const },
      { code: "GLASS-SC-LARGE", name: "CRV Glass Large (SC)", rate: "0.00", basis: "SC" as const },
      { code: "GLASS-SP", name: "CRV Glass (SP)", rate: "0.00", basis: "SP" as const },

      // WDS (Wine & Distilled Spirits) - Flat $0.25/EA
      { code: "WDS-BIBOX", name: "WDS Bag-in-Box", rate: "0.25", basis: "SC" as const, smallCrv: "0.25", largeCrv: "0.25" },
      { code: "WDS-CARTON", name: "WDS Paperboard Carton", rate: "0.25", basis: "SC" as const, smallCrv: "0.25", largeCrv: "0.25" },
      { code: "WDS-BBP", name: "WDS-BBP", rate: "0.25", basis: "SC" as const, smallCrv: "0.25", largeCrv: "0.25" },
      { code: "WDS-POUCH", name: "WDS-Multi-Layer Pouch", rate: "0.25", basis: "SC" as const, smallCrv: "0.25", largeCrv: "0.25" },
    ];

    // Upsert materials: update existing, insert new
    let inserted = 0;
    let updated = 0;
    
    for (const mat of materialsData) {
      const existing = existingMaterials.find(m => m.code === mat.code);
      
      if (existing) {
        // Update existing material
        await db.update(materials)
          .set({
            name: mat.name,
            rate: mat.rate,
            basis: mat.basis,
            smallContainerCrv: mat.smallCrv || "0.05",
            largeContainerCrv: mat.largeCrv || "0.10",
            isActive: true,
          })
          .where(eq(materials.id, existing.id));
        
        console.log(`  ↻ ${mat.code.padEnd(20)} ${mat.name.padEnd(40)} $${mat.rate.padStart(6)}/${mat.basis === 'SC' ? 'EA' : 'lb'} (updated)`);
        updated++;
      } else {
        // Insert new material
        await db.insert(materials).values({
          tenantId: tenant.id,
          code: mat.code,
          name: mat.name,
          rate: mat.rate,
          basis: mat.basis,
          smallContainerCrv: mat.smallCrv || "0.05",
          largeContainerCrv: mat.largeCrv || "0.10",
          isActive: true,
        });
        
        console.log(`  ✓ ${mat.code.padEnd(20)} ${mat.name.padEnd(40)} $${mat.rate.padStart(6)}/${mat.basis === 'SC' ? 'EA' : 'lb'} (new)`);
        inserted++;
      }
    }

    console.log(`\n✅ Successfully loaded CalRecycle 2025 materials!`);
    console.log(`   • ${updated} materials updated`);
    console.log(`   • ${inserted} new materials added`);
    console.log("\nMaterials Breakdown:");
    console.log("  • 7 Plastic types (#1-#7) × 4 variants (SW/SC Small/SC Large/SP) = 28");
    console.log("  • Aluminum Cans × 4 variants = 4");
    console.log("  • Bi-Metal Cans × 4 variants = 4");
    console.log("  • CRV Glass × 4 variants = 4");
    console.log("  • WDS (Wine & Spirits) containers = 4");
    console.log("  • Total: 44 materials\n");

  } catch (error) {
    console.error("❌ Error loading materials:", error);
    throw error;
  } finally {
    process.exit(0);
  }
}

seedMaterials();
