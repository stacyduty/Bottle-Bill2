import type { Material } from "@shared/schema";

export interface MaterialGroup {
  id: string;
  name: string;
  displayName: string;
  materials: Material[];
  count: number;
}

/**
 * Get the primary category for a material based on its code
 */
export function getPrimaryCategory(code: string): string {
  const upper = code.toUpperCase();
  
  if (upper.startsWith("PETE") || upper.startsWith("HDPE") || upper.startsWith("PVC") ||
      upper.startsWith("LDPE") || upper.startsWith("PP") || upper.startsWith("PS") ||
      upper.startsWith("OTHER")) {
    return "CRV_PLASTIC";
  }
  
  if (upper.startsWith("ALUM")) {
    return "CRV_ALUM";
  }
  
  if (upper.startsWith("BI-METAL")) {
    return "CRV_BIMETAL";
  }
  
  if (upper.startsWith("GLASS")) {
    return "CRV_GLASS";
  }
  
  if (upper.startsWith("WDS")) {
    return "WDS";
  }
  
  return "OTHER";
}

/**
 * Get the subcategory for plastics (by resin number)
 */
export function getPlasticSubcategory(code: string): string | null {
  const upper = code.toUpperCase();
  
  if (upper.startsWith("PETE")) return "PLASTIC_1";
  if (upper.startsWith("HDPE")) return "PLASTIC_2";
  if (upper.startsWith("PVC")) return "PLASTIC_3";
  if (upper.startsWith("LDPE")) return "PLASTIC_4";
  if (upper.startsWith("PP")) return "PLASTIC_5";
  if (upper.startsWith("PS")) return "PLASTIC_6";
  if (upper.startsWith("OTHER")) return "PLASTIC_7";
  
  return null;
}

/**
 * Get display name for a category
 */
export function getCategoryDisplayName(categoryId: string): string {
  const names: Record<string, string> = {
    CRV_PLASTIC: "CRV Plastic",
    CRV_ALUM: "CRV Aluminum",
    CRV_BIMETAL: "CRV Bimetal",
    CRV_GLASS: "CRV Glass",
    WDS: "WDS",
    OTHER: "Other",
    PLASTIC_1: "#1 PETE",
    PLASTIC_2: "#2 HDPE",
    PLASTIC_3: "#3 PVC",
    PLASTIC_4: "#4 LDPE",
    PLASTIC_5: "#5 PP",
    PLASTIC_6: "#6 PS",
    PLASTIC_7: "#7 Other",
  };
  
  return names[categoryId] || categoryId;
}

/**
 * Group materials by primary category
 */
export function groupMaterialsByCategory(materials: Material[]): MaterialGroup[] {
  const categoryMap = new Map<string, Material[]>();
  
  // Group materials by category
  materials.forEach((material) => {
    const category = getPrimaryCategory(material.code);
    const existing = categoryMap.get(category) || [];
    existing.push(material);
    categoryMap.set(category, existing);
  });
  
  // Convert to MaterialGroup array
  const groups: MaterialGroup[] = [];
  const categoryOrder = ["CRV_ALUM", "CRV_PLASTIC", "CRV_GLASS", "CRV_BIMETAL", "WDS", "OTHER"];
  
  categoryOrder.forEach((categoryId) => {
    const categoryMaterials = categoryMap.get(categoryId) || [];
    if (categoryMaterials.length > 0) {
      groups.push({
        id: categoryId,
        name: categoryId,
        displayName: getCategoryDisplayName(categoryId),
        materials: categoryMaterials.sort((a, b) => a.code.localeCompare(b.code)),
        count: categoryMaterials.length,
      });
    }
  });
  
  return groups;
}

/**
 * Group plastic materials by resin number (1-7)
 */
export function groupPlasticsByResin(plasticMaterials: Material[]): MaterialGroup[] {
  const resinMap = new Map<string, Material[]>();
  
  // Group plastics by resin number
  plasticMaterials.forEach((material) => {
    const subcategory = getPlasticSubcategory(material.code);
    if (subcategory) {
      const existing = resinMap.get(subcategory) || [];
      existing.push(material);
      resinMap.set(subcategory, existing);
    }
  });
  
  // Convert to MaterialGroup array
  const groups: MaterialGroup[] = [];
  const resinOrder = ["PLASTIC_1", "PLASTIC_2", "PLASTIC_3", "PLASTIC_4", "PLASTIC_5", "PLASTIC_6", "PLASTIC_7"];
  
  resinOrder.forEach((resinId) => {
    const resinMaterials = resinMap.get(resinId) || [];
    if (resinMaterials.length > 0) {
      groups.push({
        id: resinId,
        name: resinId,
        displayName: getCategoryDisplayName(resinId),
        materials: resinMaterials.sort((a, b) => a.code.localeCompare(b.code)),
        count: resinMaterials.length,
      });
    }
  });
  
  return groups;
}

/**
 * Get all material groups with optional plastic sub-grouping
 */
export function getAllMaterialGroups(
  materials: Material[],
  expandPlastics = false
): MaterialGroup[] {
  if (!expandPlastics) {
    return groupMaterialsByCategory(materials);
  }
  
  // Get primary groups
  const primaryGroups = groupMaterialsByCategory(materials);
  
  // Find plastic group and expand it
  const result: MaterialGroup[] = [];
  
  primaryGroups.forEach((group) => {
    if (group.id === "CRV_PLASTIC" && expandPlastics) {
      // Replace with sub-groups
      const plasticSubgroups = groupPlasticsByResin(group.materials);
      result.push(...plasticSubgroups);
    } else {
      result.push(group);
    }
  });
  
  return result;
}
