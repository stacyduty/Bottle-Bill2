import cron from "node-cron";
import type { IStorage } from "./storage";

/**
 * Initialize all cron jobs for the application
 */
export function initializeCronJobs(storage: IStorage) {
  // Midnight Cash Drawer Auto-Reset (runs at 00:00 every day)
  cron.schedule("0 0 * * *", async () => {
    console.log("[CRON] Running midnight cash drawer auto-reset...");
    
    try {
      // Get all tenants (assuming we need to check all tenants)
      // For now, we'll just close any open drawers without tenant filtering
      // In a multi-tenant system, this would iterate through each tenant
      
      const tenantId = "1"; // TODO: Make this work for all tenants when multi-tenant is implemented
      
      // Get active drawer for this tenant
      const activeDrawer = await storage.getActiveCashDrawerForTenant(tenantId);
      
      if (activeDrawer) {
        console.log(`[CRON] Auto-closing drawer ${activeDrawer.id} for midnight reset`);
        
        // Auto-close the drawer with expected cash as actual cash (assume no shortage)
        const shortage = "0.00";
        await storage.updateCashDrawer(activeDrawer.id, {
          status: "closed",
          actualCash: activeDrawer.expectedCash,
          shortage: shortage,
          notes: "Auto-closed at midnight (system rollover)",
          closedBy: activeDrawer.userId,
          closedAt: new Date(),
        });
        
        // Create audit log for the auto-close
        await storage.createAuditLog({
          tenantId: tenantId,
          userId: activeDrawer.userId,
          category: "drawer_close",
          action: "Auto-closed cash drawer at midnight",
          entityType: "cash_drawer",
          entityId: activeDrawer.id,
          details: JSON.stringify({
            expectedCash: activeDrawer.expectedCash,
            actualCash: activeDrawer.expectedCash,
            shortage: shortage,
            autoClose: true,
          }),
        });
        
        console.log(`[CRON] Successfully auto-closed drawer ${activeDrawer.id}`);
      } else {
        console.log("[CRON] No active drawer found for midnight reset");
      }
    } catch (error) {
      console.error("[CRON] Error during midnight cash drawer reset:", error);
    }
  });

  console.log("[CRON] Cash drawer midnight auto-reset job scheduled (00:00 daily)");
}
