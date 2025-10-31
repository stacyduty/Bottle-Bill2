import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { 
  Scale,
  DollarSign,
  Wallet,
  Clock,
  Package,
  FileText,
  ClipboardList,
  Settings,
  Briefcase,
  Users,
  MapPin,
  Archive,
  BarChart3,
  Calculator,
  Download,
  Upload,
  type LucideIcon
} from "lucide-react";
import { Link } from "wouter";

interface ActionButton {
  icon: LucideIcon;
  label: string;
  href: string;
  testId: string;
}

export default function Dashboard() {
  const { t } = useTranslation();
  
  // Get current user role from localStorage
  const userStr = localStorage.getItem("user");
  const user = userStr ? JSON.parse(userStr) : null;
  const userRole = user?.role || "rc_buyer";

  // Define all possible actions
  const allActions: ActionButton[] = [
    // Core actions (for all roles)
    { icon: Scale, label: t("nav.buyer"), href: "/buyer", testId: "button-home-buyer" },
    { icon: DollarSign, label: t("nav.cashier"), href: "/cashier", testId: "button-home-cashier" },
    { icon: Wallet, label: t("nav.cashDrawer"), href: "/cash-drawer", testId: "button-home-cash-drawer" },
    { icon: Clock, label: t("nav.timeCard"), href: "/time-card", testId: "button-home-time-card" },
    
    // Additional actions (for buyer+cashier and above)
    { icon: Package, label: t("nav.materials"), href: "/materials", testId: "button-home-materials" },
    { icon: FileText, label: t("nav.reports"), href: "/reports", testId: "button-home-reports" },
    
    // Manager/Owner actions
    { icon: ClipboardList, label: "Audit Prep", href: "/audit", testId: "button-home-audit" },
    { icon: Settings, label: t("nav.ownerConsole"), href: "/owner-console", testId: "button-home-owner-console" },
    { icon: Briefcase, label: "Billing", href: "/billing", testId: "button-home-billing" },
    { icon: Users, label: "Users", href: "/owner-console", testId: "button-home-users" },
    { icon: MapPin, label: "Locations", href: "/owner-console", testId: "button-home-locations" },
    { icon: Archive, label: "Shipments", href: "/owner-console", testId: "button-home-shipments" },
    { icon: BarChart3, label: "Analytics", href: "/owner-console", testId: "button-home-analytics" },
    { icon: Calculator, label: "DR-6 Report", href: "/reports", testId: "button-home-dr6" },
    { icon: Download, label: "Export Data", href: "/reports", testId: "button-home-export" },
    { icon: Upload, label: "Import Data", href: "/owner-console", testId: "button-home-import" },
  ];

  // Determine which actions to show based on role
  let actions: ActionButton[] = [];
  let gridCols = "grid-cols-2"; // Default for buyer (2x2)

  if (userRole === "rc_owner" || userRole === "rc_manager") {
    // Owner/Manager: 4x4 grid (16 buttons)
    actions = allActions;
    gridCols = "grid-cols-2 md:grid-cols-4";
  } else if (userRole === "rc_buyer" && user?.hasCashDrawerAccess) {
    // Buyer+Cashier: 3x2 grid (6 buttons)
    actions = allActions.slice(0, 6);
    gridCols = "grid-cols-2 md:grid-cols-3";
  } else {
    // Buyer only: 2x2 grid (4 buttons)
    actions = allActions.slice(0, 4);
    gridCols = "grid-cols-2";
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-black font-display text-primary mb-2">
            {t("dashboard.title")}
          </h1>
          <p className="text-sm md:text-base text-muted-foreground">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        {/* Role-based Action Grid */}
        <div className={`grid ${gridCols} gap-4 md:gap-6`}>
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <Button
                key={action.href}
                asChild
                variant="outline"
                size="xxl"
                className="w-full flex-col gap-3 min-h-28 md:min-h-32"
                data-testid={action.testId}
              >
                <Link href={action.href}>
                  <Icon className="w-10 h-10 md:w-12 md:h-12" />
                  <span className="text-sm md:text-base font-bold uppercase tracking-wide">
                    {action.label}
                  </span>
                </Link>
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
