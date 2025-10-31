import { Link, useLocation } from "wouter";
import { Home, Scale, DollarSign, Wallet, Clock, FileText, Settings, Briefcase } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function DesktopNav() {
  const [location] = useLocation();
  const { t } = useTranslation();
  
  // Get current user role from localStorage
  const userStr = localStorage.getItem("user");
  const user = userStr ? JSON.parse(userStr) : null;
  const isOwner = user?.role === "rc_owner";

  const navItems = [
    { icon: Home, label: t("nav.dashboard"), href: "/dashboard", testId: "nav-dashboard" },
    { icon: Scale, label: t("nav.buyer"), href: "/buyer", testId: "nav-buyer" },
    { icon: DollarSign, label: t("nav.cashier"), href: "/cashier", testId: "nav-cashier" },
    { icon: Wallet, label: t("nav.cashDrawer"), href: "/cash-drawer", testId: "nav-cash-drawer" },
    { icon: Clock, label: t("nav.timeCard"), href: "/time-card", testId: "nav-time-card" },
    { icon: FileText, label: t("nav.reports"), href: "/reports", testId: "nav-reports" },
    ...(isOwner ? [{ icon: Settings, label: t("nav.ownerConsole"), href: "/owner-console", testId: "nav-owner-console" }] : []),
    ...(isOwner ? [{ icon: Briefcase, label: "Billing", href: "/billing", testId: "nav-billing" }] : []),
  ];

  return (
    <nav className="hidden md:flex md:flex-col w-64 bg-card border-r-2 border-primary h-full">
      <div className="flex flex-col gap-1 p-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          
          return (
            <Link key={item.href} href={item.href}>
              <button
                className={cn(
                  "flex items-center gap-3 w-full px-4 py-3 rounded-md transition-all text-left",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover-elevate active-elevate-2"
                )}
                data-testid={item.testId}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="font-semibold text-sm">{item.label}</span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
