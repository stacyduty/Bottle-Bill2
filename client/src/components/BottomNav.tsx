import { Link, useLocation } from "wouter";
import { Home, Scale, DollarSign, Wallet, Clock, FileText, Bot } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export function BottomNav() {
  const [location] = useLocation();
  const { t } = useTranslation();

  const navItems = [
    { icon: Home, label: t("nav.dashboard"), href: "/dashboard", testId: "nav-dashboard" },
    { icon: Scale, label: t("nav.buyer"), href: "/buyer", testId: "nav-buyer" },
    { icon: DollarSign, label: t("nav.cashier"), href: "/cashier", testId: "nav-cashier" },
    { icon: Wallet, label: t("nav.cashDrawer"), href: "/cash-drawer", testId: "nav-cash-drawer" },
    { icon: Clock, label: t("nav.timeCard"), href: "/time-card", testId: "nav-time-card" },
    { icon: FileText, label: t("nav.reports"), href: "/reports", testId: "nav-reports" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t-2 border-primary md:hidden z-50">
      <div className="flex justify-around items-center min-h-[64px]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <button
                className={`flex flex-col items-center justify-center gap-1 min-h-[64px] min-w-[64px] px-2 py-2 transition-all hover-elevate ${
                  isActive
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground"
                }`}
                data-testid={item.testId}
              >
                <Icon className={`${isActive ? "w-7 h-7" : "w-6 h-6"}`} />
                <span className={`text-xs font-bold ${isActive ? "text-primary" : ""}`}>
                  {item.label}
                </span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
